import { withAuth } from "@workos-inc/authkit-nextjs";
import { workos } from "@/lib/workos";
import { redirect } from "next/navigation";
import OrganizationOnboarding from "./organization-onboarding";

export default async function OnboardingPage() {
    const userInfo = await withAuth({ ensureSignedIn: true });

    // Check if user already has an organization
    const orgs = await workos.userManagement.listOrganizationMemberships({
        userId: userInfo.user.id
    });

    // If user has an organization, redirect to dashboard
    if (orgs.data.length > 0) {
        const selectedOrg = orgs.data[0];
        redirect(`/dashboard/org/${selectedOrg.organizationId}`);
    }

    return (
        <div className="min-h-screen bg-background">
            <OrganizationOnboarding user={userInfo.user} />
        </div>
    );
}