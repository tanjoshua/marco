"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Application, Job, Document } from "@/lib/types/database";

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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { ArrowLeft, FileText, Mail, Calendar, CheckCircle2, XCircle, Download, ExternalLink } from "lucide-react";

interface ApplicationDetailClientProps {
    application: Application;
    job: Job;
    documents: Document[];
}

export default function ApplicationDetailClient({
    application: initialApplication,
    job,
    documents
}: ApplicationDetailClientProps) {
    const [application, setApplication] = useState(initialApplication);
    const [updating, setUpdating] = useState(false);

    const updateStatus = async (newStatus: 'submitted' | 'under_review' | 'interview' | 'accepted' | 'rejected') => {
        try {
            setUpdating(true);
            const supabase = createClient();

            const { error } = await supabase
                .from('applications')
                .update({ status: newStatus })
                .eq('id', application.id);

            if (error) throw error;

            setApplication({
                ...application,
                status: newStatus
            });

            toast("Status Updated", {
                description: `Application status changed to ${newStatus.replace('_', ' ')}`,
            });
        } catch (error) {
            console.error("Error updating status:", error);
            toast("Error", {
                description: "Failed to update application status",
            });
        } finally {
            setUpdating(false);
        }
    };

    const formatDate = (dateString?: string | null) => {
        if (!dateString) return "—";
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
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
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <div className="space-y-6">
            {/* Back to Job Button */}
            <div>
                <Link href={`/dashboard/jobs/${job.id}`}>
                    <Button variant="ghost" size="sm">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Job
                    </Button>
                </Link>
            </div>

            {/* Page Title */}
            <div>
                <h1 className="text-2xl font-bold tracking-tight">
                    Application for {job.title}
                </h1>
            </div>

            {/* About This Position - at the top */}
            <Card>
                <CardHeader>
                    <CardTitle>About This Position</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-500">Title:</span>
                            <span className="font-medium">{job.title}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Type:</span>
                            <span className="font-medium">{job.job_type}</span>
                        </div>
                        {job.location && (
                            <div className="flex justify-between">
                                <span className="text-gray-500">Location:</span>
                                <span className="font-medium">{job.location}</span>
                            </div>
                        )}
                        {job.department && (
                            <div className="flex justify-between">
                                <span className="text-gray-500">Department:</span>
                                <span className="font-medium">{job.department}</span>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Applicant Details */}
                <Card>
                    <CardHeader>
                        <CardTitle>Applicant Information</CardTitle>
                        <CardDescription>
                            Applied on {formatDate(application.created_at)}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <h3 className="text-xl font-medium">{application.applicant_name}</h3>

                            <div className="flex items-center space-x-1 text-sm text-gray-500">
                                <Mail className="h-4 w-4" />
                                <span>{application.applicant_email}</span>
                            </div>

                            <div className="flex items-center space-x-1 text-sm text-gray-500">
                                <Calendar className="h-4 w-4" />
                                <span>Applied {formatDate(application.created_at)}</span>
                            </div>
                        </div>

                        <Separator />

                        <div>
                            <div className="flex items-center mb-3">
                                <FileText className="h-4 w-4 mr-2" />
                                <h3 className="font-medium">Documents</h3>
                            </div>

                            {documents.length > 0 ? (
                                <div className="space-y-2">
                                    {documents.map((doc) => (
                                        <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg bg-gray-50 dark:bg-gray-900">
                                            <div className="flex items-center space-x-3">
                                                <FileText className="h-5 w-5 text-blue-600" />
                                                <div>
                                                    <p className="text-sm font-medium">{doc.file_name}</p>
                                                    <p className="text-xs text-gray-500 capitalize">
                                                        {doc.document_type} • {formatDate(doc.created_at)}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => {
                                                        // Generate public URL from bucket path
                                                        const supabase = createClient();
                                                        const { data } = supabase.storage
                                                            .from('documents')
                                                            .getPublicUrl(doc.file_path);
                                                        window.open(data.publicUrl, '_blank');
                                                    }}
                                                >
                                                    <ExternalLink className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={async () => {
                                                        try {
                                                            // Download using Supabase storage method
                                                            const supabase = createClient();
                                                            const { data, error } = await supabase.storage
                                                                .from('documents')
                                                                .download(doc.file_path);

                                                            if (error) throw error;
                                                            if (!data) throw new Error('No data received');

                                                            const url = URL.createObjectURL(data);
                                                            const link = document.createElement('a');
                                                            link.href = url;
                                                            link.download = doc.file_name;
                                                            link.click();
                                                            URL.revokeObjectURL(url);
                                                        } catch (error) {
                                                            console.error('Download error:', error);
                                                            toast("Download failed", {
                                                                description: "Could not download the file"
                                                            });
                                                        }
                                                    }}
                                                >
                                                    <Download className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-gray-500">
                                    No documents uploaded with this application.
                                </p>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Application Status */}
                <Card>
                    <CardHeader>
                        <CardTitle>Application Status</CardTitle>
                        <CardDescription>
                            Manage the application status
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* Current Status */}
                        <div className="space-y-2">
                            <div className="text-sm font-medium">Current Status</div>
                            <div>
                                {getStatusBadge(application.status)}
                            </div>
                        </div>

                        {/* Update Status */}
                        <div className="space-y-2">
                            <div className="text-sm font-medium">Update Status</div>
                            <div className="flex space-x-2">
                                <Select
                                    disabled={updating}
                                    onValueChange={(value) => updateStatus(value as 'submitted' | 'under_review' | 'interview' | 'accepted' | 'rejected')}
                                >
                                    <SelectTrigger className="w-[200px]">
                                        <SelectValue placeholder="Select status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="submitted">Submitted</SelectItem>
                                        <SelectItem value="under_review">Under Review</SelectItem>
                                        <SelectItem value="interview">Interview</SelectItem>
                                        <SelectItem value="accepted">Accepted</SelectItem>
                                        <SelectItem value="rejected">Rejected</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <Separator />

                        {/* Quick Actions */}
                        <div className="space-y-3">
                            <div className="text-sm font-medium">Quick Actions</div>
                            <div className="grid grid-cols-2 gap-2">
                                <Button
                                    variant="outline"
                                    className="justify-start"
                                    onClick={() => {
                                        window.location.href = `mailto:${application.applicant_email}?subject=Regarding your application for ${job.title}`;
                                    }}
                                >
                                    <Mail className="h-4 w-4 mr-2" />
                                    Email Applicant
                                </Button>
                                <Button
                                    variant="outline"
                                    className="justify-start"
                                    onClick={() => updateStatus('interview')}
                                >
                                    <Calendar className="h-4 w-4 mr-2" />
                                    Schedule Interview
                                </Button>
                                <Button
                                    variant="outline"
                                    className="justify-start"
                                    onClick={() => updateStatus('accepted')}
                                >
                                    <CheckCircle2 className="h-4 w-4 mr-2" />
                                    Accept Applicant
                                </Button>
                                <Button
                                    variant="outline"
                                    className="justify-start"
                                    onClick={() => updateStatus('rejected')}
                                >
                                    <XCircle className="h-4 w-4 mr-2" />
                                    Reject Applicant
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
} 