'use server'

import { db } from '@/lib/db'
import { jobs, jobStages } from '@/lib/db/schema/jobs'
import { applications, applicationStageHistory } from '@/lib/db/schema/applications'
import { eq, and, asc } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { withAuth } from "@workos-inc/authkit-nextjs"

export interface MoveApplicationToStageParams {
  applicationId: string
  newStageId: string
  notes?: string
}

export async function moveApplicationToStage({
  applicationId,
  newStageId,
  notes = ''
}: MoveApplicationToStageParams) {
  try {
    // Get current user from WorkOS
    const userInfo = await withAuth({ ensureSignedIn: true })
    if (!userInfo || !userInfo.user) {
      return { error: 'Authentication required' }
    }

    const user = userInfo.user

    // Get application details to validate permissions
    const applicationResult = await db
      .select({
        id: applications.id,
        jobId: applications.jobId,
        organizationId: applications.organizationId,
      })
      .from(applications)
      .where(eq(applications.id, applicationId))
      .limit(1)

    if (applicationResult.length === 0) {
      return { error: 'Application not found' }
    }

    const application = applicationResult[0]

    // Verify the target stage exists and belongs to this job
    const targetStageResult = await db
      .select()
      .from(jobStages)
      .where(
        and(
          eq(jobStages.id, newStageId),
          eq(jobStages.jobId, application.jobId)
        )
      )
      .limit(1)

    if (targetStageResult.length === 0) {
      return { error: 'Invalid stage' }
    }

    const targetStage = targetStageResult[0]

    // Update application's current stage
    await db
      .update(applications)
      .set({ currentStageId: newStageId })
      .where(eq(applications.id, applicationId))

    // Add entry to stage history
    try {
      await db
        .insert(applicationStageHistory)
        .values({
          applicationId,
          jobStageId: newStageId,
          organizationId: application.organizationId,
          movedByUserId: user.id,
          notes: notes || `Moved to ${targetStage.name}`,
        })
    } catch (historyError) {
      console.error('Error creating stage history:', historyError)
      // Don't fail the operation if history fails
    }

    // Revalidate relevant pages
    revalidatePath(`/dashboard/jobs/${application.jobId}`)
    revalidatePath(`/dashboard/applications/${applicationId}`)

    return {
      success: true,
      message: `Application moved to ${targetStage.name}`,
      stage: targetStage,
    }
  } catch (error) {
    console.error('Error in moveApplicationToStage:', error)
    return { error: 'An unexpected error occurred' }
  }
}


export interface GetJobStagesParams {
  jobId: string
}

export async function getJobStages({ jobId }: GetJobStagesParams) {
  try {
    // Get current user from WorkOS
    const userInfo = await withAuth({ ensureSignedIn: true })
    if (!userInfo || !userInfo.user) {
      return { error: 'Authentication required' }
    }

    // Get job to verify permissions
    const jobResult = await db
      .select({
        id: jobs.id,
        organizationId: jobs.organizationId,
      })
      .from(jobs)
      .where(eq(jobs.id, jobId))
      .limit(1)

    if (jobResult.length === 0) {
      return { error: 'Job not found' }
    }

    // Get job stages
    const stages = await db
      .select()
      .from(jobStages)
      .where(eq(jobStages.jobId, jobId))
      .orderBy(asc(jobStages.stageOrder))

    return { success: true, stages }
  } catch (error) {
    console.error('Error in getJobStages:', error)
    return { error: 'An unexpected error occurred' }
  }
}