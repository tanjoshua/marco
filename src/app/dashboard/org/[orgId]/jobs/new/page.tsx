import { redirect } from "next/navigation";
import { getStageTemplates } from "@/lib/services/stage-service";
import NewJobClient from "./client";
import { workos } from "@/lib/workos";
import { getOrganizationDepartments, getOrganizationLocations } from "@/lib/services/organization-service";

export default async function NewJobPage({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;

  const organization = await workos.organizations.getOrganization(orgId);
  const locations = await getOrganizationLocations(orgId);
  const departments = await getOrganizationDepartments(orgId);


  // Get organization details and other data in parallel

  return (
    <NewJobClient
      organization={organization}
      locations={locations}
      departments={departments}
      templates={[]}
    />
  );
}
