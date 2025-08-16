'use server'

import { db } from '@/lib/db'
import { jobs, jobStages } from '@/lib/db/schema/jobs'
import { applications, applicationRecommendations, userAcceptanceStateEnum } from '@/lib/db/schema/applications'
import { eq, asc, and } from 'drizzle-orm'
import { withAuth } from "@workos-inc/authkit-nextjs"

export interface MoveApplicationToStageParams {
  applicationId: string
  newStageId: string
}

export async function moveApplicationToStage({
  applicationId,
  newStageId,
}: MoveApplicationToStageParams) {
  try {
    // Update the application's current stage
    await db
      .update(applications)
      .set({
        currentStageId: newStageId,
      })
      .where(eq(applications.id, applicationId));

    return { success: true };
  } catch (error) {
    console.error("Error moving application to stage:", error);
    return { error: "Failed to move application to stage" };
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

export async function updateRecommendationAcceptance(
  recommendationId: string,
  organizationId: string,
  isAccepted: boolean
) {
  try {
    // First, get the recommendation details to check if we need to move the applicant
    const [recommendation] = await db
      .select({
        id: applicationRecommendations.id,
        applicationId: applicationRecommendations.applicationId,
        jobStageId: applicationRecommendations.jobStageId,
        recommendation: applicationRecommendations.recommendation,
      })
      .from(applicationRecommendations)
      .where(eq(applicationRecommendations.id, recommendationId))
      .limit(1);

    if (!recommendation) {
      return { error: "Recommendation not found" };
    }

    // Update the recommendation acceptance state
    await db
      .update(applicationRecommendations)
      .set({
        userAcceptanceState: isAccepted ? userAcceptanceStateEnum.enumValues[1] : userAcceptanceStateEnum.enumValues[2], // 'accepted' : 'rejected'
        updatedAt: new Date(),
      })
      .where(eq(applicationRecommendations.id, recommendationId));

    // If accepting a "move_to_next_stage" recommendation, actually move the applicant
    if (isAccepted && recommendation.recommendation === 'move_to_next_stage') {
      // Get the current stage details
      const [currentStage] = await db
        .select({
          stageOrder: jobStages.stageOrder,
          jobId: jobStages.jobId,
        })
        .from(jobStages)
        .where(eq(jobStages.id, recommendation.jobStageId))
        .limit(1);

      if (currentStage) {
        // Find the next stage by order
        const [nextStage] = await db
          .select({
            id: jobStages.id,
          })
          .from(jobStages)
          .where(and(
            eq(jobStages.jobId, currentStage.jobId),
            eq(jobStages.stageOrder, currentStage.stageOrder + 1)
          ))
          .limit(1);

        if (nextStage) {
          // Move the applicant to the next stage
          await db
            .update(applications)
            .set({
              currentStageId: nextStage.id,
            })
            .where(eq(applications.id, recommendation.applicationId));
        }
      }
    }

    return { success: true };
  } catch (error) {
    console.error("Error updating recommendation acceptance:", error);
    return { error: "Failed to update recommendation acceptance" };
  }
}