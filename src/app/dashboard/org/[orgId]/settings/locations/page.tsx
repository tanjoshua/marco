import { redirect } from "next/navigation";
import LocationsContent from "./content";
import OrganizationTabs from "../tabs";
import { workos } from "@/lib/workos";
import { getOrganizationLocations } from "@/lib/services/organization-service";

export default async function LocationsPage({ params }: { params: Promise<{ orgId: string }> }) {
    const { orgId } = await params;

    const organization = await workos.organizations.getOrganization(orgId);
    const locations = await getOrganizationLocations(orgId);


    return (
        <OrganizationTabs organization={organization} activeTab="locations">
            <LocationsContent
                organization={organization}
                initialLocations={locations}
            />
        </OrganizationTabs>
    );
} 