import { pgTable, pgEnum, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { jobs, jobStages } from './jobs'

// Application-related enums
export const applicationStatusEnum = pgEnum('application_status', ['submitted', 'under_review', 'interview', 'accepted', 'rejected'])
export const recommendationTypeEnum = pgEnum('recommendation_type', ['move_to_next_stage', 'maybe', 'no'])
export const userAcceptanceStateEnum = pgEnum('user_acceptance_state', ['pending', 'accepted', 'rejected'])
export const aiProcessingStatusEnum = pgEnum('ai_processing_status', ['processing', 'completed', 'failed'])

// Applications table
export const applications = pgTable('applications', {
  id: uuid('id').primaryKey().defaultRandom(),
  jobId: uuid('job_id').notNull().references(() => jobs.id, { onDelete: 'cascade' }),
  organizationId: text('organization_id').notNull(), // WorkOS organization ID
  applicantName: text('applicant_name').notNull(),
  applicantEmail: text('applicant_email').notNull(),
  status: applicationStatusEnum('status').default('submitted').notNull(),
  currentStageId: uuid('current_stage_id').references(() => jobStages.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Application recommendations
export const applicationRecommendations = pgTable('application_recommendations', {
  id: uuid('id').primaryKey().defaultRandom(),
  applicationId: uuid('application_id').notNull().references(() => applications.id, { onDelete: 'cascade' }),
  jobStageId: uuid('job_stage_id').notNull().references(() => jobStages.id, { onDelete: 'cascade' }),
  organizationId: text('organization_id').notNull(), // WorkOS organization ID
  processingStatus: aiProcessingStatusEnum('processing_status').default('processing').notNull(),
  formattedApplication: text('formatted_application'),
  recommendation: recommendationTypeEnum('recommendation'),
  recommendationJustification: text('recommendation_justification'),
  errorMessage: text('error_message'), // For storing error details when processing fails
  userAcceptanceState: userAcceptanceStateEnum('user_acceptance_state').default('pending').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Documents table
export const documents = pgTable('documents', {
  id: uuid('id').primaryKey().defaultRandom(),
  applicationId: uuid('application_id').notNull().references(() => applications.id, { onDelete: 'cascade' }),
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

export type Document = typeof documents.$inferSelect
export type NewDocument = typeof documents.$inferInsert 