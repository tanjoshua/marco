import { notFound } from "next/navigation";
import EditJobClient from "./client";
import { getJob } from "@/lib/services/job-service";
import { getOrganizationDepartments, getOrganizationLocations } from "@/lib/services/organization-service";
import { getOrganizationStageTemplates } from "@/lib/services/stage-service";

interface EditJobPageProps {
    params: Promise<{ id: string, orgId: string }>;
}

export default async function EditJobPage({ params }: EditJobPageProps) {
    const { id, orgId } = await params;
    const job = await getJob(id)

    if (!job) {
        notFound();
    }

  const locations = await getOrganizationLocations(orgId);
  const departments = await getOrganizationDepartments(orgId);
  const templates = await getOrganizationStageTemplates(orgId);

    return <EditJobClient job={job} locations={locations} departments={departments} templates={templates} />;
}
