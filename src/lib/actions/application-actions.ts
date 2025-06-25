'use server'

import { db } from '@/lib/db'
import { jobs } from '@/lib/db/schema/jobs'
import { applications, documents } from '@/lib/db/schema/applications'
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
      } catch (error) {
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