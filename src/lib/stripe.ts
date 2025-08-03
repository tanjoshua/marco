import Stripe from 'stripe';

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY is not set');
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2025-07-30.basil',
  typescript: true,
});

// Price IDs for our plans
export const STRIPE_PRICE_IDS = {
  basic: process.env.STRIPE_BASIC_PRICE_ID!,
  pro: process.env.STRIPE_PRO_PRICE_ID!,
} as const;

if (!STRIPE_PRICE_IDS.basic || !STRIPE_PRICE_IDS.pro) {
  throw new Error('Stripe price IDs are not configured. Please set STRIPE_BASIC_PRICE_ID and STRIPE_PRO_PRICE_ID');
}

// Simple plan detection from entitlements
export function getUserPlan(entitlements: string[]): 'unpaid' | 'basic' | 'pro' {
  if (entitlements.includes('pro')) return 'pro';
  if (entitlements.includes('basic')) return 'basic';
  return 'unpaid';
}

// Helper function to determine plan from subscription
export function getPlanFromSubscription(subscription: Stripe.Subscription): 'basic' | 'pro' | 'unknown' {
  const priceId = subscription.items.data[0]?.price.id;
  
  if (priceId === STRIPE_PRICE_IDS.basic) return 'basic';
  if (priceId === STRIPE_PRICE_IDS.pro) return 'pro';
  return 'unknown';
}

// Get subscription status from Stripe
export async function getStripeSubscriptionStatus(stripeCustomerId: string) {
  try {
    // Get all subscriptions for this customer
    const subscriptions = await stripe.subscriptions.list({
      customer: stripeCustomerId,
      status: 'all',
      limit: 10,
    });

    // Find the most recent active or trialing subscription
    const activeSubscription = subscriptions.data.find(
      sub => sub.status === 'active' || sub.status === 'trialing'
    );

    if (!activeSubscription) {
      return {
        hasActiveSubscription: false,
        isTrialActive: false,
        trialEndsAt: null,
        status: 'none' as const,
        plan: null,
      };
    }

    const isTrialActive = activeSubscription.status === 'trialing';
    const trialEndsAt = activeSubscription.trial_end 
      ? new Date(activeSubscription.trial_end * 1000) 
      : null;

    const plan = getPlanFromSubscription(activeSubscription);

    return {
      hasActiveSubscription: true,
      isTrialActive,
      trialEndsAt,
      status: activeSubscription.status,
      subscription: activeSubscription,
      plan: plan === 'unknown' ? null : plan,
    };
  } catch (error) {
    console.error('Error fetching Stripe subscription:', error);
    return {
      hasActiveSubscription: false,
      isTrialActive: false,
      trialEndsAt: null,
      status: 'error' as const,
      plan: null,
    };
  }
}