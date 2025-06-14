"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { ArrowLeft, PenLine, Globe, Briefcase, Building, Users, ExternalLink } from 'lucide-react';
import { Alert, AlertDescription } from "@/components/ui/alert";

interface JobDetailClientProps {
    job: Job;
    organization: Organization;
    applications: Application[];
}

export default function JobDetailClient({ job: initialJob, organization, applications: initialApplications }: JobDetailClientProps) {
    const router = useRouter();
    const [job, setJob] = useState<Job>(initialJob);
    const [applications, setApplications] = useState<Application[]>(initialApplications);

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
                return <Badge className="bg-green-500">Published</Badge>;
            case 'draft':
                return <Badge variant="outline">Draft</Badge>;
            case 'closed':
                return <Badge variant="secondary">Closed</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    const publicJobUrl = `/jobs/${organization.slug}/${job.id}`;

    return (
        <div className="space-y-6">
            {/* Back Button */}
            <div>
                <Link href="/dashboard/jobs">
                    <Button variant="ghost" size="sm">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Jobs
                    </Button>
                </Link>
            </div>

            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">{job.title}</h1>
                    <div className="flex items-center space-x-2 mt-1">
                        {getStatusBadge(job.status)}
                        {job.location && (
                            <p className="text-sm text-gray-500 flex items-center">
                                <Building className="h-3 w-3 mr-1" />
                                {job.location}
                            </p>
                        )}
                        <p className="text-sm text-gray-500 flex items-center">
                            <Briefcase className="h-3 w-3 mr-1" />
                            {job.job_type.charAt(0).toUpperCase() + job.job_type.slice(1)}
                        </p>
                    </div>
                </div>
                <div className="flex space-x-2">
                    <Link href={`/dashboard/jobs/${job.id}/edit`}>
                        <Button variant="outline" size="sm">
                            <PenLine className="h-4 w-4 mr-2" />
                            Edit
                        </Button>
                    </Link>
                    {job.status === 'draft' && (
                        <Button size="sm" onClick={handlePublishJob}>
                            <Globe className="h-4 w-4 mr-2" />
                            Publish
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

            <Tabs defaultValue="details">
                <TabsList>
                    <TabsTrigger value="details">Details</TabsTrigger>
                    <TabsTrigger value="applications">
                        Applications ({applications.length})
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="details" className="space-y-6 mt-6">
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
                                    toast.success("Link Copied to Clipboard");
                                }}
                            >
                                Copy Link
                            </Button>
                        </AlertDescription>
                    </Alert>

                    <Card>
                        <CardHeader>
                            <CardTitle>Job Information</CardTitle>
                            <CardDescription>
                                Created on {formatDate(job.created_at)}
                                {job.published_at && ` • Published on ${formatDate(job.published_at)}`}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {/* Job Overview */}
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                {job.location && (
                                    <div className="flex items-start">
                                        <Building className="h-5 w-5 mr-2 text-gray-500" />
                                        <div>
                                            <p className="text-sm font-medium">Location</p>
                                            <p className="text-sm text-gray-500">{job.location}</p>
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-start">
                                    <Briefcase className="h-5 w-5 mr-2 text-gray-500" />
                                    <div>
                                        <p className="text-sm font-medium">Job Type</p>
                                        <p className="text-sm text-gray-500">
                                            {job.job_type.charAt(0).toUpperCase() + job.job_type.slice(1)}
                                        </p>
                                    </div>
                                </div>

                                {job.department && (
                                    <div className="flex items-start">
                                        <Briefcase className="h-5 w-5 mr-2 text-gray-500" />
                                        <div>
                                            <p className="text-sm font-medium">Department</p>
                                            <p className="text-sm text-gray-500">{job.department}</p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <Separator />

                            {/* Description */}
                            <div>
                                <h3 className="font-medium mb-2">Description</h3>
                                <div className="text-sm whitespace-pre-wrap">
                                    {job.description}
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter>
                            <p className="text-sm text-gray-500">
                                Job ID: {job.id}
                            </p>
                        </CardFooter>
                    </Card>
                </TabsContent>

                <TabsContent value="applications" className="space-y-6 mt-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Users className="h-5 w-5 mr-2" />
                                Applications
                            </CardTitle>
                            <CardDescription>
                                {applications.length} {applications.length === 1 ? "applicant" : "applicants"} for this position
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {applications.length > 0 ? (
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
                                                    <Link href={`/dashboard/applications/${app.id}`}>
                                                        <Button variant="ghost" size="sm">
                                                            View
                                                        </Button>
                                                    </Link>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            ) : (
                                <div className="py-12 text-center">
                                    <p className="text-sm text-gray-500">No applications yet.</p>
                                    {job.status !== 'published' && job.status !== 'closed' && (
                                        <p className="text-sm text-gray-500 mt-1">
                                            Publish this job to start receiving applications.
                                        </p>
                                    )}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
} 