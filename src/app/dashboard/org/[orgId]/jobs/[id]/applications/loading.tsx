import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Briefcase, Users, ArrowLeft, Copy } from "lucide-react";

export default function ApplicationsLoading() {
    return (
        <div className="container max-w-6xl">
            <div className="space-y-6">
                {/* Back Button */}
                <div>
                    <Button variant="ghost" size="sm" disabled>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Jobs
                    </Button>
                </div>

                {/* Header */}
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <Skeleton className="h-9 w-64 mb-2" /> {/* Job title */}
                            <Skeleton className="h-5 w-32" /> {/* Job ID */}
                        </div>
                    </div>
                </div>

                {/* Public Job Page Alert */}
                <Alert className="hover:bg-muted/50 transition-colors">
                    <AlertDescription className="flex items-center justify-between">
                        <span>
                            <Skeleton className="h-4 w-80 inline-block" /> {/* Alert text */}
                        </span>
                        <Button variant="outline" size="sm" disabled>
                            <Copy className="h-4 w-4 mr-2" />
                            Copy Link
                        </Button>
                    </AlertDescription>
                </Alert>

                {/* Tabs */}
                <Tabs value="applications">
                    <div className="border-b pb-0">
                        <TabsList className="grid w-full grid-cols-2 max-w-[400px] mb-4">
                            <TabsTrigger value="details" className="flex items-center space-x-2" disabled>
                                <Briefcase className="h-4 w-4" />
                                <span>Job Details</span>
                            </TabsTrigger>
                            <TabsTrigger value="applications" className="flex items-center space-x-2" disabled>
                                <Users className="h-4 w-4" />
                                <span>Applications</span>
                                <Badge variant="secondary" className="ml-1">
                                    <Skeleton className="h-3 w-4" />
                                </Badge>
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    {/* Applications content loading */}
                    <div className="mt-6 space-y-6">
                        {/* Stage Selector */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <Skeleton className="h-4 w-32" /> {/* "Filter by Stage" */}
                                <Skeleton className="h-6 w-24" /> {/* Total applications badge */}
                            </div>

                            {/* Stage Buttons Row */}
                            <div className="flex flex-wrap gap-2">
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <Skeleton key={i} className="h-8 w-32 rounded-md" />
                                ))}
                            </div>

                            {/* Current stage info */}
                            <div className="p-3 bg-muted/50 rounded-lg">
                                <div className="flex items-center justify-between">
                                    <div className="space-y-1">
                                        <Skeleton className="h-5 w-24" /> {/* Stage name */}
                                        <Skeleton className="h-4 w-48" /> {/* Stage description */}
                                    </div>
                                    <Skeleton className="h-6 w-20" /> {/* Applicant count badge */}
                                </div>
                            </div>
                        </div>

                        {/* Applications Cards - Vertical List */}
                        <div className="space-y-3">
                            {Array.from({ length: 6 }).map((_, i) => (
                                <div key={i} className="bg-background border rounded-lg overflow-hidden">
                                    {/* AI Recommendation area (sometimes present) */}
                                    {i % 3 === 0 && (
                                        <div className="p-3 bg-muted/20 border-b">
                                            <Skeleton className="h-4 w-full" />
                                        </div>
                                    )}

                                    {/* Main card content */}
                                    <div className="p-4">
                                        <div className="flex items-center gap-4">
                                            {/* Main Info */}
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <Skeleton className="h-6 w-32" /> {/* Applicant name */}
                                                    <Skeleton className="h-5 w-20 rounded-full" /> {/* Stage badge */}
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <Skeleton className="h-4 w-48" /> {/* Email */}
                                                    <Skeleton className="h-4 w-32" /> {/* Applied date */}
                                                </div>
                                            </div>

                                            {/* Actions Dropdown */}
                                            <div className="flex items-center gap-2">
                                                <Skeleton className="h-8 w-24 rounded" /> {/* Actions button */}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </Tabs>
            </div>
        </div>
    );
} 