import { db } from '@/lib/db'
import { jobs, jobStages, type Job, type NewJob, type JobStage } from '@/lib/db/schema/jobs'
import { organizationLocations, organizationDepartments } from '@/lib/db/schema/organization'
import { applications, applicationRecommendations, documents, type Application, type NewApplication, type ApplicationRecommendation, type Document } from '@/lib/db/schema/applications'
import { eq, desc, asc, and } from 'drizzle-orm'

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

export interface ApplicationWithRelations extends Application {
  currentStage?: JobStage | null
  applicationRecommendations?: ApplicationRecommendation | null
  // Helper property to determine AI recommendation status
  aiRecommendationStatus: 'not_started' | 'processing' | 'completed' | 'failed'
}

export interface ApplicationDetailWithRelations extends Application {
  job: JobWithRelations
  documents: Document[]
  applicationRecommendations?: ApplicationRecommendation | null
  // Helper property to determine AI recommendation status
  aiRecommendationStatus: 'not_started' | 'processing' | 'completed' | 'failed'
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
    await db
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

export async function getJobStages(jobId: string): Promise<JobStage[]> {
  try {
    const result = await db
      .select()
      .from(jobStages)
      .where(eq(jobStages.jobId, jobId))
      .orderBy(asc(jobStages.stageOrder))

    return result
  } catch (error) {
    console.error('Error fetching job stages:', error)
    return []
  }
}

export async function getJobApplicationsWithRelations(jobId: string): Promise<ApplicationWithRelations[]> {
  try {
    const result = await db
      .select({
        // Application fields
        id: applications.id,
        jobId: applications.jobId,
        organizationId: applications.organizationId,
        applicantName: applications.applicantName,
        applicantEmail: applications.applicantEmail,
        status: applications.status,
        currentStageId: applications.currentStageId,
        createdAt: applications.createdAt,
        // Current stage fields
        currentStage: {
          id: jobStages.id,
          jobId: jobStages.jobId,
          organizationId: jobStages.organizationId,
          name: jobStages.name,
          description: jobStages.description,
          stageOrder: jobStages.stageOrder,
          isDefault: jobStages.isDefault,
          createdAt: jobStages.createdAt,
          updatedAt: jobStages.updatedAt,
        },
        // Application recommendation fields
        applicationRecommendations: {
          id: applicationRecommendations.id,
          applicationId: applicationRecommendations.applicationId,
          jobStageId: applicationRecommendations.jobStageId,
          organizationId: applicationRecommendations.organizationId,
          processingStatus: applicationRecommendations.processingStatus,
          formattedApplication: applicationRecommendations.formattedApplication,
          recommendation: applicationRecommendations.recommendation,
          recommendationJustification: applicationRecommendations.recommendationJustification,
          errorMessage: applicationRecommendations.errorMessage,
          userAcceptanceState: applicationRecommendations.userAcceptanceState,
          createdAt: applicationRecommendations.createdAt,
          updatedAt: applicationRecommendations.updatedAt,
        }
      })
      .from(applications)
      .leftJoin(jobStages, eq(applications.currentStageId, jobStages.id))
      .leftJoin(applicationRecommendations, and(
        eq(applications.id, applicationRecommendations.applicationId),
        eq(applications.currentStageId, applicationRecommendations.jobStageId)
      ))
      .where(eq(applications.jobId, jobId))
      .orderBy(desc(applications.createdAt))

    // Transform the result to match the expected interface
    return result.map(row => ({
      id: row.id,
      jobId: row.jobId,
      organizationId: row.organizationId,
      applicantName: row.applicantName,
      applicantEmail: row.applicantEmail,
      status: row.status,
      currentStageId: row.currentStageId,
      createdAt: row.createdAt,
      currentStage: row.currentStage?.id ? row.currentStage : null,
      applicationRecommendations: row.applicationRecommendations?.id ? row.applicationRecommendations : null,
      // Calculate AI recommendation status based on applicationRecommendations
      aiRecommendationStatus: row.applicationRecommendations?.id 
        ? row.applicationRecommendations.processingStatus 
        : 'not_started' as const
    }))
  } catch (error) {
    console.error('Error fetching job applications with relations:', error)
    return []
  }
}

export async function getApplicationDetail(applicationId: string): Promise<ApplicationDetailWithRelations | null> {
  try {
    // First, get the application
    const applicationResult = await db
      .select()
      .from(applications)
      .where(eq(applications.id, applicationId))
      .limit(1)

    if (applicationResult.length === 0) {
      return null
    }

    const application = applicationResult[0]

    // Get the job with related data
    const job = await getJob(application.jobId)
    if (!job) {
      return null
    }

    // Get documents for this application
    const documentsResult = await db
      .select()
      .from(documents)
      .where(eq(documents.applicationId, applicationId))
      .orderBy(desc(documents.createdAt))

    // Get AI recommendation for this application's current stage
    const recommendationResult = application.currentStageId 
      ? await db
          .select()
          .from(applicationRecommendations)
          .where(and(
            eq(applicationRecommendations.applicationId, applicationId),
            eq(applicationRecommendations.jobStageId, application.currentStageId)
          ))
          .limit(1)
      : []

    const recommendation = recommendationResult[0] || null
    
    return {
      ...application,
      job,
      documents: documentsResult,
      applicationRecommendations: recommendation,
      // Calculate AI recommendation status based on applicationRecommendations
      aiRecommendationStatus: recommendation 
        ? recommendation.processingStatus 
        : 'not_started' as const
    }
  } catch (error) {
    console.error('Error fetching application detail:', error)
    return null
  }
}
