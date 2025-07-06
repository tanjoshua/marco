import { relations } from 'drizzle-orm'
import { organizationLocations, organizationDepartments } from './organization'
import { jobs, jobStages } from './jobs'
import { applications, applicationRecommendations, documents } from './applications'

// Organization relations
export const organizationLocationsRelations = relations(organizationLocations, ({ many }) => ({
  jobs: many(jobs),
}))

export const organizationDepartmentsRelations = relations(organizationDepartments, ({ many }) => ({
  jobs: many(jobs),
}))

// Job relations
export const jobsRelations = relations(jobs, ({ one, many }) => ({
  location: one(organizationLocations, {
    fields: [jobs.locationId],
    references: [organizationLocations.id],
  }),
  department: one(organizationDepartments, {
    fields: [jobs.departmentId],
    references: [organizationDepartments.id],
  }),
  applications: many(applications),
  stages: many(jobStages),
}))

export const jobStagesRelations = relations(jobStages, ({ one, many }) => ({
  job: one(jobs, {
    fields: [jobStages.jobId],
    references: [jobs.id],
  }),
  applications: many(applications),
  recommendations: many(applicationRecommendations),
}))

// Application relations
export const applicationsRelations = relations(applications, ({ one, many }) => ({
  job: one(jobs, {
    fields: [applications.jobId],
    references: [jobs.id],
  }),
  currentStage: one(jobStages, {
    fields: [applications.currentStageId],
    references: [jobStages.id],
  }),
  recommendation: one(applicationRecommendations),
  documents: many(documents),
}))

export const applicationRecommendationsRelations = relations(applicationRecommendations, ({ one }) => ({
  application: one(applications, {
    fields: [applicationRecommendations.applicationId],
    references: [applications.id],
  }),
  jobStage: one(jobStages, {
    fields: [applicationRecommendations.jobStageId],
    references: [jobStages.id],
  }),
}))

export const documentsRelations = relations(documents, ({ one }) => ({
  application: one(applications, {
    fields: [documents.applicationId],
    references: [applications.id],
  }),
})) 