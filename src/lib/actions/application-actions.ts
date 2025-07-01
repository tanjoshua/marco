'use server'

import { db } from '@/lib/db'
import { jobs } from '@/lib/db/schema/jobs'
import { applications, documents, applicationRecommendations } from '@/lib/db/schema/applications'
import { eq, and } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { uploadFile, validateFileType, validateFileSize } from '@/lib/services/blob-storage-service'
import { getJobStages, getJobApplicationsWithRelations } from '@/lib/services/job-service'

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
        aiRecommendationAutorun: jobs.aiRecommendationAutorun,
        aiRecommendationSystemPrompt: jobs.aiRecommendationSystemPrompt,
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

    // Try to upload document first (if provided)
    let uploadResult: { url: string; pathname: string } | null = null
    if (resumeFile && resumeFile.size > 0) {
      // Validate file type and size
      if (!validateFileType(resumeFile)) {
        return {
          success: false,
          error: 'Invalid file type. Please upload PDF, DOC, DOCX, or TXT files only.'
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
        aiRecommendationStatus: job.aiRecommendationAutorun ? 'processing' : 'not_started',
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

    // Trigger AI recommendation processing if enabled (fire and forget)
    if (job.aiRecommendationAutorun) {
      // Fire and forget: start background processing without blocking the response
      processAiRecommendation(newApplication.id, job, newApplication).catch(error => {
        console.error('AI recommendation processing error:', error)
      })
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

export async function getApplicationRecommendation(applicationId: string, organizationId: string) {
  try {
    const recommendation = await db
      .select()
      .from(applicationRecommendations)
      .where(
        and(
          eq(applicationRecommendations.applicationId, applicationId),
          eq(applicationRecommendations.organizationId, organizationId)
        )
      )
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
        userAcceptedRecommendation: accepted,
        updatedAt: new Date()
      })
      .where(
        and(
          eq(applicationRecommendations.id, recommendationId),
          eq(applicationRecommendations.organizationId, organizationId)
        )
      )

    return { success: true }
  } catch (error) {
    console.error('Error updating recommendation acceptance:', error)
    return { 
      success: false, 
      error: 'Failed to update recommendation' 
    }
  }
}

/**
 * Test action to manually trigger AI recommendation for an existing application
 * This is useful for testing the AI recommendation functionality
 */
export async function testAiRecommendation(applicationId: string) {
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

    // Get the job data
    const jobResult = await db
      .select({
        id: jobs.id,
        organizationId: jobs.organizationId,
        title: jobs.title,
        description: jobs.description,
        aiRecommendationSystemPrompt: jobs.aiRecommendationSystemPrompt,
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

    // Update application status to processing
    await db
      .update(applications)
      .set({ 
        aiRecommendationStatus: 'processing' 
      })
      .where(eq(applications.id, applicationId))

    // Trigger AI recommendation processing
    setTimeout(() => {
      processAiRecommendation(applicationId, job, application).catch(error => {
        console.error('Test AI recommendation processing error:', error)
      })
    }, 0)

    return {
      success: true,
      message: 'AI recommendation processing started'
    }
  } catch (error) {
    console.error('Error triggering test AI recommendation:', error)
    return {
      success: false,
      error: 'Failed to trigger AI recommendation'
    }
  }
}

/**
 * Process AI recommendation for an application (hardcoded for now)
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
    applicantName: string, 
    applicantEmail: string 
  }
) {
  try {
    // For now, create a hardcoded recommendation for testing
    const hardcodedRecommendations = [
      {
        recommendation: 'move_to_next_stage' as const,
        justification: 'Strong candidate with relevant experience. Profile matches job requirements well.'
      },
      {
        recommendation: 'maybe' as const,
        justification: 'Candidate shows potential but needs further evaluation. Some skills gaps identified.'
      },
      {
        recommendation: 'no' as const,
        justification: 'Candidate does not meet minimum requirements for this position.'
      }
    ]

    // Randomly select one for testing (you can modify this logic)
    const randomRecommendation = hardcodedRecommendations[Math.floor(Math.random() * hardcodedRecommendations.length)]

    // Create formatted application text (basic for now)
    const formattedApplication = `Job Title: ${job.title}

Applicant: ${application.applicantName}
Email: ${application.applicantEmail}

Job Description:
${job.description}

System Prompt: ${job.aiRecommendationSystemPrompt || 'No specific prompt provided'}
`

    // Insert the recommendation
    await db
      .insert(applicationRecommendations)
      .values({
        applicationId,
        organizationId: job.organizationId,
        formattedApplication,
        recommendation: randomRecommendation.recommendation,
        recommendationJustification: randomRecommendation.justification,
        userAcceptedRecommendation: null,
      })

    // Update application status to completed
    await db
      .update(applications)
      .set({ 
        aiRecommendationStatus: 'completed' 
      })
      .where(eq(applications.id, applicationId))

    console.log(`AI recommendation completed for application ${applicationId}: ${randomRecommendation.recommendation}`)

  } catch (error) {
    console.error('Error processing AI recommendation:', error)
    
    // Update application status to indicate failure
    try {
      await db
        .update(applications)
        .set({ 
          aiRecommendationStatus: 'not_started' 
        })
        .where(eq(applications.id, applicationId))
    } catch (updateError) {
      console.error('Error updating application status after AI recommendation failure:', updateError)
    }
  }
}