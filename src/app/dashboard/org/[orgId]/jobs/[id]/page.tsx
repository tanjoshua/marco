import { notFound } from "next/navigation";
import { getJobApplications, getJob } from "@/lib/services/job-service";
import JobDetailClient from "./content";
import { workos } from "@/lib/workos";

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

  const applications = await getJobApplications(id);

  return (
    <JobDetailClient
      job={jobData}
      organization={org}
      applications={applications}
    />
  );
}
