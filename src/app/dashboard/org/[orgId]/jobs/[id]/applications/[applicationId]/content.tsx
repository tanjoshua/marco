"use client";

import { useState } from "react";
import Link from "next/link";
import { ApplicationDetailWithRelations, JobWithRelations } from "@/lib/services/job-service";
import { Document } from "@/lib/db/schema/applications";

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
import { ArrowLeft, FileText, Mail, Calendar, CheckCircle2, XCircle, Download } from "lucide-react";
import { DocumentPreview } from "@/components/ui/document-preview";

interface ApplicationDetailClientProps {
    application: ApplicationDetailWithRelations;
    job: JobWithRelations;
    documents: Document[];
    organization: any; // WorkOS organization object
}

export default function ApplicationDetailClient({
    application: initialApplication,
    job,
    documents,
    organization
}: ApplicationDetailClientProps) {
    const [application, setApplication] = useState(initialApplication);
    const [updating, setUpdating] = useState(false);

    const updateStatus = async (newStatus: 'submitted' | 'under_review' | 'interview' | 'accepted' | 'rejected') => {
        try {
            setUpdating(true);
            // TODO: Implement status update using server action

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
                return <Badge className="bg-primary text-primary-foreground">Under Review</Badge>;
            case 'interview':
                return <Badge className="bg-secondary text-secondary-foreground">Interview</Badge>;
            case 'accepted':
                return <Badge className="bg-green-600 text-white hover:bg-green-700">Accepted</Badge>;
            case 'rejected':
                return <Badge className="bg-red-600 text-white hover:bg-red-700">Rejected</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <div className="space-y-6">
            {/* Back to Applications Button */}
            <div>
                <Link href={`/dashboard/org/${organization.id}/jobs/${job.id}/applications`}>
                    <Button variant="ghost" size="sm">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Applications
                    </Button>
                </Link>
            </div>

            {/* Page Title */}
            <div>
                <h1 className="text-2xl font-bold tracking-tight">
                    Application for {job.title}
                </h1>
            </div>

            {/* About This Position */}
            <Card>
                <CardHeader>
                    <CardTitle>About This Position</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Title:</span>
                            <span className="font-medium">{job.title}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Type:</span>
                            <span className="font-medium">{job.jobType}</span>
                        </div>
                        {job.location && (
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Location:</span>
                                <span className="font-medium">{job.location.name}</span>
                            </div>
                        )}
                        {job.department && (
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Department:</span>
                                <span className="font-medium">{job.department.name}</span>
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
                            Applied on {formatDate(application.createdAt.toISOString())}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <h3 className="text-xl font-medium">{application.applicantName}</h3>

                            <div className="flex items-center space-x-1 text-sm text-muted-foreground">
                                <Mail className="h-4 w-4" />
                                <span>{application.applicantEmail}</span>
                            </div>

                            <div className="flex items-center space-x-1 text-sm text-muted-foreground">
                                <Calendar className="h-4 w-4" />
                                <span>Applied {formatDate(application.createdAt.toISOString())}</span>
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
                                    {documents.map((doc) => {
                                        // Transform to legacy format for DocumentPreview
                                        const legacyDoc = {
                                            id: doc.id,
                                            application_id: doc.applicationId,
                                            organization_id: doc.organizationId,
                                            file_name: doc.fileName,
                                            file_path: doc.filePath,
                                            document_type: doc.documentType,
                                            created_at: doc.createdAt.toISOString(),
                                        }
                                        return (
                                            <div key={doc.id} className="border rounded-lg bg-background">
                                                <DocumentPreview document={legacyDoc}>
                                                    <div className="flex items-center justify-between p-3 cursor-pointer hover:bg-accent transition-colors rounded-lg">
                                                        <div className="flex items-center space-x-3">
                                                            <FileText className="h-5 w-5 text-primary" />
                                                            <div>
                                                                <p className="text-sm font-medium">{doc.fileName}</p>
                                                                <p className="text-xs text-muted-foreground capitalize">
                                                                    {doc.documentType} • {formatDate(doc.createdAt.toISOString())}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={async (e) => {
                                                                    e.stopPropagation();
                                                                    try {
                                                                        const response = await fetch(`/api/documents/${doc.id}`);

                                                                        if (!response.ok) {
                                                                            throw new Error('Failed to download document');
                                                                        }

                                                                        const blob = await response.blob();
                                                                        const url = URL.createObjectURL(blob);
                                                                        const link = window.document.createElement('a');
                                                                        link.href = url;
                                                                        link.download = doc.fileName;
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
                                                </DocumentPreview>
                                            </div>
                                        )
                                    })}
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground">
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
                                        window.location.href = `mailto:${application.applicantEmail}?subject=Regarding your application for ${job.title}`;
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