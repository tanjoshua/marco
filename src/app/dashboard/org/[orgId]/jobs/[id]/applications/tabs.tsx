"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { JobWithRelations } from "@/lib/services/job-service";
import { Organization } from "@workos-inc/node";
import { Application } from "@/lib/db/schema";
import { Briefcase, Users, ArrowLeft, Copy } from "lucide-react";
import { toast } from "sonner";

// Import the content components
import JobDetailsContent from "../job-details-content";
import ApplicationsContent from "../applications-content";

interface ApplicationJobTabsProps {
    job: JobWithRelations;
    organization: Organization;
    applications: Application[];
}

export default function ApplicationJobTabs({ job, organization, applications }: ApplicationJobTabsProps) {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();

    const [activeTab, setActiveTab] = useState("applications");

    // Handle tab from URL parameter, default to applications
    useEffect(() => {
        const tabParam = searchParams.get('tab');
        if (tabParam === 'details') {
            setActiveTab('details');
        } else {
            setActiveTab('applications');
        }
    }, [searchParams]);

    const handleTabChange = (newTab: string) => {
        setActiveTab(newTab);

        // Update URL without page reload
        const params = new URLSearchParams(searchParams);
        if (newTab === 'details') {
            params.set('tab', 'details');
        } else {
            params.delete('tab');
        }

        const newUrl = params.toString() ? `${pathname}?${params.toString()}` : pathname;
        router.replace(newUrl);
    };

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
                <Tabs value={activeTab} onValueChange={handleTabChange}>
                    <div className="border-b pb-0">
                        <TabsList className="grid w-full grid-cols-2 max-w-[400px] mb-4">
                            <TabsTrigger value="details" className="flex items-center space-x-2">
                                <Briefcase className="h-4 w-4" />
                                <span>Job Details</span>
                            </TabsTrigger>
                            <TabsTrigger value="applications" className="flex items-center space-x-2">
                                <Users className="h-4 w-4" />
                                <span>Applications</span>
                                {applications.length > 0 && (
                                    <Badge variant="secondary" className="ml-1">
                                        {applications.length}
                                    </Badge>
                                )}
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    <TabsContent value="details" className="mt-6">
                        <JobDetailsContent
                            job={job}
                            organization={organization}
                            applications={applications}
                        />
                    </TabsContent>

                    <TabsContent value="applications" className="mt-6">
                        <ApplicationsContent
                            job={job}
                            organization={organization}
                            applications={applications}
                        />
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
} 