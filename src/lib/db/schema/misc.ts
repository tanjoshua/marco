import { pgTable, text, timestamp, boolean, uuid, json } from 'drizzle-orm/pg-core'

// Organization stage templates
export const organizationStageTemplates = pgTable('organization_stage_templates', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: text('organization_id').notNull(), // WorkOS organization ID
  name: text('name').notNull(),
  description: text('description'),
  stages: json('stages').notNull(),
  isSystemDefault: boolean('is_system_default').default(false),
  createdAt: timestamp('created_at').defaultNow(),
})

// Waitlist table
export const waitlist = pgTable('waitlist', {
  email: text('email').primaryKey(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Types
export type OrganizationStageTemplate = typeof organizationStageTemplates.$inferSelect
export type NewOrganizationStageTemplate = typeof organizationStageTemplates.$inferInsert

export type Waitlist = typeof waitlist.$inferSelect
export type NewWaitlist = typeof waitlist.$inferInsert 