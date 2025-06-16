"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Job, Application, Organization } from "@/lib/types/database";

// UI Components
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { ArrowLeft, PenLine, Globe, Briefcase, Building, Users, Calendar, MapPin, Copy, ExternalLink } from 'lucide-react';
import { Alert, AlertDescription } from "@/components/ui/alert";

interface JobDetailClientProps {
    job: Job;
    organization: Organization;
    applications: Application[];
}

export default function JobDetailClient({ job: initialJob, organization, applications: initialApplications }: JobDetailClientProps) {
    const [job, setJob] = useState<Job>(initialJob);
    const [applications] = useState<Application[]>(initialApplications);

    const handlePublishJob = async () => {
        try {
            const supabase = createClient();
            const { error } = await supabase
                .from('jobs')
                .update({
                    status: 'published',
                    published_at: new Date().toISOString()
                })
                .eq('id', job.id);

            if (error) throw error;

            setJob({
                ...job,
                status: 'published',
                published_at: new Date().toISOString()
            });

            toast.success("Job Published Successfully", {
                description: "Your job is now live and visible to applicants.",
            });
        } catch (error) {
            console.error("Error publishing job:", error);
            toast.error("Failed to publish job", {
                description: "Please try again or check your connection.",
            });
        }
    };

    const handleCloseJob = async () => {
        try {
            const supabase = createClient();
            const { error } = await supabase
                .from('jobs')
                .update({ status: 'closed' })
                .eq('id', job.id);

            if (error) throw error;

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
        }
    };

    const formatDate = (dateString?: string | null) => {
        if (!dateString) return "—";
        return new Date(dateString).toLocaleDateString();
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

    const publicJobUrl = `${window.location.origin}/jobs/${organization.slug}/${job.id}`;

    return (
        <div className="container max-w-4xl">
            <div className="space-y-6">
                {/* Back Button */}
                <div>
                    <Button variant="ghost" size="sm" asChild>
                        <Link href="/dashboard/jobs">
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
                                <Button size="sm" onClick={handlePublishJob}>
                                    <Globe className="h-4 w-4 mr-2" />
                                    Publish Job
                                </Button>
                            )}
                            {job.status === 'published' && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleCloseJob}
                                >
                                    Close Job
                                </Button>
                            )}
                            {job.status === 'closed' && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handlePublishJob}
                                >
                                    Reopen Job
                                </Button>
                            )}
                        </div>
                    </div>
                </div>

                <Tabs defaultValue="details" className="space-y-6">
                    <TabsList>
                        <TabsTrigger value="details">Job Details</TabsTrigger>
                        <TabsTrigger value="applications">
                            Applications ({applications.length})
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="details" className="space-y-6">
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
                                            <span>Created on {formatDate(job.created_at)}</span>
                                            {job.published_at && (
                                                <>
                                                    <span>•</span>
                                                    <span>Published on {formatDate(job.published_at)}</span>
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
                                                <p className="text-sm text-muted-foreground">{job.location}</p>
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex items-start gap-3">
                                        <Briefcase className="h-5 w-5 text-muted-foreground mt-0.5" />
                                        <div>
                                            <p className="text-sm font-medium">Job Type</p>
                                            <p className="text-sm text-muted-foreground">{job.job_type}</p>
                                        </div>
                                    </div>

                                    {job.department && (
                                        <div className="flex items-start gap-3">
                                            <Building className="h-5 w-5 text-muted-foreground mt-0.5" />
                                            <div>
                                                <p className="text-sm font-medium">Department</p>
                                                <p className="text-sm text-muted-foreground">{job.department}</p>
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
                                            <Badge variant={job.ai_recommendation_autorun ? 'default' : 'outline'}>
                                                {job.ai_recommendation_autorun ? 'Enabled' : 'Disabled'}
                                            </Badge>
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            {job.ai_recommendation_autorun
                                                ? 'AI will automatically analyze new applications'
                                                : 'AI analysis must be run manually for each application'
                                            }
                                        </p>
                                    </div>
                                </div>

                                {job.ai_recommendation_system_prompt && (
                                    <div className="space-y-2">
                                        <h4 className="text-sm font-medium">AI System Prompt</h4>
                                        <div className="p-3 bg-muted/50 rounded-lg">
                                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                                {job.ai_recommendation_system_prompt}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {!job.ai_recommendation_system_prompt && (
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
                    </TabsContent>

                    <TabsContent value="applications" className="space-y-6">
                        {/* Applications */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Users className="h-5 w-5" />
                                    Applications
                                </CardTitle>
                                <CardDescription>
                                    {applications.length} {applications.length === 1 ? "applicant" : "applicants"} for this position
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {applications.length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Name</TableHead>
                                                    <TableHead>Email</TableHead>
                                                    <TableHead>Status</TableHead>
                                                    <TableHead>Applied</TableHead>
                                                    <TableHead className="w-[100px]">Actions</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {applications.map((app) => (
                                                    <TableRow key={app.id}>
                                                        <TableCell className="font-medium">
                                                            {app.applicant_name}
                                                        </TableCell>
                                                        <TableCell>{app.applicant_email}</TableCell>
                                                        <TableCell>
                                                            {(() => {
                                                                switch (app.status) {
                                                                    case 'submitted':
                                                                        return <Badge variant="outline">Submitted</Badge>;
                                                                    case 'under_review':
                                                                        return <Badge className="bg-blue-500 hover:bg-blue-600">Under Review</Badge>;
                                                                    case 'interview':
                                                                        return <Badge className="bg-purple-500 hover:bg-purple-600">Interview</Badge>;
                                                                    case 'accepted':
                                                                        return <Badge className="bg-green-500 hover:bg-green-600">Accepted</Badge>;
                                                                    case 'rejected':
                                                                        return <Badge className="bg-red-500 hover:bg-red-600">Rejected</Badge>;
                                                                    default:
                                                                        return <Badge variant="outline">{String(app.status).replace('_', ' ')}</Badge>;
                                                                }
                                                            })()}
                                                        </TableCell>
                                                        <TableCell>{formatDate(app.created_at)}</TableCell>
                                                        <TableCell>
                                                            <Button variant="ghost" size="sm" asChild>
                                                                <Link href={`/dashboard/applications/${app.id}`}>
                                                                    View
                                                                </Link>
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                ) : (
                                    <div className="text-center py-12">
                                        <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                                        <h3 className="text-lg font-medium text-foreground mb-2">No applications yet</h3>
                                        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                                            {job.status === 'draft'
                                                ? "Publish this job to start receiving applications from candidates."
                                                : job.status === 'closed'
                                                    ? "This job is closed and no longer accepting applications."
                                                    : "Applications will appear here as candidates apply to this position."
                                            }
                                        </p>
                                        {job.status === 'draft' && (
                                            <Button
                                                className="mt-4"
                                                onClick={handlePublishJob}
                                            >
                                                <Globe className="h-4 w-4 mr-2" />
                                                Publish Job Now
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
} 