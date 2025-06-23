import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

// Organization locations
export const organizationLocations = pgTable('organization_locations', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: text('organization_id').notNull(), // WorkOS organization ID
  name: text('name').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Organization departments
export const organizationDepartments = pgTable('organization_departments', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: text('organization_id').notNull(), // WorkOS organization ID
  name: text('name').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Types
export type OrganizationLocation = typeof organizationLocations.$inferSelect
export type NewOrganizationLocation = typeof organizationLocations.$inferInsert

export type OrganizationDepartment = typeof organizationDepartments.$inferSelect
export type NewOrganizationDepartment = typeof organizationDepartments.$inferInsert 