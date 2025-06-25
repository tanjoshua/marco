import { notFound } from "next/navigation";
import { getApplicationDetail } from "@/lib/services/job-service";
import { workos } from "@/lib/workos";
import ApplicationDetailClient from "./content";

interface ApplicationDetailPageProps {
    params: Promise<{ applicationId: string; id: string; orgId: string }>;
}

export default async function ApplicationDetailPage({ params }: ApplicationDetailPageProps) {
    const { applicationId, id: jobId, orgId } = await params;

    // Get organization details
    const org = await workos.organizations.getOrganization(orgId);

    // Fetch application with job and documents data
    const applicationDetail = await getApplicationDetail(applicationId);

    if (!applicationDetail) {
        notFound();
    }

    // Verify the application belongs to this organization and job
    if (applicationDetail.organizationId !== orgId || applicationDetail.jobId !== jobId) {
        notFound();
    }

    return (
        <ApplicationDetailClient
            application={applicationDetail}
            job={applicationDetail.job}
            documents={applicationDetail.documents}
            organization={org}
        />
    );
} 