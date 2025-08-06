'use server'

import { db } from '@/lib/db'
import { jobs, jobStages } from '@/lib/db/schema/jobs'
import { 
  applications, 
  documents, 
  applicationRecommendations,
  aiProcessingStatusEnum,
  userAcceptanceStateEnum
} from '@/lib/db/schema/applications'
import { eq, and, asc } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { uploadFile, validateFileType, validateFileSize, deleteFile } from '@/lib/services/blob-storage-service'
import { getJobStages, getJobApplicationsWithRelations, getApplicationDetail } from '@/lib/services/job-service'
import { parseResume, evaluateApplication } from '@/lib/services/ai-service'
import { waitUntil } from '@vercel/functions'

export async function getApplicationDetailAction(applicationId: string) {
  try {
    const application = await getApplicationDetail(applicationId)
    return { 
      success: true, 
      application 
    }
  } catch (error) {
    console.error('Error getting application detail:', error)
    return { 
      success: false, 
      error: 'Failed to retrieve application details' 
    }
  }
}

export async function deleteApplicationAction(applicationId: string, organizationId: string) {
  try {
    // Verify the application exists and belongs to the organization
    const existingApplication = await db
      .select()
      .from(applications)
      .where(and(
        eq(applications.id, applicationId),
        eq(applications.organizationId, organizationId)
      ))
      .limit(1);

    if (existingApplication.length === 0) {
      return {
        success: false,
        error: 'Application not found or you do not have permission to delete it'
      };
    }

    // Fetch all documents associated with this application to delete from blob storage
    const applicationDocuments = await db
      .select()
      .from(documents)
      .where(and(
        eq(documents.applicationId, applicationId),
        eq(documents.organizationId, organizationId)
      ));

    // Delete files from blob storage first
    const deletePromises = applicationDocuments.map(async (document) => {
      try {
        await deleteFile(document.filePath);
      } catch (error) {
        console.error(`Failed to delete file from blob storage: ${document.filePath}`, error);
        // Continue with deletion even if blob deletion fails
        // The database records will still be cleaned up
      }
    });

    // Wait for all blob deletions to complete (with error handling)
    await Promise.allSettled(deletePromises);

    // Delete the application - cascade will handle AI recommendations and documents in DB
    await db
      .delete(applications)
      .where(and(
        eq(applications.id, applicationId),
        eq(applications.organizationId, organizationId)
      ));

    // Revalidate the applications page to reflect changes
    revalidatePath('/dashboard');

    return {
      success: true,
      message: 'Application deleted successfully'
    };
  } catch (error) {
    console.error('Error deleting application:', error);
    return {
      success: false,
      error: 'Failed to delete application'
    };
  }
}

export async function submitApplication(formData: FormData) {
  try {
    // Extract form data
    const job_id = formData.get('job_id') as string
    const applicant_name = formData.get('applicant_name') as string
    const applicant_email = formData.get('applicant_email') as string
    const resumeFile = formData.get('resume_file') as File | null
    const document_type = formData.get('document_type') as string

    // Validate required fields
    if (!job_id || !applicant_name || !applicant_email) {
      return {
        success: false,
        error: 'Missing required fields'
      }
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(applicant_email)) {
      return {
        success: false,
        error: 'Invalid email format'
      }
    }

    // Check if job exists and is published
    const jobResult = await db
      .select({
        id: jobs.id,
        status: jobs.status,
        organizationId: jobs.organizationId,
        title: jobs.title,
        description: jobs.description,
      })
      .from(jobs)
      .where(eq(jobs.id, job_id))
      .limit(1)

    if (jobResult.length === 0) {
      return {
        success: false,
        error: 'Job not found'
      }
    }

    const job = jobResult[0]

    if (job.status !== 'published') {
      return {
        success: false,
        error: 'Job is not accepting applications'
      }
    }

    // Check for duplicate application
    const existingApplication = await db
      .select({ id: applications.id })
      .from(applications)
      .where(
        and(
          eq(applications.jobId, job_id),
          eq(applications.applicantEmail, applicant_email)
        )
      )
      .limit(1)

    if (existingApplication.length > 0) {
      return {
        success: false,
        error: 'You have already applied for this position'
      }
    }

    // Get the first stage (lowest stageOrder) for this job
    const firstStageResult = await db
      .select()
      .from(jobStages)
      .where(eq(jobStages.jobId, job_id))
      .orderBy(asc(jobStages.stageOrder))
      .limit(1)

    const firstStage = firstStageResult.length > 0 ? firstStageResult[0] : null
    const firstStageId = firstStage?.id || null

    // Try to upload document first (if provided)
    let uploadResult: { url: string; pathname: string } | null = null
    if (resumeFile && resumeFile.size > 0) {
      // Validate file type and size
      if (!validateFileType(resumeFile)) {
        return {
          success: false,
          error: 'Invalid file type. Please upload PDF, DOC, DOCX, TXT, or Markdown files only.'
        }
      }

      if (!validateFileSize(resumeFile, 5)) {
        return {
          success: false,
          error: 'File size too large. Please upload files smaller than 5MB.'
        }
      }

      try {
        uploadResult = await uploadFile(resumeFile, job.organizationId, job_id, document_type || 'resume')
      } catch (error){
        console.error(error);
        return {
          success: false,
          error: 'Failed to upload document. Please try again.'
        }
      }
    }

    // Create application
    const [newApplication] = await db
      .insert(applications)
      .values({
        jobId: job_id,
        organizationId: job.organizationId,
        applicantName: applicant_name,
        applicantEmail: applicant_email,
        status: 'submitted',
        currentStageId: firstStageId, // Assign to first stage
      })
      .returning()

    if (!newApplication) {
      return {
        success: false,
        error: 'Failed to create application'
      }
    }

    // If we uploaded a document, create the document record
    if (uploadResult && resumeFile) {
      try {
        await db
          .insert(documents)
          .values({
            applicationId: newApplication.id,
            organizationId: job.organizationId,
            fileName: resumeFile.name,
            filePath: uploadResult.url, // Store the full Vercel Blob URL
            documentType: document_type || 'resume',
          })
      } catch (docError) {
        console.error('Document creation error:', docError)
        // Don't fail the application if document linking fails
      }
    }

    // Trigger AI recommendation processing if enabled for the first stage
    if (firstStage?.aiRecommendationAutorun && firstStageId) {
      // Create a recommendation record in 'processing' state
      const [recommendation] = await db
        .insert(applicationRecommendations)
        .values({
          applicationId: newApplication.id,
          jobStageId: firstStageId,
          organizationId: job.organizationId,
          processingStatus: aiProcessingStatusEnum.enumValues[0], // 'processing'
          userAcceptanceState: userAcceptanceStateEnum.enumValues[0], // 'pending'
        })
        .returning()

      // Use waitUntil to ensure AI processing completes before function termination
      waitUntil(
        processAiRecommendation(newApplication.id, {
          id: job.id,
          organizationId: job.organizationId,
          title: job.title,
          description: job.description,
          aiRecommendationSystemPrompt: firstStage.aiRecommendationSystemPrompt
        }, {
          id: newApplication.id,
          applicantName: newApplication.applicantName,
          applicantEmail: newApplication.applicantEmail
        }, recommendation.id).catch(error => {
          console.error('AI recommendation processing error:', error)
        })
      )
    }

    // Revalidate any cached data
    revalidatePath('/dashboard/jobs')
    revalidatePath(`/dashboard/jobs/${job_id}`)

    return {
      success: true,
      application: {
        id: newApplication.id,
        jobId: newApplication.jobId,
        applicantName: newApplication.applicantName,
        applicantEmail: newApplication.applicantEmail,
        status: newApplication.status,
        createdAt: newApplication.createdAt,
      }
    }
  } catch (error) {
    console.error('Application submission error:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function getJobStagesAction(jobId: string) {
  try {
    const stages = await getJobStages(jobId)
    return { success: true, stages }
  } catch (error) {
    console.error('Error in getJobStagesAction:', error)
    return { error: 'An unexpected error occurred' }
  }
}

export async function getJobApplicationsWithRelationsAction(jobId: string) {
  try {
    const applications = await getJobApplicationsWithRelations(jobId)
    return { success: true, applications }
  } catch (error) {
    console.error('Error in getJobApplicationsWithRelationsAction:', error)
    return { error: 'An unexpected error occurred' }
  }
}

export async function getApplicationRecommendation(applicationId: string, organizationId: string, jobStageId?: string) {
  try {
    const whereConditions = [
      eq(applicationRecommendations.applicationId, applicationId),
      eq(applicationRecommendations.organizationId, organizationId)
    ]
    
    if (jobStageId) {
      whereConditions.push(eq(applicationRecommendations.jobStageId, jobStageId))
    }
    
    const recommendation = await db
      .select()
      .from(applicationRecommendations)
      .where(and(...whereConditions))
      .limit(1)

    return { 
      success: true, 
      recommendation: recommendation[0] || null 
    }
  } catch (error) {
    console.error('Error getting application recommendation:', error)
    return { 
      success: false, 
      error: 'Failed to retrieve recommendation' 
    }
  }
}

export async function updateRecommendationAcceptance(
  recommendationId: string, 
  organizationId: string, 
  accepted: boolean
) {
  try {
    await db
      .update(applicationRecommendations)
      .set({
        userAcceptanceState: accepted ? userAcceptanceStateEnum.enumValues[1] : userAcceptanceStateEnum.enumValues[2], // 'accepted' : 'rejected'
        updatedAt: new Date(),
      })
      .where(eq(applicationRecommendations.id, recommendationId));

    return { success: true };
  } catch (error) {
    console.error('Error updating recommendation acceptance:', error)
    return { 
      success: false, 
      error: 'Failed to update recommendation' 
    }
  }
}

/**
 * Manually trigger AI recommendation for an existing application
 * This is useful for:
 * - Applications submitted before AI was enabled
 * - Retrying failed AI recommendations  
 * - Manual AI reviews on demand
 */
export async function triggerAiRecommendation(applicationId: string) {
  try {
    // Get the application and job data
    const applicationResult = await db
      .select()
      .from(applications)
      .where(eq(applications.id, applicationId))
      .limit(1)

    if (applicationResult.length === 0) {
      return {
        success: false,
        error: 'Application not found'
      }
    }

    const application = applicationResult[0]

    // Ensure the application has a current stage
    if (!application.currentStageId) {
      return {
        success: false,
        error: 'Application has no current stage assigned'
      }
    }

    // Check if AI recommendation already exists for this stage
    const existingRecommendation = application.currentStageId ? await db
      .select()
      .from(applicationRecommendations)
      .where(and(
        eq(applicationRecommendations.applicationId, applicationId),
        eq(applicationRecommendations.jobStageId, application.currentStageId)
      ))
      .limit(1) : []

    if (existingRecommendation.length > 0) {
      return {
        success: false,
        error: 'AI recommendation already exists for this application stage'
      }
    }

    // Get the job data
    const jobResult = await db
      .select({
        id: jobs.id,
        organizationId: jobs.organizationId,
        title: jobs.title,
        description: jobs.description,
      })
      .from(jobs)
      .where(eq(jobs.id, application.jobId))
      .limit(1)

    if (jobResult.length === 0) {
      return {
        success: false,
        error: 'Job not found'
      }
    }

    const job = jobResult[0]

    // Get the current stage data for AI configuration
    const stageResult = await db
      .select()
      .from(jobStages)
      .where(eq(jobStages.id, application.currentStageId))
      .limit(1)

    if (stageResult.length === 0) {
      return {
        success: false,
        error: 'Stage not found'
      }
    }

    const stage = stageResult[0]

    // Create a recommendation record in 'processing' state
    const [recommendation] = await db
      .insert(applicationRecommendations)
      .values({
        applicationId: applicationId,
        jobStageId: application.currentStageId,
        organizationId: job.organizationId,
        processingStatus: aiProcessingStatusEnum.enumValues[0], // 'processing'
        userAcceptanceState: userAcceptanceStateEnum.enumValues[0], // 'pending'
      })
      .returning()

    // Trigger AI recommendation processing
    waitUntil(
      processAiRecommendation(applicationId, {
        id: job.id,
        organizationId: job.organizationId,
        title: job.title,
        description: job.description,
        aiRecommendationSystemPrompt: stage.aiRecommendationSystemPrompt
      }, {
        id: application.id,
        applicantName: application.applicantName,
        applicantEmail: application.applicantEmail
      }, recommendation.id).catch(error => {
        console.error('Manual AI recommendation processing error:', error)
      })
    )

    return {
      success: true,
      message: 'AI recommendation processing started'
    }
  } catch (error) {
    console.error('Error triggering manual AI recommendation:', error)
    return {
      success: false,
      error: 'Failed to trigger AI recommendation'
    }
  }
}

/**
 * Process AI recommendation for an application
 */
async function processAiRecommendation(
  applicationId: string, 
  job: { 
    id: string, 
    organizationId: string, 
    title: string, 
    description: string, 
    aiRecommendationSystemPrompt: string | null 
  },
  application: {
    id: string,
    applicantName: string,
    applicantEmail: string
  },
  recommendationId: string
) {
  console.log(`Starting AI recommendation processing for application ${applicationId}`);
  
  try {

    // Get the resume document
    const applicationDocs = await db.query.documents.findMany({
      where: eq(documents.applicationId, applicationId)
    });

    const resume = applicationDocs.find(doc => doc.documentType === 'resume');
    if (!resume) {
      throw new Error('No resume found for application');
    }

    console.log(`Found resume document for application ${applicationId}: ${resume.fileName}`);

    // Parse the resume
    const parsedResume = await parseResume(resume.filePath);
    console.log(`Successfully parsed resume for application ${applicationId}`);

    // Evaluate the application
    const evaluation = await evaluateApplication({
      parsedResume,
      jobTitle: job.title,
      jobDescription: job.description,
      applicantName: application.applicantName,
      applicantEmail: application.applicantEmail,
      systemPrompt: job.aiRecommendationSystemPrompt
    });

    console.log(`AI evaluation completed for application ${applicationId}: ${evaluation.recommendation}`);

    // Update the recommendation record with results
    await db
      .update(applicationRecommendations)
      .set({
        processingStatus: aiProcessingStatusEnum.enumValues[1], // 'completed'
        formattedApplication: parsedResume,
        recommendation: evaluation.recommendation,
        recommendationJustification: evaluation.justification,
        updatedAt: new Date(),
      })
      .where(eq(applicationRecommendations.id, recommendationId));

    console.log(`AI recommendation processing completed successfully for application ${applicationId}`);

    // Note: Removed revalidatePath to avoid Next.js error during async processing
    // The client-side polling will handle the UI updates
  } catch (error) {
    console.error(`Error processing AI recommendation for application ${applicationId}:`, error);

    try {
      // Update recommendation status to indicate failure
      await db
        .update(applicationRecommendations)
        .set({ 
          processingStatus: aiProcessingStatusEnum.enumValues[2], // 'failed'
          errorMessage: error instanceof Error ? error.message : 'Unknown error occurred',
          updatedAt: new Date(),
        })
        .where(eq(applicationRecommendations.id, recommendationId));
      
      console.log(`Updated recommendation ${recommendationId} status to failed due to error`);
    } catch (updateError) {
      console.error(`Failed to update recommendation ${recommendationId} status after error:`, updateError);
    }

    throw error;
  }
}