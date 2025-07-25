# Marco Freemium Model Implementation Plan

## Executive Summary

Based on analysis of the Marco codebase, this document outlines a comprehensive plan to implement a freemium model for the AI-powered recruitment platform. The core strategy is to offer all base recruitment features for free while monetizing the AI capabilities at $50/month, leveraging existing WorkOS authentication and adding Stripe for billing.

## Current System Analysis

### Existing Architecture
- **Framework**: Next.js 15 with TypeScript
- **Database**: PostgreSQL with Drizzle ORM on Neon
- **Authentication**: WorkOS AuthKit (already implemented)
- **AI Provider**: OpenAI using AI SDK
- **File Storage**: Vercel Blob

### Current AI Features Identified
1. **AI Resume Screening** (`src/lib/services/ai-service.ts`)
   - `parseResume()` - Converts PDF resumes to structured markdown
   - `evaluateApplication()` - Analyzes candidates against job requirements
   
2. **AI Recommendation System** (`src/lib/db/schema/applications.ts`)
   - `applicationRecommendations` table stores AI evaluations
   - Processing statuses: `processing`, `completed`, `failed`
   - Recommendation types: `move_to_next_stage`, `maybe`, `no`
   - User acceptance tracking: `pending`, `accepted`, `rejected`

3. **AI Configuration** (`src/lib/db/schema/jobs.ts`)
   - `aiRecommendationAutorun` - Enables automatic AI processing
   - `aiRecommendationSystemPrompt` - Custom AI prompts per job stage

4. **AI Processing Flow** (`src/lib/actions/application-actions.ts`)
   - Triggered automatically when applications are submitted
   - Background processing with error handling
   - Real-time status updates

## Freemium Model Structure

### Free Plan Features
- ✅ Job posting creation and management
- ✅ Application collection and storage
- ✅ File upload (resumes, documents)
- ✅ Manual candidate review and stage management
- ✅ Team collaboration features
- ✅ Basic hiring pipeline management
- ✅ Candidate data export
- ✅ Basic analytics and reporting

### Pro Plan Features ($50/month)
- 🔒 **AI Resume Screening** - Automatic parsing and analysis
- 🔒 **AI Candidate Recommendations** - Smart ranking and scoring
- 🔒 **AI Candidate Matching** - Skills and experience analysis
- 🔒 **Custom AI Prompts** - Tailored evaluation criteria
- 🔒 **Automated AI Processing** - Background candidate evaluation
- 🔒 **AI-Powered Analytics** - Advanced insights and trends

## Implementation Plan

### Phase 1: Database Schema Updates

#### 1.1 Add Subscription Management
Create new tables in the organization schema:

```sql
-- Organization subscriptions table
CREATE TABLE organization_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL, -- WorkOS organization ID
  plan_type TEXT NOT NULL DEFAULT 'free', -- 'free' or 'pro'
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  subscription_status TEXT DEFAULT 'active', -- 'active', 'canceled', 'past_due'
  current_period_start TIMESTAMP,
  current_period_end TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Usage tracking for free plan limits
CREATE TABLE organization_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL,
  period_start TIMESTAMP NOT NULL,
  period_end TIMESTAMP NOT NULL,
  ai_recommendations_used INTEGER DEFAULT 0,
  ai_recommendations_limit INTEGER DEFAULT 0, -- 0 for free plan
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

#### 1.2 Add Plan Type Enum
```sql
CREATE TYPE subscription_plan AS ENUM ('free', 'pro');
```

### Phase 2: Subscription Service Implementation

#### 2.1 Create Subscription Service (`src/lib/services/subscription-service.ts`)
```typescript
export interface OrganizationSubscription {
  id: string;
  organizationId: string;
  planType: 'free' | 'pro';
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  subscriptionStatus: 'active' | 'canceled' | 'past_due';
  currentPeriodStart?: Date;
  currentPeriodEnd?: Date;
}

export async function getOrganizationSubscription(organizationId: string);
export async function createStripeCustomer(organizationId: string, email: string);
export async function createSubscription(organizationId: string, priceId: string);
export async function cancelSubscription(organizationId: string);
export async function updateSubscriptionStatus(stripeSubscriptionId: string, status: string);
```

#### 2.2 AI Access Control Service (`src/lib/services/ai-access-service.ts`)
```typescript
export async function hasAIAccess(organizationId: string): Promise<boolean>;
export async function canUseAIRecommendations(organizationId: string): Promise<boolean>;
export async function incrementAIUsage(organizationId: string): Promise<void>;
export async function getAIUsageStats(organizationId: string): Promise<UsageStats>;
```

### Phase 3: AI Feature Access Control

#### 3.1 Modify AI Service (`src/lib/services/ai-service.ts`)
Add access control checks before AI operations:

```typescript
export async function parseResume(resumeUrl: string, organizationId: string) {
  // Check AI access
  const hasAccess = await hasAIAccess(organizationId);
  if (!hasAccess) {
    throw new Error('AI features require Pro plan subscription');
  }
  
  // Existing implementation...
}

export async function evaluateApplication(params: EvaluationParams & { organizationId: string }) {
  // Check AI access
  const hasAccess = await hasAIAccess(organizationId);
  if (!hasAccess) {
    throw new Error('AI features require Pro plan subscription');
  }
  
  // Existing implementation...
}
```

#### 3.2 Update Application Actions (`src/lib/actions/application-actions.ts`)
Modify the AI recommendation trigger logic:

```typescript
// In submitApplication function
if (firstStage?.aiRecommendationAutorun && firstStageId) {
  // Check if organization has AI access
  const hasAccess = await hasAIAccess(job.organizationId);
  
  if (hasAccess) {
    // Existing AI processing code...
  } else {
    // Skip AI processing for free plan
    console.log(`Skipping AI processing for free plan organization: ${job.organizationId}`);
  }
}
```

### Phase 4: UI/UX Updates

#### 4.1 AI Feature Gating in Components
Update `src/components/ai-recommendation-display.tsx`:

```typescript
export default function AIRecommendationDisplay({ 
  application, 
  organizationId,
  // ... other props 
}) {
  const [hasAIAccess, setHasAIAccess] = useState(false);
  
  useEffect(() => {
    checkAIAccess(organizationId).then(setHasAIAccess);
  }, [organizationId]);
  
  if (!hasAIAccess) {
    return <AIUpgradePrompt />;
  }
  
  // Existing component logic...
}
```

#### 4.2 Job Stage Configurator Updates
Update `src/components/job-stage-configurator.tsx`:

```typescript
// Disable AI options for free plan users
<div className="space-y-2">
  <Label htmlFor={`ai-autorun-${index}`} className="text-sm">
    AI Recommendation Autorun {!hasAIAccess && <Badge variant="outline">Pro</Badge>}
  </Label>
  <Switch
    id={`ai-autorun-${index}`}
    checked={stage.aiRecommendationAutorun}
    disabled={!hasAIAccess}
    onCheckedChange={(checked) => updateStage(index, 'aiRecommendationAutorun', checked)}
  />
</div>
```

#### 4.3 Create Upgrade Components
New components needed:
- `src/components/upgrade-prompt.tsx` - Pro plan CTA
- `src/components/subscription-settings.tsx` - Manage subscription
- `src/components/usage-dashboard.tsx` - Show AI usage stats

### Phase 5: Stripe Integration

#### 5.1 Stripe Configuration
Add environment variables:
```env
STRIPE_SECRET_KEY=sk_...
STRIPE_PUBLISHABLE_KEY=pk_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRO_PRICE_ID=price_...
```

#### 5.2 Stripe Webhook Handler (`src/app/api/stripe/webhook/route.ts`)
```typescript
import { stripe } from '@/lib/stripe';
import { updateSubscriptionStatus } from '@/lib/services/subscription-service';

export async function POST(req: Request) {
  const sig = req.headers.get('stripe-signature');
  const body = await req.text();
  
  const event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  
  switch (event.type) {
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      await handleSubscriptionUpdate(event.data.object);
      break;
  }
  
  return new Response('OK');
}
```

#### 5.3 Checkout API Route (`src/app/api/stripe/checkout/route.ts`)
```typescript
export async function POST(req: Request) {
  const { organizationId } = await req.json();
  
  const session = await stripe.checkout.sessions.create({
    customer: await getOrCreateStripeCustomer(organizationId),
    line_items: [{
      price: process.env.STRIPE_PRO_PRICE_ID,
      quantity: 1,
    }],
    mode: 'subscription',
    success_url: `${req.headers.get('origin')}/dashboard/org/${organizationId}?success=true`,
    cancel_url: `${req.headers.get('origin')}/dashboard/org/${organizationId}?canceled=true`,
  });
  
  return Response.json({ url: session.url });
}
```

### Phase 6: WorkOS Integration Enhancement

#### 6.1 Organization Setup Hook
Create `src/lib/hooks/useOrganizationSetup.ts`:

```typescript
export function useOrganizationSetup() {
  useEffect(() => {
    // When user joins organization, ensure subscription record exists
    const setupOrganization = async () => {
      const user = await getUser();
      if (user?.organizationId) {
        await ensureOrganizationSubscription(user.organizationId);
      }
    };
    
    setupOrganization();
  }, []);
}
```

#### 6.2 Update Middleware (`src/middleware.ts`)
Add subscription checks:

```typescript
export default authkitMiddleware({
  middlewareAuth: {
    enabled: true,
    unauthenticatedPaths: ['/', '/jobs/:path*', '/login', '/callback'],
  },
  // Add custom middleware for subscription checks
  afterAuth: async (req, user) => {
    if (user?.organizationId) {
      await ensureOrganizationSubscription(user.organizationId);
    }
  },
});
```

### Phase 7: Dashboard and Settings

#### 7.1 Subscription Settings Page
Create `src/app/dashboard/org/[orgId]/settings/billing/page.tsx`:

```typescript
export default function BillingPage({ params }: { params: { orgId: string } }) {
  const [subscription, setSubscription] = useState<OrganizationSubscription | null>(null);
  
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Billing & Subscription</h1>
        <p className="text-muted-foreground">Manage your subscription and billing</p>
      </div>
      
      <SubscriptionOverview subscription={subscription} />
      <UsageDashboard organizationId={params.orgId} />
      {subscription?.planType === 'free' && <UpgradeSection />}
    </div>
  );
}
```

#### 7.2 Update Navigation
Add billing/subscription links to `src/components/app-sidebar.tsx`:

```typescript
// Add to navigation items
{
  title: "Billing",
  url: `/dashboard/org/${orgId}/settings/billing`,
  icon: CreditCard,
  badge: subscription?.planType === 'free' ? 'Upgrade' : undefined,
}
```

### Phase 8: Migration Strategy

#### 8.1 Existing Users Migration
For current users in the system:

```sql
-- Create default free subscriptions for existing organizations
INSERT INTO organization_subscriptions (organization_id, plan_type, subscription_status)
SELECT DISTINCT organization_id, 'free', 'active'
FROM jobs
WHERE organization_id NOT IN (SELECT organization_id FROM organization_subscriptions);
```

#### 8.2 Grandfathering Strategy
Option to grandfather existing users with Pro features for a limited time:

```typescript
// In subscription service
export async function isGrandfatheredUser(organizationId: string): Promise<boolean> {
  // Check if organization was created before freemium launch
  const cutoffDate = new Date('2024-XX-XX'); // Launch date
  // Implementation logic...
}
```

## Testing Strategy

### Unit Tests
- Subscription service functions
- AI access control logic
- Stripe webhook handlers

### Integration Tests
- End-to-end AI feature gating
- Stripe subscription flow
- WorkOS + subscription integration

### Manual Testing Scenarios
1. Free user attempts to use AI features
2. Pro user subscription expires
3. Upgrade flow from free to pro
4. Downgrade flow from pro to free
5. Failed payment handling

## Security Considerations

### 1. Access Control
- Server-side subscription checks for all AI operations
- No client-side only restrictions
- Proper authorization in API routes

### 2. Stripe Security
- Webhook signature verification
- Secure key management
- PCI compliance considerations

### 3. Data Protection
- Ensure subscription data is properly encrypted
- Audit trail for billing operations
- GDPR compliance for billing data

## Launch Strategy

### Phase 1: Internal Testing (Week 1-2)
- Deploy to staging environment
- Internal team testing
- Bug fixes and refinements

### Phase 2: Beta Testing (Week 3-4)
- Select beta users
- Gather feedback
- Performance optimization

### Phase 3: Gradual Rollout (Week 5-6)
- 25% of users initially
- Monitor metrics and errors
- Full rollout if stable

### Phase 4: Marketing Launch (Week 7)
- Update website pricing page
- Email campaign to existing users
- Social media announcement

## Success Metrics

### Revenue Metrics
- Monthly Recurring Revenue (MRR)
- Conversion rate from free to pro
- Customer Lifetime Value (CLV)
- Churn rate

### Usage Metrics
- AI feature usage frequency
- Free plan limitations hit rate
- User engagement with upgrade prompts
- Time to upgrade from signup

### Technical Metrics
- AI processing performance
- Stripe integration reliability
- Error rates in billing flows
- Page load times for subscription pages

## Risk Mitigation

### Technical Risks
- **Risk**: Stripe integration failures
  **Mitigation**: Comprehensive error handling and fallback mechanisms

- **Risk**: AI cost overruns
  **Mitigation**: Usage monitoring and alerts

### Business Risks
- **Risk**: Low conversion rates
  **Mitigation**: A/B testing on pricing and feature gating

- **Risk**: User churn from feature gating
  **Mitigation**: Gradual rollout and feedback collection

## Timeline

- **Week 1-2**: Database schema and subscription service
- **Week 3-4**: AI access control implementation
- **Week 5-6**: Stripe integration and webhooks
- **Week 7-8**: UI/UX updates and testing
- **Week 9-10**: Beta testing and refinements
- **Week 11-12**: Production deployment and launch

## Required Resources

### Development
- 1 Senior Full-stack Developer (lead)
- 1 Frontend Developer (UI/UX)
- 1 Backend Developer (integrations)

### Tools & Services
- Stripe Standard plan ($25/month)
- Additional OpenAI API costs for pro users
- Monitoring tools (Sentry, etc.)

### Estimated Development Cost
- Development time: ~12 weeks
- Total development hours: ~480 hours
- Estimated cost: $48,000 - $72,000 (depending on hourly rates)

## Conclusion

This freemium model leverages the existing robust architecture of Marco while adding sustainable monetization. The plan maintains the core value proposition of the platform while creating a clear upgrade path for users who want AI-powered recruitment features. The implementation is designed to be minimal disruption to existing users while providing a foundation for future growth.