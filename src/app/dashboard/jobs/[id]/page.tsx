import { notFound, redirect } from "next/navigation";
import { getJobWithOrganization, getJobApplications } from "@/lib/services/job-service";
import JobDetailClient from "./components/job-detail-client";

interface JobDetailPageProps {
  params: { id: string };
}

export default async function JobDetailPage({ params }: JobDetailPageProps) {
  const { id } = await params;

  // Fetch job with organization data
  const jobData = await getJobWithOrganization(id);

  if (!jobData) {
    notFound();
  }

  const { job, organization } = jobData;

  // Fetch applications for this job
  const applications = await getJobApplications(id);

  return (
    <JobDetailClient
      job={job}
      organization={organization}
      applications={applications}
    />
  );
}
