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
import { ArrowLeft, FileText, Mail, Calendar, CheckCircle2, XCircle, Download, User, Loader2, AlertCircle } from "lucide-react";
import { InlineDocumentViewer } from "@/components/ui/inline-document-viewer";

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


            {/* Main Layout - Split View */}
            <div className="grid gap-6 lg:grid-cols-3">
                {/* Left Column - Applicant Information & Documents */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Applicant Details */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center space-x-2">
                                <User className="h-5 w-5" />
                                <span>Applicant Information</span>
                            </CardTitle>
                            <CardDescription>
                                Applied on {formatDate(application.createdAt.toISOString())}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-3">
                                <h3 className="text-xl font-medium">{application.applicantName}</h3>

                                <div className="space-y-2">
                                    <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                                        <Mail className="h-4 w-4" />
                                        <span>{application.applicantEmail}</span>
                                    </div>

                                    <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                                        <Calendar className="h-4 w-4" />
                                        <span>Applied {formatDate(application.createdAt.toISOString())}</span>
                                    </div>
                                </div>

                                {/* Current Status */}
                                <div className="pt-2">
                                    <div className="text-sm font-medium mb-2">Current Status</div>
                                    {getStatusBadge(application.status)}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Documents */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center space-x-2">
                                <FileText className="h-5 w-5" />
                                <span>Application Documents</span>
                            </CardTitle>
                            <CardDescription>
                                Resume and other documents submitted with this application
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {documents.length > 0 ? (
                                <div className="space-y-4">
                                    {documents.map((doc, index) => {
                                        // Auto-load the first document (usually the resume)
                                        const shouldAutoLoad = index === 0 || doc.documentType.toLowerCase().includes('resume');

                                        return (
                                            <InlineDocumentViewer
                                                key={doc.id}
                                                document={doc}
                                                autoLoad={shouldAutoLoad}
                                                className="w-full"
                                            />
                                        )
                                    })}
                                </div>
                            ) : (
                                <div className="text-center py-12">
                                    <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                                    <p className="text-sm text-muted-foreground">
                                        No documents uploaded with this application.
                                    </p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column - AI Recommendation & Actions */}
                <div className="lg:col-span-1 space-y-6">
                    {/* AI Recommendation */}
                    {application.aiRecommendationStatus !== 'not_started' && (
                        <Card className="h-fit sticky top-6">
                            <CardHeader>
                                <CardTitle className="flex items-center space-x-2">
                                    <CheckCircle2 className="h-5 w-5" />
                                    <span>AI Recommendation</span>
                                </CardTitle>
                                <CardDescription>
                                    AI analysis of this application
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {application.aiRecommendationStatus === 'processing' ? (
                                    <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
                                        <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />
                                        <div>
                                            <p className="text-sm font-medium text-blue-900">AI Analysis in Progress</p>
                                            <p className="text-xs text-blue-700">This may take a few moments...</p>
                                        </div>
                                    </div>
                                ) : application.aiRecommendationStatus === 'completed' && application.applicationRecommendations ? (
                                    <div className="space-y-3">
                                        <div className={`p-4 rounded-lg border ${application.applicationRecommendations.recommendation === 'move_to_next_stage'
                                            ? 'bg-green-50 border-green-200'
                                            : application.applicationRecommendations.recommendation === 'maybe'
                                                ? 'bg-yellow-50 border-yellow-200'
                                                : 'bg-red-50 border-red-200'
                                            }`}>
                                            <div className="flex items-start gap-3 mb-3">
                                                {application.applicationRecommendations.recommendation === 'move_to_next_stage' ? (
                                                    <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                                                ) : application.applicationRecommendations.recommendation === 'maybe' ? (
                                                    <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                                                ) : (
                                                    <XCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                                                )}
                                                <div className="flex-1">
                                                    <p className={`text-sm font-medium mb-1 ${application.applicationRecommendations.recommendation === 'move_to_next_stage'
                                                        ? 'text-green-900'
                                                        : application.applicationRecommendations.recommendation === 'maybe'
                                                            ? 'text-yellow-900'
                                                            : 'text-red-900'
                                                        }`}>
                                                        {application.applicationRecommendations.recommendation === 'move_to_next_stage'
                                                            ? 'Recommend: Advance to Next Stage'
                                                            : application.applicationRecommendations.recommendation === 'maybe'
                                                                ? 'Recommend: Maybe - Needs Review'
                                                                : 'Recommend: Decline Application'
                                                        }
                                                    </p>
                                                    <p className={`text-xs leading-relaxed ${application.applicationRecommendations.recommendation === 'move_to_next_stage'
                                                        ? 'text-green-700'
                                                        : application.applicationRecommendations.recommendation === 'maybe'
                                                            ? 'text-yellow-700'
                                                            : 'text-red-700'
                                                        }`}>
                                                        {application.applicationRecommendations.recommendationJustification}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Accept/Reject Recommendation */}
                                        {!application.applicationRecommendations.userAcceptedRecommendation && (
                                            <div className="flex flex-col gap-2">
                                                <Button
                                                    size="sm"
                                                    variant="default"
                                                    className="text-xs w-full"
                                                    onClick={() => {
                                                        // TODO: Implement accept recommendation
                                                        toast.success("Recommendation accepted");
                                                    }}
                                                >
                                                    Accept Recommendation
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="text-xs w-full"
                                                    onClick={() => {
                                                        // TODO: Implement reject recommendation
                                                        toast.success("Recommendation noted but not followed");
                                                    }}
                                                >
                                                    Don't Follow
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                ) : null}
                            </CardContent>
                        </Card>
                    )}

                    <Card className="h-fit">
                        <CardHeader>
                            <CardTitle>Actions</CardTitle>
                            <CardDescription>
                                Update status and manage this application
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {/* Update Status */}
                            <div className="space-y-2">
                                <div className="text-sm font-medium">Update Status</div>
                                <Select
                                    disabled={updating}
                                    onValueChange={(value) => updateStatus(value as 'submitted' | 'under_review' | 'interview' | 'accepted' | 'rejected')}
                                >
                                    <SelectTrigger className="w-full">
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

                            <Separator />

                            {/* Quick Actions */}
                            <div className="space-y-3">
                                <div className="text-sm font-medium">Quick Actions</div>
                                <div className="grid gap-2">
                                    <Button
                                        variant="outline"
                                        className="justify-start w-full"
                                        onClick={() => {
                                            window.location.href = `mailto:${application.applicantEmail}?subject=Regarding your application for ${job.title}`;
                                        }}
                                    >
                                        <Mail className="h-4 w-4 mr-2" />
                                        Email Applicant
                                    </Button>
                                    <Button
                                        variant="outline"
                                        className="justify-start w-full"
                                        onClick={() => updateStatus('interview')}
                                    >
                                        <Calendar className="h-4 w-4 mr-2" />
                                        Schedule Interview
                                    </Button>
                                    <Button
                                        variant="outline"
                                        className="justify-start w-full text-green-600 hover:text-green-700 hover:bg-green-50"
                                        onClick={() => updateStatus('accepted')}
                                    >
                                        <CheckCircle2 className="h-4 w-4 mr-2" />
                                        Accept Applicant
                                    </Button>
                                    <Button
                                        variant="outline"
                                        className="justify-start w-full text-red-600 hover:text-red-700 hover:bg-red-50"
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
        </div>
    );
} 