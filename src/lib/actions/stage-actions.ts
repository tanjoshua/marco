'use server'

import { db } from '@/lib/db'
import { jobs, jobStages } from '@/lib/db/schema/jobs'
import { applications, applicationStageHistory } from '@/lib/db/schema/applications'
import { eq, and, asc } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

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
    // Get current user and organization from WorkOS
    const { user, organizationId } = await getUser()
    if (!user || !organizationId) {
      return { error: 'Authentication required' }
    }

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

    // Verify user has access to this organization
    if (application.organizationId !== organizationId) {
      return { error: 'Access denied' }
    }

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

export interface GetApplicationStageHistoryParams {
  applicationId: string
}

export async function getApplicationStageHistory({
  applicationId
}: GetApplicationStageHistoryParams) {
  try {
    // Get current user
    const user = await getCurrentUser()
    if (!user) {
      return { error: 'Authentication required' }
    }

    // Get application to verify permissions
    const applicationResult = await db
      .select({
        id: applications.id,
        organizationId: jobs.organizationId,
      })
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .where(eq(applications.id, applicationId))
      .limit(1)

    if (applicationResult.length === 0) {
      return { error: 'Application not found' }
    }

    const application = applicationResult[0]

    // Verify user has access to this organization
    const userOrgResult = await db
      .select({ organizationId: usersOrganizations.organizationId })
      .from(usersOrganizations)
      .where(
        and(
          eq(usersOrganizations.userId, user.id),
          eq(usersOrganizations.organizationId, application.organizationId)
        )
      )
      .limit(1)

    if (userOrgResult.length === 0) {
      return { error: 'Access denied' }
    }

    // Get stage history
    const history = await db
      .select({
        id: applicationStageHistory.id,
        applicationId: applicationStageHistory.applicationId,
        jobStageId: applicationStageHistory.jobStageId,
        organizationId: applicationStageHistory.organizationId,
        movedByUserId: applicationStageHistory.movedByUserId,
        notes: applicationStageHistory.notes,
        createdAt: applicationStageHistory.createdAt,
        stageName: jobStages.name,
        stageDescription: jobStages.description,
      })
      .from(applicationStageHistory)
      .innerJoin(jobStages, eq(applicationStageHistory.jobStageId, jobStages.id))
      .where(eq(applicationStageHistory.applicationId, applicationId))
      .orderBy(asc(applicationStageHistory.createdAt))

    return { success: true, history }
  } catch (error) {
    console.error('Error in getApplicationStageHistory:', error)
    return { error: 'An unexpected error occurred' }
  }
}

export interface GetJobStagesParams {
  jobId: string
}

export async function getJobStages({ jobId }: GetJobStagesParams) {
  try {
    // Get current user
    const user = await getCurrentUser()
    if (!user) {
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

    const job = jobResult[0]

    // Verify user has access to this organization
    const userOrgResult = await db
      .select({ organizationId: usersOrganizations.organizationId })
      .from(usersOrganizations)
      .where(
        and(
          eq(usersOrganizations.userId, user.id),
          eq(usersOrganizations.organizationId, job.organizationId)
        )
      )
      .limit(1)

    if (userOrgResult.length === 0) {
      return { error: 'Access denied' }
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