"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

type ApplicationWithJob = {
  id: string;
  job_id: string;
  organization_id: string;
  applicant_name: string;
  applicant_email: string;
  status: string;
  current_stage_id: string | null;
  created_at: string;
  jobs: {
    id: string;
    organization_id: string;
  };
};

export interface MoveApplicationToStageParams {
  applicationId: string;
  newStageId: string;
  notes?: string;
}

export async function moveApplicationToStage({
  applicationId,
  newStageId,
  notes = ""
}: MoveApplicationToStageParams) {
  try {
    const supabase = await createClient();

    // Get current user
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      return { error: "Authentication required" };
    }

    // Get application details to validate permissions
    const { data: application, error: appError } = await supabase
      .from('applications')
      .select(`
        *,
        jobs:job_id (
          organization_id,
          id
        )
      `)
      .eq('id', applicationId)
      .single();

    if (appError || !application) {
      return { error: "Application not found" };
    }

    const typedApplication = application as ApplicationWithJob;

    // Verify user has access to this organization
    const { data: userOrg } = await supabase
      .from('users_organizations')
      .select('organization_id')
      .eq('user_id', session.user.id)
      .eq('organization_id', typedApplication.jobs.organization_id)
      .single();

    if (!userOrg) {
      return { error: "Access denied" };
    }

    // Verify the target stage exists and belongs to this job
    const { data: targetStage, error: stageError } = await supabase
      .from('job_stages')
      .select('*')
      .eq('id', newStageId)
      .eq('job_id', application.job_id)
      .single();

    if (stageError || !targetStage) {
      return { error: "Invalid stage" };
    }

    // Update application's current stage
    const { error: updateError } = await supabase
      .from('applications')
      .update({ 
        current_stage_id: newStageId 
      })
      .eq('id', applicationId);

    if (updateError) {
      console.error("Error updating application stage:", updateError);
      return { error: "Failed to update application stage" };
    }

    // Add entry to stage history
    const { error: historyError } = await supabase
      .from('application_stage_history')
      .insert({
        application_id: applicationId,
        job_stage_id: newStageId,
        organization_id: typedApplication.jobs.organization_id,
        moved_by_user_id: session.user.id,
        notes: notes || `Moved to ${targetStage.name}`
      });

    if (historyError) {
      console.error("Error creating stage history:", historyError);
      // Don't fail the operation if history fails
    }

    // Revalidate relevant pages
    revalidatePath(`/dashboard/jobs/${application.job_id}`);
    revalidatePath(`/dashboard/applications/${applicationId}`);

    return { 
      success: true, 
      message: `Application moved to ${targetStage.name}`,
      stage: targetStage
    };

  } catch (error) {
    console.error("Error in moveApplicationToStage:", error);
    return { error: "An unexpected error occurred" };
  }
}

export interface GetApplicationStageHistoryParams {
  applicationId: string;
}

export async function getApplicationStageHistory({
  applicationId
}: GetApplicationStageHistoryParams) {
  try {
    const supabase = await createClient();

    // Get current user
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      return { error: "Authentication required" };
    }

    // Get application to verify permissions
    const { data: application, error: appError } = await supabase
      .from('applications')
      .select(`
        id,
        jobs:job_id (
          organization_id
        )
      `)
      .eq('id', applicationId)
      .single();

    if (appError || !application) {
      return { error: "Application not found" };
    }

    const typedApplication = application as unknown as {
      id: string;
      jobs: { organization_id: string } | null;
    };

    if (!typedApplication.jobs) {
      return { error: "Job not found" };
    }

    // Verify user has access to this organization
    const { data: userOrg } = await supabase
      .from('users_organizations')
      .select('organization_id')
      .eq('user_id', session.user.id)
      .eq('organization_id', typedApplication.jobs.organization_id)
      .single();

    if (!userOrg) {
      return { error: "Access denied" };
    }

    // Get stage history
    const { data: history, error: historyError } = await supabase
      .from('application_stage_history')
      .select(`
        *,
        job_stages:job_stage_id (
          name,
          description
        )
      `)
      .eq('application_id', applicationId)
      .order('created_at', { ascending: true });

    if (historyError) {
      console.error("Error fetching stage history:", historyError);
      return { error: "Failed to fetch stage history" };
    }

    return { success: true, history: history || [] };

  } catch (error) {
    console.error("Error in getApplicationStageHistory:", error);
    return { error: "An unexpected error occurred" };
  }
}

export interface GetJobStagesParams {
  jobId: string;
}

export async function getJobStages({ jobId }: GetJobStagesParams) {
  try {
    const supabase = await createClient();

    // Get current user
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      return { error: "Authentication required" };
    }

    // Get job to verify permissions
    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .select('id, organization_id')
      .eq('id', jobId)
      .single();

    if (jobError || !job) {
      return { error: "Job not found" };
    }

    // Verify user has access to this organization
    const { data: userOrg } = await supabase
      .from('users_organizations')
      .select('organization_id')
      .eq('user_id', session.user.id)
      .eq('organization_id', job.organization_id)
      .single();

    if (!userOrg) {
      return { error: "Access denied" };
    }

    // Get job stages
    const { data: stages, error: stagesError } = await supabase
      .from('job_stages')
      .select('*')
      .eq('job_id', jobId)
      .order('stage_order');

    if (stagesError) {
      console.error("Error fetching job stages:", stagesError);
      return { error: "Failed to fetch job stages" };
    }

    return { success: true, stages: stages || [] };

  } catch (error) {
    console.error("Error in getJobStages:", error);
    return { error: "An unexpected error occurred" };
  }
}