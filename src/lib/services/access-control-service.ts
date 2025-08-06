import { workos } from "@/lib/workos";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { getUserPlan, getStripeSubscriptionStatus } from "@/lib/stripe";

export interface UserAccess {
    plan: 'basic' | 'pro' | null;
    hasAccess: boolean;
    isTrialActive: boolean;
    trialEndsAt?: Date;
    source: 'trial' | 'subscription' | 'none';
    hasAIAccess: boolean;
}

/**
 * Centralized access control service that handles both trial and subscription states
 * During trials: Uses Stripe subscription data for access control
 * After trials: Uses WorkOS entitlements for access control
 */
export async function getUserAccess(organizationId: string): Promise<UserAccess> {
    try {
        // Get organization and user info
        const [organization, userInfo] = await Promise.all([
            workos.organizations.getOrganization(organizationId),
            withAuth({ ensureSignedIn: true })
        ]);

        if (!organization) {
            return {
                plan: null,
                hasAccess: false,
                isTrialActive: false,
                source: 'none',
                hasAIAccess: false
            };
        }

        // Get Stripe subscription status if customer exists
        let stripeStatus = null;
        if (organization.stripeCustomerId) {
            stripeStatus = await getStripeSubscriptionStatus(organization.stripeCustomerId);
        }

        // Get WorkOS entitlements
        const entitlements = userInfo.entitlements || [];
        const workOSPlan = getUserPlan(entitlements);

        // Priority 1: Active trial - use Stripe subscription plan
        if (stripeStatus?.isTrialActive && stripeStatus?.plan) {
            return {
                plan: stripeStatus.plan,
                hasAccess: true,
                isTrialActive: true,
                trialEndsAt: stripeStatus.trialEndsAt || undefined,
                source: 'trial',
                hasAIAccess: stripeStatus.plan === 'pro'
            };
        }

        // Priority 2: Active subscription - use WorkOS entitlements
        if (workOSPlan !== 'unpaid') {
            return {
                plan: workOSPlan,
                hasAccess: true,
                isTrialActive: false,
                source: 'subscription',
                hasAIAccess: workOSPlan === 'pro' || entitlements.includes('ai-features')
            };
        }

        // Priority 3: No access
        return {
            plan: null,
            hasAccess: false,
            isTrialActive: false,
            source: 'none',
            hasAIAccess: false
        };

    } catch (error) {
        console.error('Error getting user access:', error);
        return {
            plan: null,
            hasAccess: false,
            isTrialActive: false,
            source: 'none',
            hasAIAccess: false
        };
    }
}

/**
 * Check if user has access to AI features
 * Convenience function for feature gating
 */
export async function hasAIAccess(organizationId: string): Promise<boolean> {
    const access = await getUserAccess(organizationId);
    return access.hasAIAccess;
}

/**
 * Check if user has any paid access (trial or subscription)
 * Convenience function for feature gating
 */
export async function hasPaidAccess(organizationId: string): Promise<boolean> {
    const access = await getUserAccess(organizationId);
    return access.hasAccess;
}