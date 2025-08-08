import { workos } from "@/lib/workos";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { hasActiveSubscription, getUserPlan } from "@/lib/services/access-control-service";
import OrganizationTabs from "../tabs";
import BillingContent from "./content";

export default async function BillingSettingsPage({ params }: { params: Promise<{ orgId: string }> }) {
    const { orgId } = await params;

    // Get organization and user info
    const [organization] = await Promise.all([
        workos.organizations.getOrganization(orgId),
        withAuth({ ensureSignedIn: true })
    ]);

    if (!organization) {
        return <div>Organization not found</div>;
    }

    // Get subscription and plan info using simplified functions
    const [subscriptionActive, currentPlan] = await Promise.all([
        hasActiveSubscription(orgId),
        getUserPlan(orgId)
    ]);

    return (
        <OrganizationTabs organization={organization} activeTab="billing">
            <BillingContent
                organizationId={orgId}
                organization={organization}
                hasActiveSubscription={subscriptionActive}
                currentPlan={currentPlan || 'basic'}
            />
        </OrganizationTabs>
    );
}