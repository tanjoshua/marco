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

