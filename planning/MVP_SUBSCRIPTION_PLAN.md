# MVP Subscription Plan - Start Accepting Customers

## Simple Two-Tier Model
- **Basic Plan: $10/month** - Core recruitment features (no AI)
- **Pro Plan: $50/month** - Basic features + AI capabilities
- **No free plan** - All organizations require payment

## Required MVP Features

### 1. Organization Creation with Payment
- User selects Basic ($10) or Pro ($50) plan
- Redirect to Stripe Checkout for payment
- Organization created after successful payment
- User automatically becomes admin

### 2. AI Feature Gating
- Basic plan: No AI features
- Pro plan: Access to AI resume parsing and candidate recommendations
- Use WorkOS entitlements (`ai-features`) for access control

### 3. Team Members
- Organization admins can invite team members
- Team members inherit organization's subscription level
- No individual billing - organization-level only

### 4. Plan Changes
- Pro users can downgrade to Basic ($50 → $10)
- Basic users can upgrade to Pro ($10 → $50)
- Handle via Stripe subscription modifications

## Implementation Steps

### Step 1: Environment Setup
```bash
# Add to .env.local
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_BASIC_PRICE_ID=price_...  # $10/month
STRIPE_PRO_PRICE_ID=price_...    # $50/month
WORKOS_API_KEY=sk_...
WORKOS_CLIENT_ID=client_...
```

### Step 2: Stripe Products Setup
1. Create "Basic Plan" product in Stripe → $10/month
2. Create "Pro Plan" product in Stripe → $50/month  
3. In WorkOS Dashboard: Connect Stripe, map Pro plan to `ai-features` entitlement

### Step 3: Core Files to Create/Modify

#### `src/lib/services/ai-access-service.ts` (NEW)
```typescript
import { getUser } from '@workos-inc/authkit-nextjs';

export async function hasAIAccess(): Promise<boolean> {
  const { user } = await getUser();
  return user?.entitlements?.includes('ai-features') || false;
}
```

#### `src/components/create-organization-form.tsx` (MODIFY)
```typescript
// Plan selection: 'basic' | 'pro'
// Always redirect to Stripe Checkout for both plans
// No free option
```

#### `src/lib/actions/organization-actions.ts` (NEW)
```typescript
export async function createOrganizationAction(params: {
  name: string;
  plan: 'basic' | 'pro';
  userId: string;
  userEmail: string;
}) {
  // 1. Create WorkOS organization
  // 2. Add user as admin
  // 3. Create Stripe customer
  // 4. Create Stripe Checkout session
  // 5. Return checkout URL
}

export async function upgradeToProAction(organizationId: string) {
  // Create Stripe Checkout for plan upgrade
}

export async function downgradeToBasicAction(organizationId: string) {
  // Create Stripe Checkout for plan downgrade  
}
```

#### `src/lib/services/ai-service.ts` (MODIFY)
```typescript
export async function parseResume(resumeUrl: string) {
  const hasAccess = await hasAIAccess();
  if (!hasAccess) {
    throw new Error('AI features require Pro plan');
  }
  // Existing AI logic...
}
```

#### `src/components/billing/subscription-status.tsx` (NEW)
```typescript
// Simple component showing:
// - Current plan (Basic $10 or Pro $50)
// - Upgrade/Downgrade buttons
// - Cancel subscription option
```

### Step 4: Key Integration Points

#### Organization Creation Flow
1. User signs up → Auth setup page
2. User creates organization with plan selection
3. Redirect to Stripe Checkout
4. Stripe webhook confirms payment
5. User lands in dashboard

#### AI Feature Checks
```typescript
// In any AI component:
const hasAccess = await hasAIAccess();
if (!hasAccess) {
  return <UpgradePrompt />;
}
```

#### Plan Changes
- Upgrade: `window.location.href = upgradeResult.checkoutUrl`
- Downgrade: `window.location.href = downgradeResult.checkoutUrl`
- Stripe handles proration automatically

## What's NOT in MVP

### Excluded Features (Add Later)
- Multiple organizations per user
- Detailed billing history
- Usage analytics
- Team permission roles beyond admin/member
- Organization deletion
- Invoice management
- Free trials
- Annual billing discounts
- Enterprise features

### Minimal UI Components
- Simple plan selection (2 radio buttons)
- Basic subscription status card
- Upgrade/downgrade buttons
- No complex billing dashboards

## Success Criteria
- ✅ Users can create paid organizations
- ✅ Basic users cannot access AI features
- ✅ Pro users can access AI features  
- ✅ Users can upgrade/downgrade plans
- ✅ Team members inherit organization plan
- ✅ Stripe payments work end-to-end

## Timeline: 1-2 weeks
This MVP focuses on the core subscription flow with minimal UI to start generating revenue quickly. Advanced features can be added iteratively based on customer feedback.