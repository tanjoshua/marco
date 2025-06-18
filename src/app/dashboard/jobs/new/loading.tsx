import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NewJobLoading() {
    return (
        <div className="container max-w-4xl">
            <div className="space-y-6">
                {/* Header */}
                <div className="space-y-4">
                    <Button variant="ghost" size="sm" disabled>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Jobs
                    </Button>

                    <div>
                        <h1 className="text-3xl font-bold">Create Job Listing</h1>
                        <p className="text-muted-foreground">Add a new job opening to your board</p>
                    </div>
                </div>

                {/* Basic Information */}
                <Card>
                    <CardHeader>
                        <CardTitle>Basic Information</CardTitle>
                        <CardDescription>
                            Essential details about the position
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-20" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Skeleton className="h-4 w-16" />
                                <Skeleton className="h-10 w-full" />
                            </div>
                            <div className="space-y-2">
                                <Skeleton className="h-4 w-20" />
                                <Skeleton className="h-10 w-full" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    </CardContent>
                </Card>

                {/* Job Description */}
                <Card>
                    <CardHeader>
                        <CardTitle>Job Description</CardTitle>
                        <CardDescription>
                            Provide details about the role and responsibilities
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-32 w-full" />
                            <Skeleton className="h-3 w-64" />
                        </div>
                    </CardContent>
                </Card>

                {/* Hiring Stages */}
                <Card>
                    <CardHeader>
                        <CardTitle>Hiring Stages</CardTitle>
                        <CardDescription>
                            Configure the stages candidates will go through during the hiring process
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-32" />
                            <div className="flex flex-wrap gap-2">
                                <Skeleton className="h-6 w-20" />
                                <Skeleton className="h-6 w-24" />
                                <Skeleton className="h-6 w-28" />
                                <Skeleton className="h-6 w-22" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Job Status */}
                <Card>
                    <CardHeader>
                        <CardTitle>Job Status</CardTitle>
                        <CardDescription>Control whether this job is visible to candidates</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center justify-between">
                            <div className="space-y-1">
                                <Skeleton className="h-4 w-20" />
                                <Skeleton className="h-3 w-48" />
                            </div>
                            <div className="flex items-center gap-2">
                                <Skeleton className="h-5 w-10 rounded-full" />
                                <Skeleton className="h-5 w-12" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* AI Configuration */}
                <Card>
                    <CardHeader>
                        <CardTitle>AI Recommendations</CardTitle>
                        <CardDescription>
                            Configure AI-powered applicant screening for this position
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="space-y-1">
                                <Skeleton className="h-4 w-32" />
                                <Skeleton className="h-3 w-56" />
                            </div>
                            <div className="flex items-center gap-2">
                                <Skeleton className="h-5 w-10 rounded-full" />
                                <Skeleton className="h-5 w-16" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-28" />
                            <Skeleton className="h-24 w-full" />
                            <Skeleton className="h-3 w-80" />
                        </div>
                    </CardContent>
                </Card>

                {/* Submit Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                    <Skeleton className="h-10 flex-1" />
                    <Skeleton className="h-10 flex-1" />
                </div>
            </div>
        </div>
    );
} 