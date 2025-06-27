"use client";

import { JobWithRelations } from "@/lib/services/job-service";
import { Organization } from "@workos-inc/node";
import { Application } from "@/lib/db/schema";

// UI Components
import ApplicantStageView from "@/components/applicant-stage-view";

interface ApplicationsContentProps {
    job: JobWithRelations;
    organization: Organization;
    applications: Application[];
}

export default function ApplicationsContent({
    job,
    organization,
    applications
}: ApplicationsContentProps) {
    return (
        <div >

            {/* Applications View */}
            <ApplicantStageView
                jobId={job.id}
                organizationId={organization.id}
            />
        </div>
    );
} 