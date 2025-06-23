"use server";

import { db } from '@/lib/db'
import { organizationLocations, organizationDepartments } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

// Location Actions
export async function addLocation(organizationId: string, name: string) {
  try {
    // Validate inputs
    if (!organizationId || !name?.trim()) {
      return {
        success: false,
        error: 'Organization ID and location name are required'
      }
    }

    const trimmedName = name.trim()

    // Check if location already exists for this organization
    const existingLocation = await db
      .select({ id: organizationLocations.id })
      .from(organizationLocations)
      .where(
        and(
          eq(organizationLocations.organizationId, organizationId),
          eq(organizationLocations.name, trimmedName)
        )
      )
      .limit(1)

    if (existingLocation.length > 0) {
      return {
        success: false,
        error: 'A location with this name already exists'
      }
    }

    // Create the location
    const [newLocation] = await db
      .insert(organizationLocations)
      .values({
        organizationId,
        name: trimmedName,
      })
      .returning()

    if (!newLocation) {
      return {
        success: false,
        error: 'Failed to create location'
      }
    }

    // Revalidate the settings page
    revalidatePath(`/dashboard/org/${organizationId}/settings`)

    return {
      success: true,
      location: newLocation
    }
  } catch (error) {
    console.error('Add location error:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function removeLocation(organizationId: string, locationId: string) {
  try {
    // Validate inputs
    if (!organizationId || !locationId) {
      return {
        success: false,
        error: 'Organization ID and location ID are required'
      }
    }

    // Delete the location (only if it belongs to the organization)
    const deletedLocation = await db
      .delete(organizationLocations)
      .where(
        and(
          eq(organizationLocations.id, locationId),
          eq(organizationLocations.organizationId, organizationId)
        )
      )
      .returning()

    if (deletedLocation.length === 0) {
      return {
        success: false,
        error: 'Location not found or access denied'
      }
    }

    // Revalidate the settings page
    revalidatePath(`/dashboard/org/${organizationId}/settings`)

    return {
      success: true,
      message: 'Location deleted successfully'
    }
  } catch (error) {
    console.error('Remove location error:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

// Department Actions
export async function addDepartment(organizationId: string, name: string) {
  try {
    // Validate inputs
    if (!organizationId || !name?.trim()) {
      return {
        success: false,
        error: 'Organization ID and department name are required'
      }
    }

    const trimmedName = name.trim()

    // Check if department already exists for this organization
    const existingDepartment = await db
      .select({ id: organizationDepartments.id })
      .from(organizationDepartments)
      .where(
        and(
          eq(organizationDepartments.organizationId, organizationId),
          eq(organizationDepartments.name, trimmedName)
        )
      )
      .limit(1)

    if (existingDepartment.length > 0) {
      return {
        success: false,
        error: 'A department with this name already exists'
      }
    }

    // Create the department
    const [newDepartment] = await db
      .insert(organizationDepartments)
      .values({
        organizationId,
        name: trimmedName,
      })
      .returning()

    if (!newDepartment) {
      return {
        success: false,
        error: 'Failed to create department'
      }
    }

    // Revalidate the settings page
    revalidatePath(`/dashboard/org/${organizationId}/settings`)

    return {
      success: true,
      department: newDepartment
    }
  } catch (error) {
    console.error('Add department error:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function removeDepartment(organizationId: string, departmentId: string) {
  try {
    // Validate inputs
    if (!organizationId || !departmentId) {
      return {
        success: false,
        error: 'Organization ID and department ID are required'
      }
    }

    // Delete the department (only if it belongs to the organization)
    const deletedDepartment = await db
      .delete(organizationDepartments)
      .where(
        and(
          eq(organizationDepartments.id, departmentId),
          eq(organizationDepartments.organizationId, organizationId)
        )
      )
      .returning()

    if (deletedDepartment.length === 0) {
      return {
        success: false,
        error: 'Department not found or access denied'
      }
    }

    // Revalidate the settings page
    revalidatePath(`/dashboard/org/${organizationId}/settings`)

    return {
      success: true,
      message: 'Department deleted successfully'
    }
  } catch (error) {
    console.error('Remove department error:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}