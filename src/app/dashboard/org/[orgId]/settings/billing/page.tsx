import { workos } from "@/lib/workos";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { getStripeSubscriptionStatus } from "@/lib/stripe";
import { getUserAccess } from "@/lib/services/access-control-service";
import OrganizationTabs from "../tabs";
import BillingContent from "./content";

export default async function BillingSettingsPage({ params }: { params: Promise<{ orgId: string }> }) {
    const { orgId } = await params;

    // Get organization and user info
    const [organization, , userAccess] = await Promise.all([
        workos.organizations.getOrganization(orgId),
        withAuth({ ensureSignedIn: true }),
        getUserAccess(orgId)
    ]);

    if (!organization) {
        return <div>Organization not found</div>;
    }

    // Get subscription status from Stripe if available (for additional info)
    let stripeStatus = null;
    if (organization.stripeCustomerId) {
        stripeStatus = await getStripeSubscriptionStatus(organization.stripeCustomerId);
    }

    // Use access control service results
    const hasActiveSubscription = userAccess.hasAccess && !userAccess.isTrialActive;
    const isTrialActive = userAccess.isTrialActive;
    const currentPlan = userAccess.plan || 'basic';

    return (
        <OrganizationTabs organization={organization} activeTab="billing">
            <BillingContent
                organizationId={orgId}
                organization={organization}
                hasActiveSubscription={hasActiveSubscription}
                isTrialActive={isTrialActive}
                trialEndsAt={userAccess.trialEndsAt}
                currentPlan={currentPlan}
                stripeStatus={stripeStatus}
            />
        </OrganizationTabs>
    );
}