import { notFound } from "next/navigation";
import { getJob, getJobApplicationsWithRelations } from "@/lib/services/job-service";
import { workos } from "@/lib/workos";
import JobTabs from "./tabs";

interface JobDetailPageProps {
  params: Promise<{ id: string, orgId: string }>;
}

export default async function JobDetailPage({ params }: JobDetailPageProps) {
  const { id, orgId } = await params;

  const org = await workos.organizations.getOrganization(orgId);

  const jobData = await getJob(id);

  if (!jobData) {
    notFound();
  }

  // Fetch stages and applications server-side for consistency
  const [applications] = await Promise.all([
    getJobApplicationsWithRelations(id)
  ]);

  return (
    <JobTabs
      job={jobData}
      organization={org}
      applications={applications}
    />
  );
}
