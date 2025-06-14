"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Job, Organization } from "@/lib/types/database";
import { useRouter } from "next/navigation";

// UI Components
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

// Icons
import { Plus, MoreVertical, Check, Eye, PenLine, Trash2 } from "lucide-react";

export default function JobsPage() {
    const [jobs, setJobs] = useState<Job[]>([]);
    const [organization, setOrganization] = useState<Organization | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        async function fetchData() {
            try {
                setLoading(true);
                const supabase = createClient();

                // Get current user
                const { data: { session } } = await supabase.auth.getSession();
                if (!session) {
                    window.location.href = "/login";
                    return;
                }

                // Get user's organization from the join table
                const { data: userOrgData } = await supabase
                    .from('users_organizations')
                    .select('organization_id')
                    .eq('user_id', session.user.id)
                    .single();

                if (!userOrgData?.organization_id) {
                    // User doesn't have an organization yet
                    setLoading(false);
                    return;
                }

                // Get organization details
                const { data: orgData } = await supabase
                    .from('organizations')
                    .select('*')
                    .eq('id', userOrgData.organization_id)
                    .single();

                if (orgData) {
                    setOrganization(orgData);

                    // Get organization's jobs
                    const { data: jobsData } = await supabase
                        .from('jobs')
                        .select('*')
                        .eq('organization_id', orgData.id)
                        .order('created_at', { ascending: false });

                    if (jobsData) {
                        setJobs(jobsData);
                    }
                }
            } catch (error) {
                console.error("Error fetching data:", error);
            } finally {
                setLoading(false);
            }
        }

        fetchData();
    }, []);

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

    const formatDateTime = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const handlePublishJob = async (jobId: string) => {
        try {
            const supabase = createClient();
            await supabase
                .from('jobs')
                .update({
                    status: 'published',
                    published_at: new Date().toISOString()
                })
                .eq('id', jobId);

            // Refresh job list
            setJobs(prevJobs =>
                prevJobs.map(job =>
                    job.id === jobId
                        ? { ...job, status: 'published', published_at: new Date().toISOString() }
                        : job
                )
            );
        } catch (error) {
            console.error("Error publishing job:", error);
        }
    };

    const handleCloseJob = async (jobId: string) => {
        try {
            const supabase = createClient();
            await supabase
                .from('jobs')
                .update({ status: 'closed' })
                .eq('id', jobId);

            // Refresh job list
            setJobs(prevJobs =>
                prevJobs.map(job =>
                    job.id === jobId
                        ? { ...job, status: 'closed' }
                        : job
                )
            );
        } catch (error) {
            console.error("Error closing job:", error);
        }
    };

    const handleDeleteJob = async (jobId: string) => {
        if (confirm("Are you sure you want to delete this job? This action cannot be undone.")) {
            try {
                const supabase = createClient();
                await supabase
                    .from('jobs')
                    .delete()
                    .eq('id', jobId);

                // Remove job from list
                setJobs(prevJobs => prevJobs.filter(job => job.id !== jobId));
            } catch (error) {
                console.error("Error deleting job:", error);
            }
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <p>Loading job listings...</p>
            </div>
        );
    }

    if (!organization) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Organization Required</CardTitle>
                    <CardDescription>
                        You need to create or join an organization to manage jobs.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Link href="/dashboard/settings">
                        <Button>
                            Setup Organization
                        </Button>
                    </Link>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Job Listings</h1>
                    <p className="text-gray-500">
                        Manage your organization&apos;s job openings
                    </p>
                </div>
                <Link href="/dashboard/jobs/new">
                    <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        New Job
                    </Button>
                </Link>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>All Jobs</CardTitle>
                    <CardDescription>
                        {organization.name} ({jobs.length} {jobs.length === 1 ? "job" : "jobs"})
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {jobs.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Title</TableHead>
                                    <TableHead>Location</TableHead>
                                    <TableHead>Job Type</TableHead>
                                    <TableHead>Department</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Created</TableHead>
                                    <TableHead>Published</TableHead>
                                    <TableHead className="w-[80px]">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {jobs.map((job) => (
                                    <TableRow key={job.id} onClick={() => router.push(`/dashboard/jobs/${job.id}`)} className="cursor-pointer hover:bg-muted/50">
                                        <TableCell className="font-medium">{job.title}</TableCell>
                                        <TableCell>{job.location || "—"}</TableCell>
                                        <TableCell>{job.job_type.charAt(0).toUpperCase() + job.job_type.slice(1)}</TableCell>
                                        <TableCell>{job.department || "—"}</TableCell>
                                        <TableCell>{getStatusBadge(job.status)}</TableCell>
                                        <TableCell>{formatDateTime(job.created_at)}</TableCell>
                                        <TableCell>
                                            {job.published_at ? formatDateTime(job.published_at) : "—"}
                                        </TableCell>
                                        <TableCell>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                                        <MoreVertical className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <Link href={`/dashboard/jobs/${job.id}`}>
                                                        <DropdownMenuItem>
                                                            <Eye className="h-4 w-4 mr-2" />
                                                            View
                                                        </DropdownMenuItem>
                                                    </Link>
                                                    <Link href={`/dashboard/jobs/${job.id}/edit`}>
                                                        <DropdownMenuItem>
                                                            <PenLine className="h-4 w-4 mr-2" />
                                                            Edit
                                                        </DropdownMenuItem>
                                                    </Link>
                                                    {job.status === 'draft' && (
                                                        <DropdownMenuItem onClick={() => handlePublishJob(job.id)}>
                                                            <Check className="h-4 w-4 mr-2" />
                                                            Publish
                                                        </DropdownMenuItem>
                                                    )}
                                                    {job.status === 'published' && (
                                                        <DropdownMenuItem onClick={() => handleCloseJob(job.id)}>
                                                            <Check className="h-4 w-4 mr-2" />
                                                            Close
                                                        </DropdownMenuItem>
                                                    )}
                                                    <DropdownMenuItem
                                                        className="text-red-600"
                                                        onClick={() => handleDeleteJob(job.id)}
                                                    >
                                                        <Trash2 className="h-4 w-4 mr-2" />
                                                        Delete
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <p className="mb-4 text-sm text-gray-500">
                                No job listings yet. Create your first job posting to get started.
                            </p>
                            <Link href="/dashboard/jobs/new">
                                <Button>
                                    <Plus className="h-4 w-4 mr-2" />
                                    Create Job
                                </Button>
                            </Link>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
