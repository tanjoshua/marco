"use client";

import { useState } from "react";
import Link from "next/link";

// UI Components
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import { toast } from "sonner";
import { ArrowLeft, PenLine, Globe, Briefcase, Building, Calendar, MapPin, Copy } from 'lucide-react';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { JobWithRelations } from "@/lib/services/job-service";
import { Organization } from "@workos-inc/node";
import { Application } from "@/lib/db/schema";
import { publishJob, closeJob } from "@/lib/actions/job-actions";

interface JobDetailClientProps {
    job: JobWithRelations;
    organization: Organization;
    applications: Application[];
}

export default function JobDetailClient({ job: initialJob, organization, applications: initialApplications }: JobDetailClientProps) {
    const [job, setJob] = useState<JobWithRelations>(initialJob);
    const [applications] = useState<Application[]>(initialApplications);
    const [isPublishing, setIsPublishing] = useState(false);
    const [isClosing, setIsClosing] = useState(false);

    const handlePublishJob = async () => {
        setIsPublishing(true);
        try {
            const result = await publishJob(organization.id, job.id);

            if (!result.success) {
                throw new Error(result.error);
            }

            setJob({
                ...job,
                status: 'published',
                publishedAt: new Date()
            });

            toast.success("Job Published Successfully", {
                description: "Your job is now live and visible to applicants.",
            });
        } catch (error) {
            console.error("Error publishing job:", error);
            toast.error("Failed to publish job", {
                description: "Please try again or check your connection.",
            });
        } finally {
            setIsPublishing(false);
        }
    };

    const handleCloseJob = async () => {
        setIsClosing(true);
        try {
            const result = await closeJob(organization.id, job.id);

            if (!result.success) {
                throw new Error(result.error);
            }

            setJob({
                ...job,
                status: 'closed'
            });

            toast.success("Job Closed Successfully", {
                description: "Your job listing is no longer accepting applications.",
            });
        } catch (error) {
            console.error("Error closing job:", error);
            toast.error("Failed to close job", {
                description: "Please try again or check your connection.",
            });
        } finally {
            setIsClosing(false);
        }
    };


    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'published':
                return <Badge className="bg-green-500 hover:bg-green-600">Published</Badge>;
            case 'draft':
                return <Badge variant="outline">Draft</Badge>;
            case 'closed':
                return <Badge variant="secondary">Closed</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    const publicJobUrl = `${window.location.origin}/jobs/${organization.id}/${job.id}`;

    return (
        <div className="container max-w-4xl">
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
                        <div className="flex flex-wrap gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={`/dashboard/jobs/${job.id}/edit`}>
                                    <PenLine className="h-4 w-4 mr-2" />
                                    Edit Job
                                </Link>
                            </Button>
                            {job.status === 'draft' && (
                                <Button size="sm" onClick={handlePublishJob} disabled={isPublishing}>
                                    <Globe className="h-4 w-4 mr-2" />
                                    {isPublishing ? "Publishing..." : "Publish Job"}
                                </Button>
                            )}
                            {job.status === 'published' && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleCloseJob}
                                    disabled={isClosing}
                                >
                                    {isClosing ? "Closing..." : "Close Job"}
                                </Button>
                            )}
                            {job.status === 'closed' && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handlePublishJob}
                                    disabled={isPublishing}
                                >
                                    {isPublishing ? "Reopening..." : "Reopen Job"}
                                </Button>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-between mb-6">
                    <div></div>
                    <Button asChild>
                        <Link href={`/dashboard/org/${organization.id}/jobs/${job.id}/applications`}>
                            View Applications ({applications.length})
                        </Link>
                    </Button>
                </div>

                <div className="space-y-6">
                    {/* Public Job Page Alert */}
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

                    {/* Job Status */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Job Status</CardTitle>
                            <CardDescription>
                                Current status and visibility of this job listing
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center justify-between">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium">Status:</span>
                                        {getStatusBadge(job.status)}
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <Calendar className="h-4 w-4" />
                                        <span>Created on {job.createdAt.toLocaleDateString()}</span>
                                        {job.publishedAt && (
                                            <>
                                                <span>•</span>
                                                <span>Published on {job.publishedAt.toLocaleDateString()}</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Basic Information */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Basic Information</CardTitle>
                            <CardDescription>
                                Essential details about this position
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {job.location && (
                                    <div className="flex items-start gap-3">
                                        <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                                        <div>
                                            <p className="text-sm font-medium">Location</p>
                                            <p className="text-sm text-muted-foreground">{job.location.name}</p>
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-start gap-3">
                                    <Briefcase className="h-5 w-5 text-muted-foreground mt-0.5" />
                                    <div>
                                        <p className="text-sm font-medium">Job Type</p>
                                        <p className="text-sm text-muted-foreground">{job.jobType}</p>
                                    </div>
                                </div>

                                {job.department && (
                                    <div className="flex items-start gap-3">
                                        <Building className="h-5 w-5 text-muted-foreground mt-0.5" />
                                        <div>
                                            <p className="text-sm font-medium">Department</p>
                                            <p className="text-sm text-muted-foreground">{job.department.name}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Job Description */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Job Description</CardTitle>
                            <CardDescription>
                                Detailed information about the role and responsibilities
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="prose max-w-none text-sm">
                                <div className="whitespace-pre-wrap text-foreground">
                                    {job.description}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* AI Configuration */}
                    <Card>
                        <CardHeader>
                            <CardTitle>AI Recommendations</CardTitle>
                            <CardDescription>
                                AI-powered applicant screening configuration for this position
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium">Auto-run AI:</span>
                                        <Badge variant={job.aiRecommendationAutorun ? 'default' : 'outline'}>
                                            {job.aiRecommendationAutorun ? 'Enabled' : 'Disabled'}
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        {job.aiRecommendationAutorun
                                            ? 'AI will automatically analyze new applications'
                                            : 'AI analysis must be run manually for each application'
                                        }
                                    </p>
                                </div>
                            </div>

                            {job.aiRecommendationSystemPrompt && (
                                <div className="space-y-2">
                                    <h4 className="text-sm font-medium">AI System Prompt</h4>
                                    <div className="p-3 bg-muted/50 rounded-lg">
                                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                            {job.aiRecommendationSystemPrompt}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {!job.aiRecommendationSystemPrompt && (
                                <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                                    <span className="text-sm text-muted-foreground">
                                        No AI system prompt configured.
                                        <Link href={`/dashboard/jobs/${job.id}/edit`} className="underline hover:no-underline ml-1">
                                            Edit job
                                        </Link> to add AI screening criteria.
                                    </span>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
} 