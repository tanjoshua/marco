import { notFound } from "next/navigation";
import { getJob, getJobStages, getJobApplicationsWithRelations } from "@/lib/services/job-service";
import { workos } from "@/lib/workos";
import ApplicationJobTabs from "./tabs";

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

    // Fetch stages and applications server-side
    const [stages, applications] = await Promise.all([
        getJobStages(id),
        getJobApplicationsWithRelations(id)
    ]);

    return (
        <ApplicationJobTabs
            job={jobData}
            organization={org}
            stages={stages}
            applications={applications}
        />
    );
} 