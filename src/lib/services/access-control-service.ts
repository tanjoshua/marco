import { workos } from "@/lib/workos";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { stripe } from "@/lib/stripe";

/**
 * Check if user has an active Stripe subscription
 */
export async function hasActiveSubscription(organizationId: string): Promise<boolean> {
    try {
        const organization = await workos.organizations.getOrganization(organizationId);
        
        if (!organization?.stripeCustomerId) {
            return false;
        }

        // Check for active subscriptions
        const subscriptions = await stripe.subscriptions.list({
            customer: organization.stripeCustomerId,
            status: 'active',
            limit: 1,
        });

        return subscriptions.data.length > 0;
    } catch (error) {
        console.error('Error checking subscription status:', error);
        return false;
    }
}

/**
 * Get user's plan from Stripe subscription
 * Returns 'basic', 'pro', or null if no plan
 */
export async function getUserPlan(organizationId: string): Promise<'basic' | 'pro' | null> {
    try {
        const organization = await workos.organizations.getOrganization(organizationId);
        
        if (!organization?.stripeCustomerId) {
            return null;
        }

        // Get active subscriptions from Stripe
        const subscriptions = await stripe.subscriptions.list({
            customer: organization.stripeCustomerId,
            status: 'active',
            limit: 1,
        });

        if (subscriptions.data.length === 0) {
            return null;
        }

        // Get the price ID from the subscription
        const subscription = subscriptions.data[0];
        const priceId = subscription.items.data[0]?.price.id;

        if (!priceId) {
            return null;
        }

        // Import price IDs to compare
        const { STRIPE_PRICE_IDS } = await import('@/lib/stripe');
        
        if (priceId === STRIPE_PRICE_IDS.basic) return 'basic';
        if (priceId === STRIPE_PRICE_IDS.pro) return 'pro';
        
        return null;
    } catch (error) {
        console.error('Error getting user plan from Stripe:', error);
        return null;
    }
}