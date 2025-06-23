import { db } from "@/lib/db";
import { organizationDepartments, organizationLocations } from "@/lib/db/schema/organization";
import { eq } from "drizzle-orm";

export async function getOrganizationLocations(organizationId: string) {
  const locations = await db.select().from(organizationLocations).where(eq(organizationLocations.organizationId, organizationId));
  return locations;
}

export async function getOrganizationDepartments(organizationId: string) {
  const departments = await db.select().from(organizationDepartments).where(eq(organizationDepartments.organizationId, organizationId));
  return departments;
}