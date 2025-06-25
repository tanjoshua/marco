import { notFound } from "next/navigation";
import { getJobApplications, getJob } from "@/lib/services/job-service";
import { workos } from "@/lib/workos";
import ApplicationsListClient from "./content";

interface ApplicationsPageProps {
    params: Promise<{ id: string, orgId: string }>;
}

export default async function ApplicationsPage({ params }: ApplicationsPageProps) {
    const { id, orgId } = await params;

    const org = await workos.organizations.getOrganization(orgId);

    const jobData = await getJob(id);

    if (!jobData) {
        notFound();
    }

    const applications = await getJobApplications(id);

    return (
        <ApplicationsListClient
            job={jobData}
            organization={org}
            applications={applications}
        />
    );
} 