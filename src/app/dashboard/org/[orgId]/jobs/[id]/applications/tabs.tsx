"use client";

import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { JobWithRelations, ApplicationWithRelations } from "@/lib/services/job-service";
import { Organization } from "@workos-inc/node";
import { JobStage } from "@/lib/db/schema/jobs";
import { Briefcase, Users, ArrowLeft, Copy } from "lucide-react";
import { toast } from "sonner";

// Import ApplicantStageView directly
import ApplicantStageView from "@/components/applicant-stage-view";

interface ApplicationJobTabsProps {
    job: JobWithRelations;
    organization: Organization;
    stages: JobStage[];
    applications: ApplicationWithRelations[];
}

export default function ApplicationJobTabs({ job, organization, stages, applications }: ApplicationJobTabsProps) {
    const activeTab = "applications"; // Always applications on this page

    const publicJobUrl = typeof window !== 'undefined' ? `${window.location.origin}/jobs/${organization.id}/${job.id}` : '';

    return (
        <div className="container max-w-6xl">
            <div className="space-y-6">
                {/* Back Button */}
                <div>
                    <Button variant="ghost" size="sm" asChild>
                        <Link href={`/dashboard/org/${organization.id}/jobs`}>
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Back to Jobs
                        </Link>
                    </Button>
                </div>

                {/* Header */}
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">{job.title}</h1>
                            <p className="text-muted-foreground">Job ID: {job.id}</p>
                        </div>
                    </div>
                </div>

                {/* Public Job Page Alert */}
                {publicJobUrl && (
                    <Alert className="hover:bg-muted/50 transition-colors">
                        <AlertDescription className="flex items-center justify-between">
                            <span>
                                <strong>Public Job Page:</strong> Click{" "}
                                <button
                                    className="underline text-blue-600 hover:text-blue-800"
                                    onClick={() => {
                                        window.open(publicJobUrl, '_blank');
                                    }}
                                >
                                    here
                                </button>{" "}
                                to view how candidates see this job listing
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    navigator.clipboard.writeText(publicJobUrl);
                                    toast.success("Link copied to clipboard");
                                }}
                            >
                                <Copy className="h-4 w-4 mr-2" />
                                Copy Link
                            </Button>
                        </AlertDescription>
                    </Alert>
                )}

                {/* Tabs */}
                <Tabs value={activeTab}>
                    <div className="border-b pb-0">
                        <TabsList className="grid w-full grid-cols-2 max-w-[400px] mb-4">
                            <TabsTrigger value="details" className="flex items-center space-x-2" asChild>
                                <Link href={`/dashboard/org/${organization.id}/jobs/${job.id}`}>
                                    <Briefcase className="h-4 w-4" />
                                    <span>Job Details</span>
                                </Link>
                            </TabsTrigger>
                            <TabsTrigger value="applications" className="flex items-center space-x-2" asChild>
                                <Link href={`/dashboard/org/${organization.id}/jobs/${job.id}/applications`}>
                                    <Users className="h-4 w-4" />
                                    <span>Applications</span>
                                    {applications.length > 0 && (
                                        <Badge variant="secondary" className="ml-1">
                                            {applications.length}
                                        </Badge>
                                    )}
                                </Link>
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    <TabsContent value="applications" className="mt-6">
                        <ApplicantStageView
                            jobId={job.id}
                            organizationId={organization.id}
                            stages={stages}
                            applications={applications}
                        />
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
} 