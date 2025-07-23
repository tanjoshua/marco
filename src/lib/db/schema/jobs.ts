import { pgTable, pgEnum, text, timestamp, boolean, integer, uuid } from 'drizzle-orm/pg-core'
import { organizationLocations, organizationDepartments } from './organization'

// Job-related enum
export const jobStatusEnum = pgEnum('job_status', ['draft', 'published', 'closed'])

// Jobs table
export const jobs = pgTable('jobs', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: text('organization_id').notNull(), // WorkOS organization ID
  title: text('title').notNull(),
  description: text('description').notNull(),
  locationId: uuid('location_id').notNull().references(() => organizationLocations.id),
  departmentId: uuid('department_id').notNull().references(() => organizationDepartments.id),
  jobType: text('job_type').notNull(),
  status: jobStatusEnum('status').default('draft').notNull(),
  publishedAt: timestamp('published_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Job stages
export const jobStages = pgTable('job_stages', {
  id: uuid('id').primaryKey().defaultRandom(),
  jobId: uuid('job_id').notNull().references(() => jobs.id, { onDelete: 'cascade' }),
  organizationId: text('organization_id').notNull(), // WorkOS organization ID
  name: text('name').notNull(),
  description: text('description'),
  stageOrder: integer('stage_order').notNull(),
  isDefault: boolean('is_default').default(false),
  aiRecommendationAutorun: boolean('ai_recommendation_autorun').default(false).notNull(),
  aiRecommendationSystemPrompt: text('ai_recommendation_system_prompt'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
})

// Types
export type Job = typeof jobs.$inferSelect
export type NewJob = typeof jobs.$inferInsert

export type JobStage = typeof jobStages.$inferSelect
export type NewJobStage = typeof jobStages.$inferInsert 