"use client";

import Link from "next/link";
import { JobWithRelations } from "@/lib/services/job-service";
import { Organization } from "@workos-inc/node";
import { Application } from "@/lib/db/schema";

// UI Components
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import ApplicantStageView from "@/components/applicant-stage-view";

interface ApplicationsListClientProps {
    job: JobWithRelations;
    organization: Organization;
    applications: Application[];
}

export default function ApplicationsListClient({
    job,
    organization,
    applications
}: ApplicationsListClientProps) {
    return (
        <div className="container max-w-4xl">
            <div className="space-y-6">
                {/* Back Button */}
                <div>
                    <Button variant="ghost" size="sm" asChild>
                        <Link href={`/dashboard/org/${organization.id}/jobs/${job.id}`}>
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Back to Job
                        </Link>
                    </Button>
                </div>

                {/* Header */}
                <div className="space-y-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">
                            Applications for {job.title}
                        </h1>
                        <p className="text-muted-foreground">
                            {applications.length} application{applications.length !== 1 ? 's' : ''}
                        </p>
                    </div>
                </div>

                {/* Applications View */}
                <ApplicantStageView
                    jobId={job.id}
                    organizationId={organization.id}
                />
            </div>
        </div>
    );
} 