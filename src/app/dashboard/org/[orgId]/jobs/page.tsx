import { getOrganizationJobs } from "@/lib/services/job-service";
import { JobsClient } from "./content";
import { workos } from "@/lib/workos";

export default async function JobsPage({ params }: { params: Promise<{ orgId: string }> }) {
    const { orgId } = await params;

    const organization = await workos.organizations.getOrganization(orgId);

    const jobs = await getOrganizationJobs(orgId)


    return <JobsClient initialJobs={jobs} organization={organization} />;
}
