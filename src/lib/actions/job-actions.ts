"use server";

import { db } from '@/lib/db'
import { jobs, jobStages, type NewJob } from '@/lib/db/schema/jobs'
import { eq, and } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

export async function createJob(jobData: Omit<NewJob, 'id' | 'createdAt'>) {
  try {
    // Validate required fields
    if (!jobData.organizationId || !jobData.title || !jobData.description || !jobData.locationId || !jobData.departmentId) {
      return {
        success: false,
        error: 'Missing required fields'
      }
    }

    // Create the job
    const [newJob] = await db
      .insert(jobs)
      .values(jobData)
      .returning()

    if (!newJob) {
      return {
        success: false,
        error: 'Failed to create job'
      }
    }

    // Create default stages if none exist
    const defaultStages = [
      { name: 'Application Review', description: 'Initial review of application', stageOrder: 1 },
      { name: 'Interview', description: 'In-person or video interview', stageOrder: 2 },
      { name: 'Offer', description: 'Final decision and offer stage', stageOrder: 3 }
    ]

    const stageInserts = defaultStages.map(stage => ({
      jobId: newJob.id,
      organizationId: jobData.organizationId,
      name: stage.name,
      description: stage.description,
      stageOrder: stage.stageOrder,
      isDefault: true
    }))

    await db.insert(jobStages).values(stageInserts)

    // Revalidate the jobs page
    revalidatePath(`/dashboard/org/${jobData.organizationId}/jobs`)

    return {
      success: true,
      job: newJob
    }
  } catch (error) {
    console.error('Create job error:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function createJobWithCustomStages(
  jobData: Omit<NewJob, 'id' | 'createdAt'>,
  customStages: Array<{ name: string; description?: string; order: number; aiRecommendationAutorun?: boolean; aiRecommendationSystemPrompt?: string }>
) {
  try {
    // Validate required fields
    if (!jobData.organizationId || !jobData.title || !jobData.description || !jobData.locationId || !jobData.departmentId) {
      return {
        success: false,
        error: 'Missing required fields'
      }
    }

    if (!customStages || customStages.length === 0) {
      return {
        success: false,
        error: 'At least one stage is required'
      }
    }

    // Create the job
    const [newJob] = await db
      .insert(jobs)
      .values(jobData)
      .returning()

    if (!newJob) {
      return {
        success: false,
        error: 'Failed to create job'
      }
    }

    // Create custom stages
    const stageInserts = customStages.map(stage => ({
      jobId: newJob.id,
      organizationId: jobData.organizationId,
      name: stage.name,
      description: stage.description || '',
      stageOrder: stage.order,
      isDefault: false,
      aiRecommendationAutorun: stage.aiRecommendationAutorun || false,
      aiRecommendationSystemPrompt: stage.aiRecommendationSystemPrompt || null
    }))

    await db.insert(jobStages).values(stageInserts)

    // Revalidate the jobs page
    revalidatePath(`/dashboard/org/${jobData.organizationId}/jobs`)

    return {
      success: true,
      job: newJob
    }
  } catch (error) {
    console.error('Create job with custom stages error:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function publishJob(organizationId: string, jobId: string) {
  try {
    // Validate inputs
    if (!organizationId || !jobId) {
      return {
        success: false,
        error: 'Organization ID and job ID are required'
      }
    }

    // Update the job status (only if it belongs to the organization)
    const [updatedJob] = await db
      .update(jobs)
      .set({
        status: 'published',
        publishedAt: new Date(),
      })
      .where(
        and(
          eq(jobs.id, jobId),
          eq(jobs.organizationId, organizationId)
        )
      )
      .returning()

    if (!updatedJob) {
      return {
        success: false,
        error: 'Job not found or access denied'
      }
    }

    // Revalidate the jobs page
    revalidatePath(`/dashboard/org/${organizationId}/jobs`)

    return {
      success: true,
      job: updatedJob
    }
  } catch (error) {
    console.error('Publish job error:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function closeJob(organizationId: string, jobId: string) {
  try {
    // Validate inputs
    if (!organizationId || !jobId) {
      return {
        success: false,
        error: 'Organization ID and job ID are required'
      }
    }

    // Update the job status (only if it belongs to the organization)
    const [updatedJob] = await db
      .update(jobs)
      .set({ status: 'closed' })
      .where(
        and(
          eq(jobs.id, jobId),
          eq(jobs.organizationId, organizationId)
        )
      )
      .returning()

    if (!updatedJob) {
      return {
        success: false,
        error: 'Job not found or access denied'
      }
    }

    // Revalidate the jobs page
    revalidatePath(`/dashboard/org/${organizationId}/jobs`)

    return {
      success: true,
      job: updatedJob
    }
  } catch (error) {
    console.error('Close job error:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function deleteJob(organizationId: string, jobId: string) {
  try {
    // Validate inputs
    if (!organizationId || !jobId) {
      return {
        success: false,
        error: 'Organization ID and job ID are required'
      }
    }

    // First delete related job stages
    await db
      .delete(jobStages)
      .where(
        and(
          eq(jobStages.jobId, jobId),
          eq(jobStages.organizationId, organizationId)
        )
      )

    // Then delete the job (only if it belongs to the organization)
    const deletedJob = await db
      .delete(jobs)
      .where(
        and(
          eq(jobs.id, jobId),
          eq(jobs.organizationId, organizationId)
        )
      )
      .returning()

    if (deletedJob.length === 0) {
      return {
        success: false,
        error: 'Job not found or access denied'
      }
    }

    // Revalidate the jobs page
    revalidatePath(`/dashboard/org/${organizationId}/jobs`)

    return {
      success: true,
      message: 'Job deleted successfully'
    }
  } catch (error) {
    console.error('Delete job error:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function updateJob(
  organizationId: string, 
  jobId: string, 
  jobData: Partial<Omit<NewJob, 'id' | 'organizationId' | 'createdAt'>>
) {
  try {
    // Validate inputs
    if (!organizationId || !jobId) {
      return {
        success: false,
        error: 'Organization ID and job ID are required'
      }
    }

    const updateData: Partial<NewJob> = { ...jobData };
    
    // If we're publishing the job, set the publishedAt date
    if (jobData.status === 'published') {
      updateData.publishedAt = new Date();
    }

    // Update the job (only if it belongs to the organization)
    const [updatedJob] = await db
      .update(jobs)
      .set(updateData)
      .where(
        and(
          eq(jobs.id, jobId),
          eq(jobs.organizationId, organizationId)
        )
      )
      .returning()

    if (!updatedJob) {
      return {
        success: false,
        error: 'Job not found or access denied'
      }
    }

    // Revalidate the job pages
    revalidatePath(`/dashboard/org/${organizationId}/jobs`)
    revalidatePath(`/dashboard/org/${organizationId}/jobs/${jobId}`)
    revalidatePath(`/dashboard/org/${organizationId}/jobs/${jobId}/edit`)

    return {
      success: true,
      job: updatedJob
    }
  } catch (error) {
    console.error('Update job error:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}



