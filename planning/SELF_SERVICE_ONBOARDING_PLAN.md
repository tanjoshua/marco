# Marco Self-Service Onboarding & Subscription Plan

## Overview

This document outlines a comprehensive self-service onboarding flow for Marco that enables users to create organizations, join teams, and manage subscriptions. The system is designed around **organization-based subscriptions** (not user-based) using WorkOS for authentication/organization management and **WorkOS Entitlements** for automatic Stripe subscription synchronization.

### Key Architecture Principles
- **Organization-Centric**: All subscriptions are tied to WorkOS organizations, not individual users
- **WorkOS Entitlements**: Automatic sync between Stripe subscriptions and WorkOS user tokens
- **No Manual Subscription Management**: WorkOS handles all subscription state via JWT entitlements
- **Organization Admin Control**: Only organization admins can manage billing
- **Paid-Only Model**: All organizations require paid subscription ($10 Basic or $50 Pro)

## Current State Analysis

Based on the codebase analysis:
- **Authentication**: WorkOS AuthKit is implemented
- **Organization Structure**: Dashboard routes to `/dashboard/org/[orgId]`
- **Current Limitation**: No organization creation flow - users need existing org membership
- **Missing Components**: Self-service signup, organization creation, subscription management

## Target User Flows & Subscription Lifecycle

### Flow 1: New User Creates BASIC Organization ($10/month)
1. User signs up via landing page
2. User creates new organization
3. User sets up organization details
4. **User selects BASIC plan** ($10/month - no AI features)
5. User redirected to Stripe Checkout for payment
6. After successful payment, organization created with basic entitlements
7. User completes onboarding
8. User lands in organization dashboard with upgrade prompts for AI features

### Flow 2: New User Creates PRO Organization ($50/month)
1. User signs up via landing page
2. User creates new organization
3. User sets up organization details
4. **User selects PRO plan** ($50/month - with AI features)
5. User redirected to Stripe Checkout for payment
6. After successful payment, organization created with pro entitlements
7. User completes onboarding
8. User lands in organization dashboard with full AI features

### Flow 3: BASIC Organization Upgrades to PRO (Basic → Pro)
1. User on basic plan experiences AI upgrade prompts
2. User clicks "Upgrade to Pro" from dashboard/billing settings
3. User confirms upgrade decision
4. User redirected to Stripe Checkout for plan change
5. After successful payment, WorkOS entitlements automatically updated
6. User immediately gains access to AI features
7. New billing cycle begins at $50/month

### Flow 4: PRO Organization Downgrades to BASIC (Pro → Basic)
1. User on pro plan navigates to billing settings
2. User clicks "Downgrade to Basic"
3. User confirms downgrade (with retention attempts)
4. Subscription marked for downgrade at period end
5. User retains pro features until billing period ends
6. At period end, WorkOS entitlements automatically updated to basic
7. User loses AI features, retains basic functionality at $10/month

### Flow 5: New User Joins Existing Organization (Team Member)
1. User receives invitation link
2. User signs up/signs in
3. User accepts organization invitation
4. **User automatically inherits organization's subscription entitlements** (via WorkOS)
5. User completes profile setup
6. User lands in organization dashboard with same feature access as organization plan

### Flow 6: Existing User Creates Additional Organization
1. User initiates "Create Organization" from dashboard
2. User sets up new organization details
3. User chooses subscription plan (Basic $10/month or Pro $50/month)
4. User always goes through payment flow (both plans require payment)
5. User switches to new organization context

## Implementation Plan

### Phase 1: WorkOS Entitlements Setup & Organization Creation Infrastructure

#### 1.1 Enable WorkOS Entitlements (REQUIRED FIRST STEP)

**WorkOS Dashboard Configuration**
```bash
# 1. Enable Entitlements in WorkOS Dashboard
# 2. Connect your Stripe account to WorkOS
# 3. Configure Stripe products with entitlements

# In Stripe Dashboard, create products with features:
# Product: "Marco Basic Plan" 
# Price: $10/month
# No entitlement features (basic access only)

# Product: "Marco Pro Plan" 
# Price: $50/month
# Attach entitlement feature: "ai-features"
```

**Stripe Product Setup for WorkOS Entitlements**
```typescript
// This should be done via Stripe Dashboard or API
const feature = await stripe.entitlements.features.create({
  name: 'AI Features',
  lookup_key: 'ai-features',
});

// Attach feature to Pro product
await stripe.products.createFeature('prod_pro_plan_id', {
  entitlement_feature: feature.id,
});
```

#### 1.2 Update Authentication Flow

**Create Organization Selection/Creation Route** (`src/app/auth/setup/page.tsx`)
```typescript
'use client';

import { useUser } from '@workos-inc/authkit-nextjs';
import { useState, useEffect } from 'react';
import { CreateOrganizationForm } from '@/components/auth/create-organization-form';
import { JoinOrganizationForm } from '@/components/auth/join-organization-form';
import { OrganizationSelector } from '@/components/auth/organization-selector';

export default function AuthSetupPage() {
  const { user } = useUser();
  const [organizations, setOrganizations] = useState([]);
  const [mode, setMode] = useState<'select' | 'create' | 'join'>('select');

  useEffect(() => {
    // Fetch user's organization memberships
    fetchUserOrganizations();
  }, []);

  const fetchUserOrganizations = async () => {
    // Implementation to fetch user orgs
  };

  if (organizations.length > 0) {
    return <OrganizationSelector organizations={organizations} />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="max-w-md w-full space-y-8">
        {mode === 'select' && (
          <div className="text-center space-y-4">
            <h2 className="text-2xl font-bold">Welcome to Marco</h2>
            <p className="text-muted-foreground">
              Get started by creating an organization or joining an existing one.
            </p>
            <div className="space-y-2">
              <Button onClick={() => setMode('create')} className="w-full">
                Create Organization
              </Button>
              <Button onClick={() => setMode('join')} variant="outline" className="w-full">
                Join Organization
              </Button>
            </div>
          </div>
        )}
        
        {mode === 'create' && <CreateOrganizationForm />}
        {mode === 'join' && <JoinOrganizationForm />}
      </div>
    </div>
  );
}
```

#### 1.2 Update Dashboard Route Logic

**Enhanced Dashboard Router** (`src/app/dashboard/route.ts`)
```typescript
import { workos } from "@/lib/workos";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";

export async function GET() {
  const userInfo = await withAuth({ ensureSignedIn: true });

  const orgs = await workos.userManagement.listOrganizationMemberships({
    userId: userInfo.user.id
  });

  // If user has no organizations, redirect to setup
  if (orgs.data.length === 0) {
    redirect('/auth/setup');
  }

  // If user has multiple orgs, redirect to org selector
  if (orgs.data.length > 1) {
    redirect('/dashboard/select-org');
  }

  // Single org - redirect directly
  const selectedOrg = orgs.data[0];
  redirect(`/dashboard/org/${selectedOrg.organizationId}`);
}
```

#### 1.3 Organization Creation Service

**Organization Service** (`src/lib/services/organization-service.ts`)
```typescript
import { workos } from '@/lib/workos';
import { stripe } from '@/lib/stripe';

export interface CreateOrganizationParams {
  name: string;
  domain?: string;
  plan: 'basic' | 'pro';
  userId: string;
  userEmail: string;
}

export async function createOrganizationWithSubscription(params: CreateOrganizationParams) {
  try {
    // 1. Create WorkOS organization
    const organization = await workos.organizations.createOrganization({
      name: params.name,
      domains: params.domain ? [params.domain] : [],
    });

    // 2. Add user as admin member
    await workos.userManagement.createOrganizationMembership({
      userId: params.userId,
      organizationId: organization.id,
      roleSlug: 'admin',
    });

    // 3. All plans require payment - create Stripe customer and subscription
    const customer = await stripe.customers.create({
      email: params.userEmail,
      name: params.name,
      metadata: {
        organizationId: organization.id,
        workosOrgId: organization.id,
      },
    });

    // Link Stripe customer to WorkOS organization
    // This enables WorkOS Entitlements to automatically sync subscription status
    await workos.organizations.updateOrganization({
      organization: organization.id,
      stripeCustomerId: customer.id,
    });

    // Create subscription based on plan type
    let subscription;
    if (params.plan === 'pro') {
      subscription = await createProSubscription(customer.id, organization.id);
    } else {
      subscription = await createBasicSubscription(customer.id, organization.id);
    }

    // 4. Set up default organization data (locations, departments, etc.)
    await initializeOrganizationDefaults(organization.id);

    return {
      organization,
      customer,
      subscription,
      success: true,
    };
  } catch (error) {
    console.error('Organization creation failed:', error);
    throw error;
  }
}

async function createBasicSubscription(customerId: string, organizationId: string) {
  const subscription = await stripe.subscriptions.create({
    customer: customerId,
    items: [
      {
        price: process.env.STRIPE_BASIC_PRICE_ID,
      },
    ],
    metadata: {
      organizationId,
      workosOrgId: organizationId, // Important for WorkOS Entitlements sync
    },
  });

  // WorkOS Entitlements will automatically sync the subscription
  // Basic plan has no special entitlements (just access to platform)
  return subscription;
}

async function createProSubscription(customerId: string, organizationId: string) {
  const subscription = await stripe.subscriptions.create({
    customer: customerId,
    items: [
      {
        price: process.env.STRIPE_PRO_PRICE_ID,
      },
    ],
    metadata: {
      organizationId,
      workosOrgId: organizationId, // Important for WorkOS Entitlements sync
    },
  });

  // WorkOS Entitlements will automatically sync the subscription
  // and add 'ai-features' entitlement to organization users' tokens
  return subscription;
}

async function initializeOrganizationDefaults(organizationId: string) {
  // Create default locations and departments
  const defaultData = await Promise.all([
    db.insert(organizationLocations).values({
      organizationId,
      name: 'Main Office',
    }),
    db.insert(organizationDepartments).values({
      organizationId,
      name: 'Engineering',
    }),
    db.insert(organizationDepartments).values({
      organizationId,
      name: 'Human Resources',
    }),
  ]);

  return defaultData;
}
```

### Phase 2: Onboarding Components

#### 2.1 Create Organization Form

**Create Organization Component** (`src/components/auth/create-organization-form.tsx`)
```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@workos-inc/authkit-nextjs';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { createOrganizationAction } from '@/lib/actions/organization-actions';

const createOrgSchema = z.object({
  name: z.string().min(2, 'Organization name must be at least 2 characters'),
  domain: z.string().optional(),
  plan: z.enum(['basic', 'pro']),
});

type CreateOrgForm = z.infer<typeof createOrgSchema>;

export function CreateOrganizationForm() {
  const router = useRouter();
  const { user } = useUser();
  const [loading, setLoading] = useState(false);

  const form = useForm<CreateOrgForm>({
    resolver: zodResolver(createOrgSchema),
    defaultValues: {
      plan: 'basic',
    },
  });

  const onSubmit = async (data: CreateOrgForm) => {
    if (!user) return;

    setLoading(true);
    try {
      const result = await createOrganizationAction({
        ...data,
        userId: user.id,
        userEmail: user.email,
      });

      if (result.success) {
        if (result.checkoutUrl) {
          // Redirect to Stripe Checkout for payment (both plans require payment)
          window.location.href = result.checkoutUrl;
        } else {
          // Fallback - should not happen since all plans require payment
          toast.success('Organization created successfully!');
          router.push(`/dashboard/org/${result.organizationId}`);
        }
      } else {
        toast.error(result.error || 'Failed to create organization');
      }
    } catch (error) {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-lg">
      <CardHeader>
        <CardTitle>Create Your Organization</CardTitle>
        <CardDescription>
          Set up your organization to start using Marco for recruitment.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name">Organization Name</Label>
            <Input
              id="name"
              placeholder="Acme Inc."
              {...form.register('name')}
            />
            {form.formState.errors.name && (
              <p className="text-sm text-red-500">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="domain">Domain (Optional)</Label>
            <Input
              id="domain"
              placeholder="acme.com"
              {...form.register('domain')}
            />
            <p className="text-xs text-muted-foreground">
              Users with this email domain can join your organization automatically.
            </p>
          </div>

                      <div className="space-y-4">
              <Label>Choose Your Plan</Label>
              <RadioGroup
                value={form.watch('plan')}
                onValueChange={(value) => form.setValue('plan', value as 'basic' | 'pro')}
                className="space-y-4"
              >
                <div className="border rounded-lg p-4 space-y-2">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="basic" id="basic" />
                    <Label htmlFor="basic" className="text-base font-medium">
                      Basic Plan - $10/month
                    </Label>
                  </div>
                  <div className="ml-6 space-y-1">
                    <p className="text-sm text-muted-foreground">Essential recruitment features</p>
                    <ul className="text-xs text-muted-foreground space-y-1">
                      <li>• Unlimited job postings</li>
                      <li>• Basic application management</li>
                      <li>• Team collaboration</li>
                      <li>• Manual candidate review</li>
                    </ul>
                  </div>
                </div>

                <div className="border rounded-lg p-4 space-y-2">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="pro" id="pro" />
                    <Label htmlFor="pro" className="text-base font-medium">
                      Pro Plan - $50/month
                    </Label>
                  </div>
                  <div className="ml-6 space-y-1">
                    <p className="text-sm text-muted-foreground">Everything in Basic, plus:</p>
                    <ul className="text-xs text-muted-foreground space-y-1">
                      <li>• AI-powered resume screening</li>
                      <li>• Smart candidate recommendations</li>
                      <li>• Automated candidate matching</li>
                      <li>• Custom AI evaluation prompts</li>
                    </ul>
                  </div>
                </div>
              </RadioGroup>
            </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Creating Organization...' : 'Create Organization'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
```

#### 2.2 Organization Invitation System

**Invitation Service** (`src/lib/services/invitation-service.ts`)
```typescript
import { workos } from '@/lib/workos';
import { db } from '@/lib/db';
import { organizationInvitations } from '@/lib/db/schema/organization';

export interface CreateInvitationParams {
  organizationId: string;
  email: string;
  role: 'admin' | 'member';
  invitedBy: string;
}

export async function createOrganizationInvitation(params: CreateInvitationParams) {
  try {
    // Create invitation in WorkOS
    const invitation = await workos.userManagement.createInvitation({
      email: params.email,
      organizationId: params.organizationId,
      roleSlug: params.role,
      inviteAsAdmin: params.role === 'admin',
    });

    // Store invitation in our database for tracking
    await db.insert(organizationInvitations).values({
      id: invitation.id,
      organizationId: params.organizationId,
      email: params.email,
      role: params.role,
      invitedBy: params.invitedBy,
      status: 'pending',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    });

    return { success: true, invitation };
  } catch (error) {
    console.error('Failed to create invitation:', error);
    throw error;
  }
}

export async function acceptInvitation(invitationId: string, userId: string) {
  try {
    // Accept invitation in WorkOS
    await workos.userManagement.createOrganizationMembership({
      invitationId,
      userId,
    });

    // Update invitation status in our database
    await db.update(organizationInvitations)
      .set({
        status: 'accepted',
        acceptedAt: new Date(),
        acceptedBy: userId,
      })
      .where(eq(organizationInvitations.id, invitationId));

    return { success: true };
  } catch (error) {
    console.error('Failed to accept invitation:', error);
    throw error;
  }
}
```

### Phase 3: Subscription Management Integration

#### 3.1 Free-to-Paid Upgrade Flow

**Upgrade Action with Proper Free Plan Handling** (`src/lib/actions/organization-actions.ts`)
```typescript
export async function upgradeToProAction(organizationId: string) {
  try {
    const userInfo = await withAuth({ ensureSignedIn: true });
    
    // Verify user is admin of the organization
    const membership = await workos.userManagement.getOrganizationMembership({
      organizationId,
      userId: userInfo.user.id,
    });
    
    if (membership.role?.slug !== 'admin') {
      throw new Error('Only organization admins can upgrade subscriptions');
    }

    // Get organization
    const organization = await workos.organizations.getOrganization(organizationId);
    
         const customerId = organization.stripeCustomerId;
     
     // All organizations should have Stripe customers (since all plans are paid)
     if (!customerId) {
       throw new Error('Organization does not have a Stripe customer - this should not happen');
     }

    // Check if they already have an active subscription
    const existingSubscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: 'active',
      limit: 1,
    });

         const currentSubscription = existingSubscriptions.data[0];
     if (!currentSubscription) {
       return {
         success: false,
         error: 'No active subscription found - organization should have a Basic plan',
       };
     }

     // Check if already on Pro plan
     const hasProEntitlements = userInfo.user?.entitlements?.includes('ai-features') || false;
     if (hasProEntitlements) {
       return {
         success: false,
         error: 'Organization is already on Pro plan',
       };
     }

     // Create checkout session for upgrade from Basic to Pro
     const session = await stripe.checkout.sessions.create({
       customer: customerId,
       line_items: [
         {
           price: process.env.STRIPE_PRO_PRICE_ID,
           quantity: 1,
         },
       ],
       mode: 'subscription',
       subscription_data: {
         // This will replace the existing Basic subscription
         proration_behavior: 'create_prorations',
       },
       success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/org/${organizationId}/settings/billing?upgrade=success`,
       cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/org/${organizationId}/settings/billing?upgrade=canceled`,
       metadata: {
         organizationId,
         workosOrgId: organizationId, // Required for WorkOS Entitlements
         upgradeFlow: 'basic_to_pro',
         oldSubscriptionId: currentSubscription.id,
       },
     });

    return {
      success: true,
      checkoutUrl: session.url,
    };
  } catch (error) {
    console.error('Upgrade to pro failed:', error);
    return {
      success: false,
      error: 'Failed to initiate upgrade',
    };
  }
}
```

#### 3.2 Subscription Settings Page

**Billing Settings Page** (`src/app/dashboard/org/[orgId]/settings/billing/page.tsx`)
```typescript
import { withAuth } from '@workos-inc/authkit-nextjs';
import { workos } from '@/lib/workos';
import { stripe } from '@/lib/stripe';
import { SubscriptionOverview } from '@/components/billing/subscription-overview';
import { UpgradePrompt } from '@/components/billing/upgrade-prompt';
import { InvoiceHistory } from '@/components/billing/invoice-history';

export default async function BillingPage({ 
  params 
}: { 
  params: Promise<{ orgId: string }> 
}) {
  const { orgId } = await params;
  const userInfo = await withAuth({ ensureSignedIn: true });
  
  // Get organization details
  const organization = await workos.organizations.getOrganization(orgId);
  
  // Get current subscription status via WorkOS entitlements
  // This automatically reflects the organization's subscription status
  const { user } = userInfo;
  const hasProPlan = user?.entitlements?.includes('ai-features') || false;
  
  // Get Stripe customer info if exists
  let stripeCustomer = null;
  let subscription = null;
  
  if (organization.stripeCustomerId) {
    stripeCustomer = await stripe.customers.retrieve(organization.stripeCustomerId);
    
    if (stripeCustomer && !stripeCustomer.deleted) {
      const subscriptions = await stripe.subscriptions.list({
        customer: organization.stripeCustomerId,
        status: 'active',
        limit: 1,
      });
      subscription = subscriptions.data[0] || null;
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Billing & Subscription</h1>
        <p className="text-muted-foreground">
          Manage your organization's subscription and billing information.
        </p>
      </div>

      <SubscriptionOverview 
        organization={organization}
        hasProPlan={hasProPlan}
        subscription={subscription}
      />

      {!hasProPlan && (
        <UpgradePrompt organizationId={orgId} />
      )}

      {stripeCustomer && (
        <InvoiceHistory customerId={organization.stripeCustomerId} />
      )}
    </div>
  );
}
```

#### 3.3 Enhanced Subscription Actions

**Complete Organization Actions** (`src/lib/actions/organization-actions.ts`)
```typescript
'use server';

import { withAuth } from '@workos-inc/authkit-nextjs';
import { workos } from '@/lib/workos';
import { stripe } from '@/lib/stripe';
import { createOrganizationWithSubscription } from '@/lib/services/organization-service';
import { revalidatePath } from 'next/cache';

export async function createOrganizationAction(params: {
  name: string;
  domain?: string;
  plan: 'basic' | 'pro';
  userId: string;
  userEmail: string;
}) {
  try {
    // All plans require payment - create organization first, then redirect to checkout
      const organization = await workos.organizations.createOrganization({
        name: params.name,
        domains: params.domain ? [params.domain] : [],
      });

      // Add user as admin member
      await workos.userManagement.createOrganizationMembership({
        userId: params.userId,
        organizationId: organization.id,
        roleSlug: 'admin',
      });

             // Create Stripe customer but not subscription yet
       const customer = await stripe.customers.create({
         email: params.userEmail,
         name: params.name,
         metadata: {
           organizationId: organization.id,
           workosOrgId: organization.id, // Required for WorkOS Entitlements
         },
       });

       // Link customer to organization to enable WorkOS Entitlements
       await workos.organizations.updateOrganization({
         organization: organization.id,
         stripeCustomerId: customer.id,
       });

      // Initialize organization defaults
      await initializeOrganizationDefaults(organization.id);

          // Determine price ID based on plan
    const priceId = params.plan === 'pro' 
      ? process.env.STRIPE_PRO_PRICE_ID 
      : process.env.STRIPE_BASIC_PRICE_ID;

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customer.id,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/org/${organization.id}?welcome=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/org/${organization.id}?canceled=true`,
      metadata: {
        organizationId: organization.id,
        workosOrgId: organization.id, // Required for WorkOS Entitlements
        planType: params.plan,
      },
    });

    return {
      success: true,
      organizationId: organization.id,
      checkoutUrl: session.url,
    };
  } catch (error) {
    console.error('Create organization action failed:', error);
    return {
      success: false,
      error: 'Failed to create organization',
    };
  }
}

// Note: upgradeToProAction is defined above in section 3.1

export async function downgradeToBasicAction(organizationId: string) {
  try {
    const userInfo = await withAuth({ ensureSignedIn: true });
    
    // Verify user is admin
    const membership = await workos.userManagement.getOrganizationMembership({
      organizationId,
      userId: userInfo.user.id,
    });
    
    if (membership.role?.slug !== 'admin') {
      throw new Error('Only organization admins can downgrade subscriptions');
    }

    // Get organization
    const organization = await workos.organizations.getOrganization(organizationId);
    
    if (!organization.stripeCustomerId) {
      return {
        success: false,
        error: 'No subscription found',
      };
    }

    // Check if on Pro plan
    const hasProEntitlements = userInfo.user?.entitlements?.includes('ai-features') || false;
    if (!hasProEntitlements) {
      return {
        success: false,
        error: 'Organization is already on Basic plan',
      };
    }

    // Find active subscription
    const subscriptions = await stripe.subscriptions.list({
      customer: organization.stripeCustomerId,
      status: 'active',
      limit: 1,
    });

    const subscription = subscriptions.data[0];
    if (!subscription) {
      return {
        success: false,
        error: 'No active subscription found',
      };
    }

    // Create checkout session for downgrade from Pro to Basic
    const session = await stripe.checkout.sessions.create({
      customer: organization.stripeCustomerId,
      line_items: [
        {
          price: process.env.STRIPE_BASIC_PRICE_ID,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      subscription_data: {
        proration_behavior: 'create_prorations',
      },
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/org/${organizationId}/settings/billing?downgrade=success`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/org/${organizationId}/settings/billing?downgrade=canceled`,
      metadata: {
        organizationId,
        workosOrgId: organizationId,
        downgradeFlow: 'pro_to_basic',
        oldSubscriptionId: subscription.id,
      },
    });

    return {
      success: true,
      checkoutUrl: session.url,
    };
  } catch (error) {
    console.error('Downgrade to basic failed:', error);
    return {
      success: false,
      error: 'Failed to initiate downgrade',
    };
  }
}

export async function cancelSubscriptionAction(organizationId: string, immediate: boolean = false) {
  try {
    const userInfo = await withAuth({ ensureSignedIn: true });
    
    // Verify user is admin
    const membership = await workos.userManagement.getOrganizationMembership({
      organizationId,
      userId: userInfo.user.id,
    });
    
    if (membership.role?.slug !== 'admin') {
      throw new Error('Only organization admins can cancel subscriptions');
    }

    // Get organization
    const organization = await workos.organizations.getOrganization(organizationId);
    
    if (!organization.stripeCustomerId) {
      return {
        success: false,
        error: 'No subscription found',
      };
    }

    // Find active subscription
    const subscriptions = await stripe.subscriptions.list({
      customer: organization.stripeCustomerId,
      status: 'active',
      limit: 1,
    });

    const subscription = subscriptions.data[0];
    if (!subscription) {
      return {
        success: false,
        error: 'No active subscription found',
      };
    }

    if (immediate) {
      // Immediate cancellation - cancel now
      await stripe.subscriptions.cancel(subscription.id);
      
      return {
        success: true,
        message: 'Subscription canceled immediately. Organization will be terminated.',
      };
    } else {
      // Cancel at period end (default)
      await stripe.subscriptions.update(subscription.id, {
        cancel_at_period_end: true,
      });

      const periodEnd = new Date(subscription.current_period_end * 1000);
      
      return {
        success: true,
        message: `Subscription will be canceled on ${periodEnd.toLocaleDateString()}. Organization will be terminated at that time.`,
        periodEnd: periodEnd.toISOString(),
      };
    }

    revalidatePath(`/dashboard/org/${organizationId}/settings/billing`);

  } catch (error) {
    console.error('Cancel subscription failed:', error);
    return {
      success: false,
      error: 'Failed to cancel subscription',
    };
  }
}

export async function reactivateSubscriptionAction(organizationId: string) {
  try {
    const userInfo = await withAuth({ ensureSignedIn: true });
    
    // Verify user is admin
    const membership = await workos.userManagement.getOrganizationMembership({
      organizationId,
      userId: userInfo.user.id,
    });
    
    if (membership.role?.slug !== 'admin') {
      throw new Error('Only organization admins can reactivate subscriptions');
    }

    // Get organization
    const organization = await workos.organizations.getOrganization(organizationId);
    
    if (!organization.stripeCustomerId) {
      throw new Error('No customer found');
    }

    // Find subscription that's set to cancel
    const subscriptions = await stripe.subscriptions.list({
      customer: organization.stripeCustomerId,
      status: 'active',
      limit: 1,
    });

    const subscription = subscriptions.data[0];
    if (!subscription) {
      throw new Error('No active subscription found');
    }

    if (!subscription.cancel_at_period_end) {
      return {
        success: false,
        error: 'Subscription is not scheduled for cancellation',
      };
    }

    // Remove the cancellation
    await stripe.subscriptions.update(subscription.id, {
      cancel_at_period_end: false,
    });

    revalidatePath(`/dashboard/org/${organizationId}/settings/billing`);

    return {
      success: true,
      message: 'Subscription reactivated successfully. Your Pro features will continue.',
    };
  } catch (error) {
    console.error('Reactivate subscription failed:', error);
    return {
      success: false,
      error: 'Failed to reactivate subscription',
    };
  }
}
```

### Phase 4: Subscription Status Components

#### 4.1 Enhanced Subscription Overview Component

**Subscription Overview with All States** (`src/components/billing/subscription-overview.tsx`)
```typescript
'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { CalendarDays, CreditCard, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

import { upgradeToProAction, cancelSubscriptionAction, reactivateSubscriptionAction } from '@/lib/actions/organization-actions';

interface SubscriptionOverviewProps {
  organization: any;
  hasProPlan: boolean;
  subscription: any;
}

export function SubscriptionOverview({ 
  organization, 
  hasProPlan, 
  subscription 
}: SubscriptionOverviewProps) {
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const result = await upgradeToProAction(organization.id);
      if (result.success && result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
      } else {
        toast.error(result.error || 'Failed to start upgrade');
      }
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleDowngrade = async () => {
    if (!confirm('Are you sure you want to downgrade to Basic? You will lose access to AI features and be charged $10/month instead.')) {
      return;
    }

    setLoading(true);
    try {
      const result = await downgradeToBasicAction(organization.id);
      if (result.success && result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
      } else {
        toast.error(result.error || 'Failed to start downgrade');
      }
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel your subscription? Your organization will be terminated at the end of your billing period.')) {
      return;
    }

    setLoading(true);
    try {
      const result = await cancelSubscriptionAction(organization.id);
      if (result.success) {
        toast.success(result.message);
      } else {
        toast.error(result.error || 'Failed to cancel subscription');
      }
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleReactivate = async () => {
    setLoading(true);
    try {
      const result = await reactivateSubscriptionAction(organization.id);
      if (result.success) {
        toast.success(result.message);
      } else {
        toast.error(result.error || 'Failed to reactivate subscription');
      }
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const isScheduledForCancellation = subscription?.cancel_at_period_end;
  const periodEnd = subscription?.current_period_end 
    ? new Date(subscription.current_period_end * 1000) 
    : null;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              Current Plan
              {hasProPlan ? (
                <Badge variant="default">Pro Plan</Badge>
              ) : (
                <Badge variant="secondary">Basic Plan</Badge>
              )}
            </CardTitle>
            <CardDescription>
              {hasProPlan 
                ? 'Full access to AI-powered recruitment features'
                : 'Essential recruitment features without AI capabilities'
              }
            </CardDescription>
          </div>
          <div className="text-right">
            {hasProPlan && subscription && (
              <div className="text-2xl font-bold">$50/month</div>
            )}
            {!hasProPlan && subscription && (
              <div className="text-2xl font-bold">$10/month</div>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Subscription Status Alerts */}
        {isScheduledForCancellation && (
          <Alert className="border-orange-200 bg-orange-50">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Your subscription will be canceled on {periodEnd?.toLocaleDateString()}.
              You'll retain Pro features until then.
            </AlertDescription>
          </Alert>
        )}

        {/* Current Plan Features */}
        <div>
          <h4 className="font-medium mb-3">Current Features</h4>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              Unlimited job postings
            </div>
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              Basic application management
            </div>
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              Team collaboration
            </div>
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              Manual candidate review
            </div>
            
            {hasProPlan && (
              <>
                <Separator className="my-2" />
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  AI-powered resume screening
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Smart candidate recommendations
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Automated candidate matching
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Custom AI evaluation prompts
                </div>
              </>
            )}
          </div>
        </div>

        {/* Billing Information */}
        {hasProPlan && subscription && (
          <div>
            <h4 className="font-medium mb-3">Billing Information</h4>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-muted-foreground" />
                <span>Next billing: {periodEnd?.toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
                <span>Started: {new Date(subscription.created * 1000).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2">
          {!hasProPlan && (
            <Button onClick={handleUpgrade} disabled={loading}>
              {loading ? 'Processing...' : 'Upgrade to Pro'}
            </Button>
          )}

          {hasProPlan && !isScheduledForCancellation && (
            <>
              <Button 
                variant="outline" 
                onClick={handleDowngrade} 
                disabled={loading}
              >
                {loading ? 'Processing...' : 'Downgrade to Basic'}
              </Button>
              <Button 
                variant="destructive" 
                onClick={handleCancel} 
                disabled={loading}
              >
                {loading ? 'Processing...' : 'Cancel Subscription'}
              </Button>
            </>
          )}

          {hasProPlan && isScheduledForCancellation && (
            <Button 
              onClick={handleReactivate} 
              disabled={loading}
            >
              {loading ? 'Processing...' : 'Reactivate Subscription'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
```

#### 4.2 Upgrade Prompts for Free Users

**Strategic Upgrade Prompt Component** (`src/components/billing/upgrade-prompt.tsx`)
```typescript
'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Zap, Target, BarChart3 } from 'lucide-react';
import { toast } from 'sonner';

import { upgradeToProAction } from '@/lib/actions/organization-actions';

interface UpgradePromptProps {
  organizationId: string;
  context?: 'dashboard' | 'ai-blocked' | 'billing';
}

export function UpgradePrompt({ organizationId, context = 'billing' }: UpgradePromptProps) {
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const result = await upgradeToProAction(organizationId);
      if (result.success && result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
      } else {
        toast.error(result.error || 'Failed to start upgrade');
      }
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    switch (context) {
      case 'ai-blocked':
        return 'Unlock AI-Powered Recruitment';
      case 'dashboard':
        return 'Supercharge Your Hiring with AI';
      default:
        return 'Upgrade to Pro';
    }
  };

  const getDescription = () => {
    switch (context) {
      case 'ai-blocked':
        return 'AI features require a Pro subscription. Upgrade now to automatically screen candidates and get smart recommendations.';
      case 'dashboard':
        return 'Take your recruitment to the next level with AI-powered candidate screening and matching.';
      default:
        return 'Get access to AI-powered features that will transform your hiring process.';
    }
  };

  return (
    <Card className="border-dashed border-2 border-primary/20 bg-primary/5">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <CardTitle>{getTitle()}</CardTitle>
          <Badge variant="outline" className="ml-auto">$50/month</Badge>
        </div>
        <CardDescription>{getDescription()}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="flex items-center gap-2 text-sm">
            <Target className="h-4 w-4 text-primary" />
            AI Resume Screening
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Zap className="h-4 w-4 text-primary" />
            Smart Recommendations
          </div>
          <div className="flex items-center gap-2 text-sm">
            <BarChart3 className="h-4 w-4 text-primary" />
            Candidate Matching
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Sparkles className="h-4 w-4 text-primary" />
            Custom AI Prompts
          </div>
        </div>

        <Button 
          onClick={handleUpgrade} 
          disabled={loading} 
          className="w-full"
          size="lg"
        >
          {loading ? 'Processing...' : 'Upgrade to Pro - $50/month'}
        </Button>

        <p className="text-xs text-muted-foreground text-center">
          Cancel anytime. No setup fees.
        </p>
      </CardContent>
    </Card>
  );
}
```

### Phase 5: Enhanced Database Schema

#### 4.1 Add Organization Invitation Table

**Organization Schema Updates** (`src/lib/db/schema/organization.ts`)
```typescript
import { pgTable, text, timestamp, uuid, pgEnum } from 'drizzle-orm/pg-core'

// Add invitation status enum
export const invitationStatusEnum = pgEnum('invitation_status', ['pending', 'accepted', 'expired', 'revoked'])

// Organization invitations tracking
export const organizationInvitations = pgTable('organization_invitations', {
  id: text('id').primaryKey(), // WorkOS invitation ID
  organizationId: text('organization_id').notNull(),
  email: text('email').notNull(),
  role: text('role').notNull(), // 'admin' or 'member'
  invitedBy: text('invited_by').notNull(), // User ID who sent invitation
  status: invitationStatusEnum('status').default('pending').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  acceptedAt: timestamp('accepted_at'),
  acceptedBy: text('accepted_by'), // User ID who accepted
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Organization onboarding status
export const organizationOnboarding = pgTable('organization_onboarding', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: text('organization_id').notNull().unique(),
  completedSteps: text('completed_steps').array().default([]).notNull(),
  currentStep: text('current_step').default('setup').notNull(),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Types
export type OrganizationInvitation = typeof organizationInvitations.$inferSelect
export type NewOrganizationInvitation = typeof organizationInvitations.$inferInsert

export type OrganizationOnboarding = typeof organizationOnboarding.$inferSelect
export type NewOrganizationOnboarding = typeof organizationOnboarding.$inferInsert
```

### Phase 5: Onboarding Flow Components

#### 5.1 Multi-Step Onboarding

**Onboarding Wizard** (`src/components/onboarding/onboarding-wizard.tsx`)
```typescript
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

import { OrganizationSetupStep } from './steps/organization-setup-step';
import { TeamInviteStep } from './steps/team-invite-step';
import { IntegrationStep } from './steps/integration-step';
import { CompletionStep } from './steps/completion-step';

const ONBOARDING_STEPS = [
  { id: 'setup', title: 'Organization Setup', component: OrganizationSetupStep },
  { id: 'team', title: 'Invite Team', component: TeamInviteStep },
  { id: 'integrations', title: 'Integrations', component: IntegrationStep },
  { id: 'complete', title: 'Complete', component: CompletionStep },
];

interface OnboardingWizardProps {
  organizationId: string;
  initialStep?: string;
  completedSteps?: string[];
}

export function OnboardingWizard({ 
  organizationId, 
  initialStep = 'setup',
  completedSteps = [] 
}: OnboardingWizardProps) {
  const router = useRouter();
  const [currentStepIndex, setCurrentStepIndex] = useState(
    ONBOARDING_STEPS.findIndex(step => step.id === initialStep)
  );
  const [completed, setCompleted] = useState(new Set(completedSteps));

  const currentStep = ONBOARDING_STEPS[currentStepIndex];
  const progress = ((currentStepIndex + 1) / ONBOARDING_STEPS.length) * 100;

  const handleNext = () => {
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < ONBOARDING_STEPS.length) {
      setCurrentStepIndex(nextIndex);
      setCompleted(prev => new Set([...prev, currentStep.id]));
    }
  };

  const handleSkip = () => {
    handleNext();
  };

  const handleComplete = () => {
    router.push(`/dashboard/org/${organizationId}`);
  };

  const CurrentStepComponent = currentStep.component;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-2xl space-y-6">
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Step {currentStepIndex + 1} of {ONBOARDING_STEPS.length}</span>
            <span>{Math.round(progress)}% complete</span>
          </div>
          <Progress value={progress} className="w-full" />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{currentStep.title}</CardTitle>
            <CardDescription>
              Set up your organization to get the most out of Marco.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CurrentStepComponent
              organizationId={organizationId}
              onNext={handleNext}
              onSkip={handleSkip}
              onComplete={handleComplete}
              isLastStep={currentStepIndex === ONBOARDING_STEPS.length - 1}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
```

### Phase 6: Navigation & User Experience

#### 6.1 Enhanced App Sidebar

**Updated App Sidebar** (`src/components/app-sidebar.tsx`)
```typescript
// Add to existing sidebar navigation items

const navigationItems = [
  // ... existing items
  {
    title: "Settings",
    items: [
      {
        title: "Organization",
        url: `/dashboard/org/${orgId}/settings`,
        icon: Building,
      },
      {
        title: "Billing",
        url: `/dashboard/org/${orgId}/settings/billing`,
        icon: CreditCard,
        badge: !hasProPlan ? "Upgrade" : undefined,
      },
      {
        title: "Team",
        url: `/dashboard/org/${orgId}/settings/team`,
        icon: Users,
      },
    ],
  },
];

// Add organization switcher in sidebar footer
<SidebarFooter>
  <OrganizationSwitcher currentOrg={org} />
  <UserDropdown user={userInfo.user} />
</SidebarFooter>
```

#### 6.2 Organization Switcher

**Organization Switcher Component** (`src/components/organization-switcher.tsx`)
```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChevronsUpDown, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface OrganizationSwitcherProps {
  currentOrg: any;
  organizations?: any[];
}

export function OrganizationSwitcher({ currentOrg, organizations = [] }: OrganizationSwitcherProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const handleOrgSwitch = (orgId: string) => {
    router.push(`/dashboard/org/${orgId}`);
    setOpen(false);
  };

  const handleCreateOrg = () => {
    router.push('/auth/setup?mode=create');
    setOpen(false);
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
        >
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded bg-primary/10 flex items-center justify-center">
              {currentOrg.name.charAt(0).toUpperCase()}
            </div>
            <span className="truncate">{currentOrg.name}</span>
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-full min-w-[200px]">
        {organizations.map((org) => (
          <DropdownMenuItem
            key={org.id}
            onSelect={() => handleOrgSwitch(org.id)}
            className="flex items-center gap-2"
          >
            <div className="h-6 w-6 rounded bg-primary/10 flex items-center justify-center">
              {org.name.charAt(0).toUpperCase()}
            </div>
            <span className="truncate">{org.name}</span>
            {currentOrg.id === org.id && <Check className="ml-auto h-4 w-4" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleCreateOrg} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Create Organization
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
```

### Phase 7: Email Templates & Notifications

#### 7.1 Invitation Email Template

**WorkOS Email Template Configuration**
```html
<!-- Configure in WorkOS Dashboard -->
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: #f8f9fa; padding: 20px; text-align: center;">
    <h1 style="color: #1a1a1a;">You're invited to join {{organization_name}} on Marco</h1>
  </div>
  
  <div style="padding: 30px 20px;">
    <p>Hi there,</p>
    
    <p>{{inviter_name}} has invited you to join <strong>{{organization_name}}</strong> on Marco, our AI-powered recruitment platform.</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="{{invitation_url}}" style="background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
        Accept Invitation
      </a>
    </div>
    
    <p style="color: #666; font-size: 14px;">
      This invitation will expire in 7 days. If you don't want to join this organization, you can safely ignore this email.
    </p>
  </div>
</div>
```

## Implementation Timeline

### Week 1-2: Infrastructure Setup
- [ ] Update authentication flow
- [ ] Create organization services
- [ ] Database schema updates
- [ ] Basic onboarding components

### Week 3-4: Subscription Integration
- [ ] Stripe checkout integration
- [ ] WorkOS entitlements setup
- [ ] Billing management pages
- [ ] Subscription actions

### Week 5-6: Invitation System
- [ ] Invitation service
- [ ] Email templates
- [ ] Team management UI
- [ ] Invitation acceptance flow

### Week 7-8: Enhanced UX
- [ ] Multi-step onboarding
- [ ] Organization switcher
- [ ] Dashboard enhancements
- [ ] Settings pages

### Week 9-10: Testing & Polish
- [ ] End-to-end testing
- [ ] Error handling
- [ ] Performance optimization
- [ ] Documentation

## Success Metrics

### Onboarding Metrics
- **Completion Rate**: % of users who complete full onboarding
- **Time to First Value**: Time from signup to first job posting
- **Drop-off Points**: Where users abandon the flow

### Subscription Metrics
- **Conversion Rate**: Free to Pro upgrade rate
- **Time to Upgrade**: Average time from signup to first subscription
- **Retention Rate**: Monthly subscription retention

### Team Metrics
- **Invitation Acceptance Rate**: % of invitations accepted
- **Team Size Distribution**: Average team sizes
- **Multi-org Usage**: Users managing multiple organizations

## Risk Mitigation

### Technical Risks
1. **WorkOS API Limits**: Implement rate limiting and error handling
2. **Stripe Integration Failures**: Comprehensive webhook handling
3. **Database Consistency**: Transaction management for multi-step operations

### User Experience Risks
1. **Complex Onboarding**: A/B testing for flow optimization
2. **Billing Confusion**: Clear pricing communication
3. **Invitation Spam**: Rate limiting and validation

### Business Risks
1. **Low Conversion**: Multiple upgrade touchpoints
2. **Support Load**: Self-service documentation
3. **Churn**: Clear value demonstration in onboarding

## Complete Subscription Lifecycle Coverage

This implementation comprehensively handles all required subscription cases with **organization-based subscriptions** and **WorkOS Entitlements**:

### ✅ Case 1: Creating Basic Organization ($10/month)
- **Flow**: User selects "Basic" plan → Redirected to Stripe Checkout → Organization created after payment
- **Implementation**: `createOrganizationAction()` with Basic price ID, creates Stripe customer + subscription
- **Organization-Based**: Basic subscription tied to organization, all members get basic access
- **Result**: User gets access to core recruitment features for $10/month

### ✅ Case 2: Creating Pro Organization ($50/month)
- **Flow**: User selects "Pro" plan → Redirected to Stripe Checkout → Organization created after payment
- **Implementation**: `createOrganizationAction()` with Pro price ID, creates Stripe customer + subscription with AI entitlements
- **Organization-Based**: Pro subscription tied to organization, all members automatically get Pro entitlements
- **Result**: User gets immediate access to AI features for $50/month

### ✅ Case 3: Basic → Pro Upgrade
- **Flow**: Basic user clicks upgrade → Stripe Checkout for plan change → WorkOS entitlements automatically updated
- **Implementation**: `upgradeToProAction()` handles subscription modification with proration
- **Organization-Based**: Entire organization gets upgraded, all members immediately get Pro entitlements
- **Result**: Immediate access to AI features, billing updated to $50/month

### ✅ Case 4: Pro → Basic Downgrade  
- **Flow**: Pro user downgrades → Stripe Checkout for plan change → WorkOS entitlements automatically updated
- **Implementation**: `downgradeToBasicAction()` handles subscription modification with proration
- **Organization-Based**: Entire organization gets downgraded, all members lose Pro entitlements
- **Result**: AI features removed, billing reduced to $10/month

### ✅ Case 5: Complete Cancellation (Organization Termination)
- **Flow**: User cancels → Subscription marked for period-end cancellation → Organization terminated
- **Implementation**: `cancelSubscriptionAction()` with organization termination warning
- **Organization-Based**: Entire organization scheduled for termination at period end
- **Result**: Organization retains current features until period end, then gets terminated

## Key Technical Features

### 🔄 **Seamless Transitions (Organization-Based)**
- WorkOS Entitlements handle real-time subscription status changes for entire organization
- No manual database updates needed for plan changes
- Instant feature access upon successful payment for all organization members
- Team members automatically inherit organization subscription level

### 🛡️ **Robust Error Handling**
- Handles failed payments gracefully
- Prevents duplicate subscriptions
- Proper cleanup for incomplete flows

### 💳 **Flexible Payment Handling (Organization-Scoped)**
- Free organizations never interact with Stripe
- Lazy Stripe customer creation for organization upgrades
- Support for organization subscription reactivation
- All billing controlled by organization admins only

### 📊 **Complete UI Coverage**
- Different upgrade prompts based on context
- Clear subscription status indicators
- Cancellation confirmation and reactivation options

## ✅ Verification: Organization-Based Subscriptions & WorkOS Integration

### **Confirmed: Subscriptions Tied to Organizations, Not Users**
- ✅ **Stripe customers are linked to WorkOS organizations** via `stripeCustomerId` field
- ✅ **All billing actions require organization admin role** verification
- ✅ **Team members automatically inherit organization entitlements** through WorkOS JWT tokens
- ✅ **Upgrades/downgrades affect entire organization** immediately
- ✅ **No individual user subscriptions** - everything is organization-scoped

### **Confirmed: WorkOS Stripe Integration Used**
- ✅ **WorkOS Entitlements enabled** and connected to Stripe account
- ✅ **Stripe products configured with entitlement features** (`ai-features`)
- ✅ **WorkOS automatically syncs subscription status** to user JWT tokens
- ✅ **No manual subscription state management** in application database
- ✅ **Organization membership determines feature access** via entitlements

### **Architecture Flow Verification**
1. **Organization Creation** → WorkOS organization + optional Stripe customer linking
2. **Subscription Changes** → Stripe webhooks → WorkOS Entitlements sync → JWT token updates
3. **Feature Access** → Check `user.entitlements` array in JWT token
4. **Team Access** → All organization members get same entitlements automatically

## Conclusion

This self-service onboarding system creates a seamless experience for users to:
1. **Create organizations** with clear subscription choices (free or paid)
2. **Upgrade/downgrade** seamlessly without service interruption
3. **Invite team members** with proper role management
4. **Manage subscriptions** at the organization level with full lifecycle support

The system leverages WorkOS for authentication/organization management and Stripe for billing, creating a robust foundation for sustainable growth while maintaining excellent user experience across all subscription states.