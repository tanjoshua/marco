"use server";

import { db } from '@/lib/db'
import { organizationLocations, organizationDepartments } from '@/lib/db/schema'
import { organizationStageTemplates } from '@/lib/db/schema/misc'
import { eq, and } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { workos } from '@/lib/workos'
import { withAuth } from '@workos-inc/authkit-nextjs'
import { stripe, STRIPE_PRICE_IDS } from '@/lib/stripe'

interface JobStage {
  name: string;
  description: string;
  order: number;
}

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

// Stage Template Actions
export async function addStageTemplate(
  organizationId: string, 
  name: string, 
  description: string | null, 
  stages: JobStage[]
) {
  try {
    // Validate inputs
    if (!organizationId || !name?.trim() || !stages || stages.length === 0) {
      return {
        success: false,
        error: 'Organization ID, template name, and at least one stage are required'
      }
    }

    const trimmedName = name.trim()

    // Check if template already exists for this organization
    const existingTemplate = await db
      .select({ id: organizationStageTemplates.id })
      .from(organizationStageTemplates)
      .where(
        and(
          eq(organizationStageTemplates.organizationId, organizationId),
          eq(organizationStageTemplates.name, trimmedName)
        )
      )
      .limit(1)

    if (existingTemplate.length > 0) {
      return {
        success: false,
        error: 'A stage template with this name already exists'
      }
    }

    // Create the stage template
    const [newTemplate] = await db
      .insert(organizationStageTemplates)
      .values({
        organizationId,
        name: trimmedName,
        description: description?.trim() || null,
        stages: stages,
        isSystemDefault: false,
      })
      .returning()

    if (!newTemplate) {
      return {
        success: false,
        error: 'Failed to create stage template'
      }
    }

    // Revalidate the settings page
    revalidatePath(`/dashboard/org/${organizationId}/settings`)

    return {
      success: true,
      template: newTemplate
    }
  } catch (error) {
    console.error('Add stage template error:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function removeStageTemplate(organizationId: string, templateId: string) {
  try {
    // Validate inputs
    if (!organizationId || !templateId) {
      return {
        success: false,
        error: 'Organization ID and template ID are required'
      }
    }

    // Delete the template (only if it belongs to the organization)
    const deletedTemplate = await db
      .delete(organizationStageTemplates)
      .where(
        and(
          eq(organizationStageTemplates.id, templateId),
          eq(organizationStageTemplates.organizationId, organizationId)
        )
      )
      .returning()

    if (deletedTemplate.length === 0) {
      return {
        success: false,
        error: 'Stage template not found or access denied'
      }
    }

    // Revalidate the settings page
    revalidatePath(`/dashboard/org/${organizationId}/settings`)

    return {
      success: true,
      message: 'Stage template deleted successfully'
    }
  } catch (error) {
    console.error('Remove stage template error:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

// Organization Creation Action
export async function createOrganization(name: string, slug: string, plan: 'basic' | 'pro' = 'basic') {
  try {
    // Get the current user
    const userInfo = await withAuth({ ensureSignedIn: true })
    if (!userInfo || !userInfo.user) {
      return {
        success: false,
        error: 'Authentication required'
      }
    }

    // Validate inputs
    if (!name?.trim()) {
      return {
        success: false,
        error: 'Organization name is required'
      }
    }

    if (!slug?.trim()) {
      return {
        success: false,
        error: 'Organization slug is required'
      }
    }

    const trimmedName = name.trim()
    const trimmedSlug = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '')

    // Check if slug is already taken (since external_id must be unique)
    try {
      const existingOrg = await workos.organizations.getOrganizationByExternalId(trimmedSlug)
      if (existingOrg) {
        return {
          success: false,
          error: 'This job board URL is already taken. Please choose a different one.'
        }
      }
    } catch (error) {
      // Organization not found is expected - means slug is available
      // Only re-throw if it's not a 404 error
      if (error && typeof error === 'object' && 'status' in error && error.status !== 404) {
        throw error
      }
    }

    // Create organization in WorkOS with slug as external_id
    const organization = await workos.organizations.createOrganization({
      name: trimmedName,
      externalId: trimmedSlug, // Use slug as external identifier
      allowProfilesOutsideOrganization: false,
    })

    if (!organization) {
      return {
        success: false,
        error: 'Failed to create organization'
      }
    }

    // Create Stripe customer for billing
    const stripeCustomer = await stripe.customers.create({
      email: userInfo.user.email,
      name: trimmedName,
      metadata: {
        organizationId: organization.id,
        workosUserId: userInfo.user.id,
        plan: plan,
      },
    })

    // Link Stripe customer to WorkOS organization for entitlements integration
    await workos.organizations.updateOrganization({
      organization: organization.id,
      stripeCustomerId: stripeCustomer.id,
    })

    // Add the user as an organization member with admin role
    await workos.userManagement.createOrganizationMembership({
      userId: userInfo.user.id,
      organizationId: organization.id,
      roleSlug: 'admin', // Assuming 'admin' role exists in WorkOS
    })

    // Create default stage template with simplified 3-stage process
    const defaultStages = [
      { name: 'Application Review', description: 'Initial review of application', order: 1 },
      { name: 'Interview', description: 'Interview with hiring team', order: 2 },
      { name: 'Offer', description: 'Offer extended to candidate', order: 3 }
    ]

    await db.insert(organizationStageTemplates).values({
      organizationId: organization.id,
      name: 'Default Hiring Process',
      description: 'Standard hiring workflow for most positions',
      stages: defaultStages,
      isSystemDefault: true,
    })

    // Create Stripe checkout session for the selected plan
    const priceId = STRIPE_PRICE_IDS[plan]
    const checkoutSession = await stripe.checkout.sessions.create({
      customer: stripeCustomer.id,
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      allow_promotion_codes: true,
      success_url: `${process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000'}/dashboard/org/${organization.id}?setup=success`,
      cancel_url: `${process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000'}/dashboard/org/${organization.id}?setup=cancelled&plan=${plan}`,
      metadata: {
        organizationId: organization.id,
        workosUserId: userInfo.user.id,
        plan: plan,
      },
      subscription_data: {
        metadata: {
          organizationId: organization.id,
          workosUserId: userInfo.user.id,
          plan: plan,
        },
      },
    })

    return {
      success: true,
      organization: organization,
      stripeCustomer: stripeCustomer,
      checkoutUrl: checkoutSession.url,
      message: 'Organization created successfully'
    }
  } catch (error) {
    console.error('Create organization error:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

// Create checkout session for existing organization (retry payment)
export async function createCheckoutSession(organizationId: string, plan: 'basic' | 'pro') {
  try {
    const userInfo = await withAuth({ ensureSignedIn: true })
    if (!userInfo || !userInfo.user) {
      return {
        success: false,
        error: 'Authentication required'
      }
    }

    // Get the organization to verify user has access and get Stripe customer ID
    const organization = await workos.organizations.getOrganization(organizationId)
    if (!organization) {
      return {
        success: false,
        error: 'Organization not found'
      }
    }

    // Verify user is a member of this organization
    const memberships = await workos.userManagement.listOrganizationMemberships({
      userId: userInfo.user.id,
      organizationId: organizationId
    })

    if (!memberships.data.length) {
      return {
        success: false,
        error: 'Access denied'
      }
    }

    if (!organization.stripeCustomerId) {
      return {
        success: false,
        error: 'Billing not set up for this organization'
      }
    }

    // Create new checkout session
    const priceId = STRIPE_PRICE_IDS[plan]
    const checkoutSession = await stripe.checkout.sessions.create({
      customer: organization.stripeCustomerId,
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      allow_promotion_codes: true,
      success_url: `${process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000'}/dashboard/org/${organizationId}?setup=success`,
      cancel_url: `${process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000'}/dashboard/org/${organizationId}?setup=cancelled&plan=${plan}`,
      metadata: {
        organizationId: organizationId,
        workosUserId: userInfo.user.id,
        plan: plan,
      },
      subscription_data: {
        metadata: {
          organizationId: organizationId,
          workosUserId: userInfo.user.id,
          plan: plan,
        },
      },
    })

    return {
      success: true,
      checkoutUrl: checkoutSession.url
    }
  } catch (error) {
    console.error('Create checkout session error:', error)
    return {
      success: false,
      error: 'Failed to create checkout session'
    }
  }
}

// Create Stripe Customer Portal session
export async function createCustomerPortalSession(organizationId: string) {
  try {
    const userInfo = await withAuth({ ensureSignedIn: true })
    if (!userInfo || !userInfo.user) {
      return {
        success: false,
        error: 'Authentication required'
      }
    }

    // Get the organization to verify user has access and get Stripe customer ID
    const organization = await workos.organizations.getOrganization(organizationId)
    if (!organization) {
      return {
        success: false,
        error: 'Organization not found'
      }
    }

    // Verify user is a member of this organization
    const memberships = await workos.userManagement.listOrganizationMemberships({
      userId: userInfo.user.id,
      organizationId: organizationId
    })

    if (!memberships.data.length) {
      return {
        success: false,
        error: 'Access denied'
      }
    }

    if (!organization.stripeCustomerId) {
      return {
        success: false,
        error: 'Billing not set up for this organization'
      }
    }

    // Create customer portal session
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: organization.stripeCustomerId,
      return_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/org/${organizationId}/settings/billing`,
    })

    return {
      success: true,
      portalUrl: portalSession.url
    }
  } catch (error) {
    console.error('Create customer portal session error:', error)
    return {
      success: false,
      error: 'Failed to create billing portal session'
    }
  }
}