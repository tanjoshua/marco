import { pgTable, text, timestamp, boolean, uuid, json } from 'drizzle-orm/pg-core'

// Stage templates
export const stageTemplates = pgTable('stage_templates', {
  id: uuid('id').primaryKey().defaultRandom(),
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
export type StageTemplate = typeof stageTemplates.$inferSelect
export type NewStageTemplate = typeof stageTemplates.$inferInsert

export type Waitlist = typeof waitlist.$inferSelect
export type NewWaitlist = typeof waitlist.$inferInsert 