import { db } from '@/lib/db'
import { jobs, type Job, type NewJob } from '@/lib/db/schema/jobs'
import { organizationLocations, organizationDepartments } from '@/lib/db/schema/organization'
import { applications, type Application, type NewApplication } from '@/lib/db/schema/applications'
import { eq, desc } from 'drizzle-orm'

export interface JobWithRelations extends Job {
  location: {
    id: string
    name: string
  }
  department: {
    id: string
    name: string
  }
}


export async function createJob(jobData: Omit<NewJob, 'id' | 'createdAt'>): Promise<Job | null> {
  try {
    const [newJob] = await db.insert(jobs).values(jobData).returning()
    return newJob
  } catch (error) {
    console.error('Error creating job:', error)
    return null
  }
}

export async function updateJob(jobId: string, updates: Partial<Job>): Promise<Job | null> {
  try {
    const [updatedJob] = await db
      .update(jobs)
      .set(updates)
      .where(eq(jobs.id, jobId))
      .returning()
    
    return updatedJob || null
  } catch (error) {
    console.error('Error updating job:', error)
    return null
  }
}

export async function getJob(jobId: string): Promise<JobWithRelations | null> {
  try {
    const result = await db
      .select({
        id: jobs.id,
        organizationId: jobs.organizationId,
        title: jobs.title,
        description: jobs.description,
        locationId: jobs.locationId,
        departmentId: jobs.departmentId,
        jobType: jobs.jobType,
        status: jobs.status,
        aiRecommendationAutorun: jobs.aiRecommendationAutorun,
        aiRecommendationSystemPrompt: jobs.aiRecommendationSystemPrompt,
        publishedAt: jobs.publishedAt,
        createdAt: jobs.createdAt,
        location: {
          id: organizationLocations.id,
          name: organizationLocations.name,
        },
        department: {
          id: organizationDepartments.id,
          name: organizationDepartments.name,
        },
      })
      .from(jobs)
      .innerJoin(organizationLocations, eq(jobs.locationId, organizationLocations.id))
      .innerJoin(organizationDepartments, eq(jobs.departmentId, organizationDepartments.id))
      .where(eq(jobs.id, jobId))
      .limit(1)

    return result[0] || null
  } catch (error) {
    console.error('Error fetching job:', error)
    return null
  }
}


export async function getOrganizationJobs(organizationId: string): Promise<JobWithRelations[]> {
  try {
    // Get jobs for the organization using WorkOS organization ID
    const result = await db
      .select({
        id: jobs.id,
        organizationId: jobs.organizationId,
        title: jobs.title,
        description: jobs.description,
        locationId: jobs.locationId,
        departmentId: jobs.departmentId,
        jobType: jobs.jobType,
        status: jobs.status,
        aiRecommendationAutorun: jobs.aiRecommendationAutorun,
        aiRecommendationSystemPrompt: jobs.aiRecommendationSystemPrompt,
        publishedAt: jobs.publishedAt,
        createdAt: jobs.createdAt,
        location: {
          id: organizationLocations.id,
          name: organizationLocations.name,
        },
        department: {
          id: organizationDepartments.id,
          name: organizationDepartments.name,
        },
      })
      .from(jobs)
      .innerJoin(organizationLocations, eq(jobs.locationId, organizationLocations.id))
      .innerJoin(organizationDepartments, eq(jobs.departmentId, organizationDepartments.id))
      .where(eq(jobs.organizationId, organizationId))
      .orderBy(desc(jobs.createdAt))

    return result
  } catch (error) {
    console.error('Error fetching organization jobs:', error)
    return []
  }
}

export async function publishJob(jobId: string): Promise<boolean> {
  try {
    const result = await db
      .update(jobs)
      .set({
        status: 'published',
        publishedAt: new Date(),
      })
      .where(eq(jobs.id, jobId))

    return true
  } catch (error) {
    console.error('Error publishing job:', error)
    return false
  }
}

export async function closeJob(jobId: string): Promise<boolean> {
  try {
    await db
      .update(jobs)
      .set({ status: 'closed' })
      .where(eq(jobs.id, jobId))

    return true
  } catch (error) {
    console.error('Error closing job:', error)
    return false
  }
}

export async function createApplication(applicationData: Omit<NewApplication, 'id' | 'createdAt'>): Promise<Application | null> {
  try {
    const [newApplication] = await db
      .insert(applications)
      .values(applicationData)
      .returning()

    return newApplication
  } catch (error) {
    console.error('Error creating application:', error)
    return null
  }
}

export async function getJobApplications(jobId: string): Promise<Application[]> {
  try {
    const result = await db
      .select()
      .from(applications)
      .where(eq(applications.jobId, jobId))
      .orderBy(desc(applications.createdAt))

    return result
  } catch (error) {
    console.error('Error fetching job applications:', error)
    return []
  }
}

export async function updateApplicationStatus(applicationId: string, status: Application['status']): Promise<boolean> {
  try {
    await db
      .update(applications)
      .set({ status })
      .where(eq(applications.id, applicationId))

    return true
  } catch (error) {
    console.error('Error updating application status:', error)
    return false
  }
}

export async function getJobWithOrganization(jobId: string): Promise<{ job: JobWithRelations; organization: any } | null> {
  try {
    // First get the job details
    const job = await getJob(jobId)
    if (!job) return null

    // Then get the organization from WorkOS
    const organization = await getOrganization({ organizationId: job.organizationId })
    if (!organization) return null

    return {
      job,
      organization,
    }
  } catch (error) {
    console.error('Error fetching job with organization:', error)
    return null
  }
}
