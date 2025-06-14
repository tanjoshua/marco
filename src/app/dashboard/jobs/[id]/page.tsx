"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Job, Application } from "@/lib/types/database";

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
import { ArrowLeft, PenLine, Globe, Briefcase, Building, MapPin, Eye, MoreVertical, Users } from 'lucide-react';
import { Input } from "@/components/ui/input";

export default function JobDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const supabase = createClient();

        // Get job details
        const { data: jobData, error: jobError } = await supabase
          .from('jobs')
          .select('*')
          .eq('id', params.id)
          .single();

        if (jobError || !jobData) {
          console.error("Error fetching job:", jobError);
          router.push('/dashboard/jobs');
          return;
        }

        setJob(jobData);

        // Get job applications
        const { data: applicationsData } = await supabase
          .from('applications')
          .select('*')
          .eq('job_id', params.id)
          .order('created_at', { ascending: false });

        if (applicationsData) {
          setApplications(applicationsData);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [params.id, router]);

  const handlePublishJob = async () => {
    if (!job) return;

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

      toast("Job Published", {
        description: "Your job is now live and visible to applicants.",
      });
    } catch (error) {
      console.error("Error publishing job:", error);
      toast.error("Error", {
        description: "Failed to publish job. Please try again.",
      });
    }
  };

  const handleCloseJob = async () => {
    if (!job) return;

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

      toast("Job Closed", {
        description: "Your job listing is no longer accepting applications.",
      });
    } catch (error) {
      console.error("Error closing job:", error);
      toast.error("Error", {
        description: "Failed to close job. Please try again.",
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p>Loading job details...</p>
      </div>
    );
  }

  if (!job) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Job Not Found</CardTitle>
          <CardDescription>
            The job listing you&apos;re looking for doesn&apos; exist or you don&apos; have permission to view it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/dashboard/jobs">
            <Button>
              Back to Jobs
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <Link href="/dashboard/jobs" className="mr-4">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              All Jobs
            </Button>
          </Link>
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

                {/* Salary range removed for MVP */}
              </div>

              <Separator />

              {/* Description */}
              <div>
                <h3 className="font-medium mb-2">Description</h3>
                <div className="text-sm whitespace-pre-wrap">
                  {job.description}
                </div>
              </div>

              {/* Responsibilities and Requirements sections removed for MVP */}
            </CardContent>
            <CardFooter>
              <p className="text-sm text-gray-500">
                Job ID: {job.id}
              </p>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Public Job Page</CardTitle>
              <CardDescription>
                Share this link with potential applicants
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2">
                <Input
                  readOnly
                  value={`${window.location.origin}/jobs/${job.id}`}
                  className="font-mono text-sm"
                />
                <Button variant="outline" onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/jobs/${job.id}`);
                  toast("Link Copied", {
                    description: "Job link copied to clipboard",
                  });
                }}>
                  Copy
                </Button>
              </div>
            </CardContent>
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
