import { pgTable, pgEnum, text, timestamp, boolean, uuid } from 'drizzle-orm/pg-core'
import { jobs, jobStages } from './jobs'

// Application-related enums
export const applicationStatusEnum = pgEnum('application_status', ['submitted', 'under_review', 'interview', 'accepted', 'rejected'])
export const aiRecommendationStatusEnum = pgEnum('ai_recommendation_status', ['not_started', 'processing', 'completed'])
export const recommendationTypeEnum = pgEnum('recommendation_type', ['move_to_next_stage', 'maybe', 'no'])

// Applications table
export const applications = pgTable('applications', {
  id: uuid('id').primaryKey().defaultRandom(),
  jobId: uuid('job_id').notNull().references(() => jobs.id),
  organizationId: text('organization_id').notNull(), // WorkOS organization ID
  applicantName: text('applicant_name').notNull(),
  applicantEmail: text('applicant_email').notNull(),
  status: applicationStatusEnum('status').default('submitted').notNull(),
  aiRecommendationStatus: aiRecommendationStatusEnum('ai_recommendation_status').default('not_started').notNull(),
  currentStageId: uuid('current_stage_id').references(() => jobStages.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Application recommendations
export const applicationRecommendations = pgTable('application_recommendations', {
  id: uuid('id').primaryKey().defaultRandom(),
  applicationId: uuid('application_id').notNull().references(() => applications.id),
  organizationId: text('organization_id').notNull(), // WorkOS organization ID
  formattedApplication: text('formatted_application').notNull(),
  recommendation: recommendationTypeEnum('recommendation').notNull(),
  recommendationJustification: text('recommendation_justification').notNull(),
  userAcceptedRecommendation: boolean('user_accepted_recommendation').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Application stage history
export const applicationStageHistory = pgTable('application_stage_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  applicationId: uuid('application_id').notNull().references(() => applications.id),
  jobStageId: uuid('job_stage_id').notNull().references(() => jobStages.id),
  organizationId: text('organization_id').notNull(), // WorkOS organization ID
  movedByUserId: text('moved_by_user_id'), // WorkOS user ID
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
})

// Documents table
export const documents = pgTable('documents', {
  id: uuid('id').primaryKey().defaultRandom(),
  applicationId: uuid('application_id').notNull().references(() => applications.id),
  organizationId: text('organization_id').notNull(), // WorkOS organization ID
  fileName: text('file_name').notNull(),
  filePath: text('file_path').notNull(),
  documentType: text('document_type').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Types
export type Application = typeof applications.$inferSelect
export type NewApplication = typeof applications.$inferInsert

export type ApplicationRecommendation = typeof applicationRecommendations.$inferSelect
export type NewApplicationRecommendation = typeof applicationRecommendations.$inferInsert

export type ApplicationStageHistory = typeof applicationStageHistory.$inferSelect
export type NewApplicationStageHistory = typeof applicationStageHistory.$inferInsert

export type Document = typeof documents.$inferSelect
export type NewDocument = typeof documents.$inferInsert 