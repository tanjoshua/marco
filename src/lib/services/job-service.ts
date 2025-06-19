import { createClient } from "@/lib/supabase/server";
import { Job, JobWithRelations, Application, Organization } from "@/lib/types/database";

export interface JobsPageData {
  jobs: JobWithRelations[];
  organization: Organization | null;
}

export async function createJob(job: Omit<Job, 'id' | 'created_at' | 'updated_at'>): Promise<Job | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('jobs')
    .insert([job])
    .select()
    .single();

  if (error || !data) {
    console.error("Error creating job:", error);
    return null;
  }

  return data as Job;
}

export async function updateJob(jobId: string, updates: Partial<Job>): Promise<Job | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('jobs')
    .update(updates)
    .eq('id', jobId)
    .select()
    .single();

  if (error || !data) {
    console.error("Error updating job:", error);
    return null;
  }

  return data as Job;
}

export async function getJob(jobId: string): Promise<JobWithRelations | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('jobs')
    .select(`
      *,
      organization_locations!inner (
        id,
        name
      ),
      organization_departments!inner (
        id,
        name
      )
    `)
    .eq('id', jobId)
    .single();

  if (error || !data) {
    console.error("Error fetching job:", error);
    return null;
  }

  return data as JobWithRelations;
}

export async function getOrganizationBySlug(organizationSlug: string): Promise<Organization | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('organizations')
    .select('*')
    .eq('slug', organizationSlug)
    .single();

  if (error || !data) {
    console.error("Error fetching organization by slug:", error);
    return null;
  }

  return data as Organization;
}

export async function getOrganizationJobs(organizationSlug: string): Promise<JobWithRelations[]> {
  const supabase = await createClient();

  // First, get the organization by slug
  const { data: orgData, error: orgError } = await supabase
    .from('organizations')
    .select('id')
    .eq('slug', organizationSlug)
    .single();

  if (orgError || !orgData) {
    console.error("Error fetching organization by slug:", orgError);
    return [];
  }

  // Then get jobs for the organization with location and department details
  const { data, error } = await supabase
    .from('jobs')
    .select(`
      *,
      organization_locations!inner (
        id,
        name
      ),
      organization_departments!inner (
        id,
        name
      )
    `)
    .eq('organization_id', orgData.id)
    .order('created_at', { ascending: false });

  if (error || !data) {
    console.error("Error fetching organization jobs:", error);
    return [];
  }

  return data as JobWithRelations[];
}

export async function publishJob(jobId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase
    .from('jobs')
    .update({
      status: 'published',
      published_at: new Date().toISOString()
    })
    .eq('id', jobId);

  if (error) {
    console.error("Error publishing job:", error);
    return false;
  }

  return true;
}

export async function closeJob(jobId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase
    .from('jobs')
    .update({ status: 'closed' })
    .eq('id', jobId);

  if (error) {
    console.error("Error closing job:", error);
    return false;
  }

  return true;
}

export async function createApplication(application: Omit<Application, 'id' | 'created_at' | 'updated_at'>): Promise<Application | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('applications')
    .insert([application])
    .select()
    .single();

  if (error || !data) {
    console.error("Error creating application:", error);
    return null;
  }

  return data as Application;
}

export async function getJobApplications(jobId: string): Promise<Application[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('applications')
    .select('*')
    .eq('job_id', jobId)
    .order('created_at', { ascending: false });

  if (error || !data) {
    console.error("Error fetching job applications:", error);
    return [];
  }

  return data as Application[];
}

export async function updateApplicationStatus(applicationId: string, status: Application['status']): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase
    .from('applications')
    .update({ status })
    .eq('id', applicationId);

  if (error) {
    console.error("Error updating application status:", error);
    return false;
  }

  return true;
}

export async function getJobWithOrganization(jobId: string): Promise<{ job: JobWithRelations; organization: Organization } | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('jobs')
    .select(`
      *,
      organizations!inner (
        id,
        name,
        slug,
        created_at
      ),
      organization_locations!inner (
        id,
        name
      ),
      organization_departments!inner (
        id,
        name
      )
    `)
    .eq('id', jobId)
    .single();

  if (error || !data) {
    console.error("Error fetching job with organization:", error);
    return null;
  }

  return {
    job: data as JobWithRelations,
    organization: data.organizations as Organization
  };
}

export async function getJobsData(): Promise<JobsPageData> {
  try {
    const supabase = await createClient();

    // Get current user (using getUser for security)
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return { jobs: [], organization: null };
    }

    // Get user's organization from the join table
    const { data: userOrgData } = await supabase
      .from('users_organizations')
      .select('organization_id')
      .eq('user_id', user.id)
      .single();

    if (!userOrgData?.organization_id) {
      // User doesn't have an organization yet
      return { jobs: [], organization: null };
    }

    // Get organization details
    const { data: orgData } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', userOrgData.organization_id)
      .single();

    if (!orgData) {
      return { jobs: [], organization: null };
    }

    // Get organization's jobs with location and department details
    const { data: jobsData } = await supabase
      .from('jobs')
      .select(`
        *,
        organization_locations!inner (
          id,
          name
        ),
        organization_departments!inner (
          id,
          name
        )
      `)
      .eq('organization_id', orgData.id)
      .order('created_at', { ascending: false });

    return {
      jobs: jobsData || [],
      organization: orgData
    };
  } catch (error) {
    console.error("Error fetching jobs data:", error);
    return { jobs: [], organization: null };
  }
}
