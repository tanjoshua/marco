import { notFound } from "next/navigation";
import { getApplicationDetail } from "@/lib/services/job-service";
import { workos } from "@/lib/workos";
import ApplicationDetailClient from "./content";

interface ApplicationDetailPageProps {
    params: Promise<{ id: string; orgId: string }>;
}

export default async function ApplicationDetailPage({ params }: ApplicationDetailPageProps) {
    const { id, orgId } = await params;

    // Get organization details
    const org = await workos.organizations.getOrganization(orgId);

    // Fetch application with job and documents data
    const applicationDetail = await getApplicationDetail(id);

    if (!applicationDetail) {
        notFound();
    }

    // Verify the application belongs to this organization
    if (applicationDetail.organizationId !== orgId) {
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