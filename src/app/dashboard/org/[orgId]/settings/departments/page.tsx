import { redirect } from "next/navigation";
import DepartmentsContent from "./content";
import OrganizationTabs from "../tabs";
import { workos } from "@/lib/workos";
import { getOrganizationDepartments } from "@/lib/services/organization-service";

export default async function DepartmentsPage({ params }: { params: Promise<{ orgId: string }> }) {
    const { orgId } = await params;

    const organization = await workos.organizations.getOrganization(orgId);
    const departments = await getOrganizationDepartments(orgId);


    return (
        <OrganizationTabs organization={organization} activeTab="departments">
            <DepartmentsContent
                organization={organization}
                initialDepartments={departments}
            />
        </OrganizationTabs>
    );
} 