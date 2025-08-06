"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { type JobStage } from "@/lib/db/schema/jobs";
import { type ApplicationWithRelations } from "@/lib/services/job-service";
import { getJobApplicationsWithRelationsAction, triggerAiRecommendation, deleteApplicationAction } from "@/lib/actions/application-actions";
import { moveApplicationToStage } from "@/lib/actions/stage-actions";
import { toast } from "sonner";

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
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Users,
  ArrowRight,
  Mail,
  Calendar,
  Loader2,
  Eye,
  ChevronDown,
  Brain,
  UserCheck,
  UserX,
  Trash2,
} from "lucide-react";
import AIRecommendationDisplay from "./ai-recommendation-display";

interface ApplicantStageViewProps {
  jobId: string;
  organizationId: string;
  stages: JobStage[];
  applications: ApplicationWithRelations[];
}

export default function ApplicantStageView({ jobId, organizationId, stages: initialStages, applications: initialApplications }: ApplicantStageViewProps) {
  const router = useRouter();
  const [stages] = useState<JobStage[]>(initialStages);
  const [applications, setApplications] = useState<ApplicationWithRelations[]>(initialApplications);
  const [selectedStageId, setSelectedStageId] = useState<string>("all");
  const [movingApplication, setMovingApplication] = useState<string | null>(null);
  const [reviewingWithAI, setReviewingWithAI] = useState<string | null>(null);
  const [deletingApplication, setDeletingApplication] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [applicationToDelete, setApplicationToDelete] = useState<ApplicationWithRelations | null>(null);

  // Poll for AI recommendation updates when any application is processing
  useEffect(() => {
    const processingApps = applications.filter(app => app.aiRecommendationStatus === 'processing');

    if (processingApps.length > 0) {
      const pollInterval = setInterval(async () => {
        try {
          const applicationsResult = await getJobApplicationsWithRelationsAction(jobId);
          if (applicationsResult.success && applicationsResult.applications) {
            setApplications(applicationsResult.applications);

            // Check if any processing applications are now completed
            const stillProcessing = applicationsResult.applications.filter(
              app => app.aiRecommendationStatus === 'processing'
            );

            // If no more processing applications, stop polling
            if (stillProcessing.length === 0) {
              clearInterval(pollInterval);
            }
          }
        } catch (error) {
          console.error('Error polling for AI recommendation updates:', error);
        }
      }, 2000); // Poll every 2 seconds

      // Cleanup interval on unmount or when no more processing
      return () => clearInterval(pollInterval);
    }
  }, [applications, jobId]);

  // Filter applications by selected stage
  const filteredApplications = useMemo(() => {
    if (selectedStageId === "all") {
      return applications;
    }
    if (selectedStageId === "no-stage") {
      return applications.filter(app => !app.currentStageId);
    }
    return applications.filter(app => app.currentStageId === selectedStageId);
  }, [applications, selectedStageId]);

  // Get stage counts for display
  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: applications.length,
      "no-stage": applications.filter(app => !app.currentStageId).length
    };

    stages.forEach(stage => {
      counts[stage.id] = applications.filter(app => app.currentStageId === stage.id).length;
    });

    return counts;
  }, [applications, stages]);

  // Move application to different stage
  const moveApplication = async (applicationId: string, newStageId: string) => {
    try {
      setMovingApplication(applicationId);

      const result = await moveApplicationToStage({
        applicationId,
        newStageId,
      });

      if (result.error) {
        toast.error(result.error);
        return;
      }

      // Update local state
      setApplications(prev => prev.map(app =>
        app.id === applicationId
          ? { ...app, currentStageId: newStageId, currentStage: stages.find(s => s.id === newStageId) || null }
          : app
      ));

      const targetStage = stages.find(s => s.id === newStageId);
      toast.success(`Application moved to ${targetStage?.name || 'selected stage'}`);
    } catch (error) {
      console.error("Error moving application:", error);
      toast.error("Failed to move application");
    } finally {
      setMovingApplication(null);
    }
  };

  // Handle AI recommendation updates by refetching data
  const handleRecommendationUpdate = async () => {
    try {
      const applicationsResult = await getJobApplicationsWithRelationsAction(jobId);
      if (applicationsResult.success && applicationsResult.applications) {
        setApplications(applicationsResult.applications);
      }
    } catch (error) {
      console.error('Error refetching applications:', error);
    }
  };

  // Trigger AI review for an application
  const triggerAiReview = async (applicationId: string) => {
    try {
      setReviewingWithAI(applicationId);

      const result = await triggerAiRecommendation(applicationId);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      // Update local state to show processing
      setApplications(prev => prev.map(app =>
        app.id === applicationId
          ? {
            ...app,
            aiRecommendationStatus: 'processing',
            applicationRecommendations: {
              id: crypto.randomUUID(), // temporary ID
              applicationId: app.id,
              jobStageId: app.currentStageId || '', // Add the missing field
              organizationId: app.organizationId,
              processingStatus: 'processing' as const,
              formattedApplication: null,
              recommendation: null,
              recommendationJustification: null,
              errorMessage: null,
              userAcceptanceState: 'pending' as const,
              createdAt: new Date(),
              updatedAt: new Date(),
            }
          }
          : app
      ));

      toast.success("AI review started. This may take a few moments...");

      // Note: Removed timeout refresh - continuous polling will handle updates automatically

    } catch (error) {
      console.error("Error triggering AI review:", error);
      toast.error("Failed to start AI review");
    } finally {
      setReviewingWithAI(null);
    }
  };

  // Delete application
  const deleteApplication = async () => {
    if (!applicationToDelete) return;

    try {
      setDeletingApplication(applicationToDelete.id);

      const result = await deleteApplicationAction(applicationToDelete.id, organizationId);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      // Remove application from local state
      setApplications(prev => prev.filter(app => app.id !== applicationToDelete.id));

      toast.success("Application deleted successfully");
    } catch (error) {
      console.error("Error deleting application:", error);
      toast.error("Failed to delete application");
    } finally {
      setDeletingApplication(null);
      setDeleteDialogOpen(false);
      setApplicationToDelete(null);
    }
  };

  // Open delete confirmation dialog
  const confirmDelete = (application: ApplicationWithRelations) => {
    setApplicationToDelete(application);
    setDeleteDialogOpen(true);
  };

  const selectedStage = selectedStageId === "all" ? null : stages.find(s => s.id === selectedStageId);
  const currentStageCount = stageCounts[selectedStageId] || 0;

  if (stages.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Applications by Stage
          </CardTitle>
          <CardDescription>No stages configured for this job.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Loading Stage Buttons */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-6 w-24" />
            </div>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-8 w-32" />
              ))}
            </div>
          </div>

          {/* Loading Cards */}
          <div className="space-y-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-48" />
                      <Skeleton className="h-4 w-64" />
                    </div>
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-6 w-20" />
                      <Skeleton className="h-6 w-24" />
                      <Skeleton className="h-9 w-20" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Applications by Stage
          </CardTitle>
          <CardDescription>
            View and manage applications at different stages of the hiring process
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Stage Selector */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium">Filter by Stage</h4>
              <Badge variant="outline">
                {applications.length} total {applications.length === 1 ? "application" : "applications"}
              </Badge>
            </div>

            {/* Stage Buttons Row */}
            <div className="flex flex-wrap gap-2">
              {/* All Applications Button */}
              <Button
                variant={selectedStageId === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedStageId("all")}
                className="flex items-center gap-2"
              >
                <span>All Applications</span>
                <Badge
                  variant={selectedStageId === "all" ? "secondary" : "outline"}
                  className="text-xs"
                >
                  {stageCounts.all}
                </Badge>
              </Button>

              {/* Stage Buttons */}
              {stages.map((stage, index) => (
                <Button
                  key={stage.id}
                  variant={selectedStageId === stage.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedStageId(stage.id)}
                  className="flex items-center gap-2"
                >
                  <span className="flex items-center gap-1">
                    <span className="text-xs opacity-70">{index + 1}.</span>
                    {stage.name}
                  </span>
                  <Badge
                    variant={selectedStageId === stage.id ? "secondary" : "outline"}
                    className="text-xs"
                  >
                    {stageCounts[stage.id] || 0}
                  </Badge>
                </Button>
              ))}

              {/* No Stage Button (only show if there are unassigned applications) */}
              {stageCounts["no-stage"] > 0 && (
                <Button
                  variant={selectedStageId === "no-stage" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedStageId("no-stage")}
                  className="flex items-center gap-2"
                >
                  <span>No Stage</span>
                  <Badge
                    variant={selectedStageId === "no-stage" ? "secondary" : "outline"}
                    className="text-xs"
                  >
                    {stageCounts["no-stage"]}
                  </Badge>
                </Button>
              )}
            </div>

            {/* Current stage info */}
            {selectedStage && (
              <div className="p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="font-medium">{selectedStage.name}</h5>
                    {selectedStage.description && (
                      <p className="text-sm text-muted-foreground">{selectedStage.description}</p>
                    )}
                  </div>
                  <Badge variant="default">
                    {currentStageCount} {currentStageCount === 1 ? "applicant" : "applicants"}
                  </Badge>
                </div>
              </div>
            )}

            {selectedStageId === "all" && (
              <div className="p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="font-medium">All Applications</h5>
                    <p className="text-sm text-muted-foreground">
                      Showing applications from all stages
                    </p>
                  </div>
                  <Badge variant="default">
                    {currentStageCount} {currentStageCount === 1 ? "applicant" : "applicants"}
                  </Badge>
                </div>
              </div>
            )}
          </div>

          {/* Applications Cards */}
          {filteredApplications.length > 0 ? (
            <div className="space-y-3">
              {filteredApplications.map((app) => {
                const nextStage = stages.find(s => s.stageOrder === (app.currentStage?.stageOrder || 0) + 1);

                return (
                  <Card
                    key={app.id}
                    className="cursor-pointer hover:shadow-md transition-shadow overflow-hidden pt-0"
                    onClick={() => router.push(`/dashboard/org/${organizationId}/jobs/${jobId}/applications/${app.id}`)}
                  >
                    {/* AI Recommendation - Fills top of card */}
                    <AIRecommendationDisplay
                      application={app}
                      organizationId={organizationId}
                      className="border-b"
                      onRecommendationUpdate={handleRecommendationUpdate}
                    />

                    <CardContent className="p-4">
                      {/* Main applicant info and actions container */}
                      <div className="flex items-center gap-4">
                        {/* Main Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium text-lg truncate">
                              {app.applicantName}
                            </h4>
                            {app.currentStage ? (
                              <Badge variant="outline" className="text-xs">
                                {app.currentStage.name}
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="text-xs">No stage</Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Mail className="h-4 w-4" />
                              <span className="truncate">{app.applicantEmail}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              <span>Applied {new Date(app.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>

                        {/* Actions Dropdown */}
                        <div className="flex items-center gap-2">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={movingApplication === app.id || reviewingWithAI === app.id || deletingApplication === app.id}
                                className="min-w-[100px]"
                              >
                                {movingApplication === app.id ? (
                                  <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Processing...
                                  </>
                                ) : reviewingWithAI === app.id ? (
                                  <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    AI Review...
                                  </>
                                ) : deletingApplication === app.id ? (
                                  <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Deleting...
                                  </>
                                ) : (
                                  <>
                                    Actions
                                    <ChevronDown className="h-4 w-4 ml-2" />
                                  </>
                                )}
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                              {/* View Application */}
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(`/dashboard/org/${organizationId}/jobs/${jobId}/applications/${app.id}`);
                                }}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                View Application
                              </DropdownMenuItem>

                              {/* Review with AI - only show if AI review hasn't been started */}
                              {app.aiRecommendationStatus === 'not_started' && (
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    triggerAiReview(app.id);
                                  }}
                                  disabled={reviewingWithAI === app.id}
                                >
                                  {reviewingWithAI === app.id ? (
                                    <>
                                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                      Starting AI Review...
                                    </>
                                  ) : (
                                    <>
                                      <Brain className="h-4 w-4 mr-2" />
                                      Review with AI
                                    </>
                                  )}
                                </DropdownMenuItem>
                              )}

                              {/* Quick Actions */}
                              {nextStage && (
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveApplication(app.id, nextStage.id);
                                  }}
                                >
                                  <ArrowRight className="h-4 w-4 mr-2" />
                                  Move to {nextStage.name}
                                </DropdownMenuItem>
                              )}

                              {/* Stage Movement */}
                              <DropdownMenuItem disabled className="text-xs font-medium text-muted-foreground">
                                Move to Stage:
                              </DropdownMenuItem>
                              {stages.map((stage) => (
                                <DropdownMenuItem
                                  key={stage.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveApplication(app.id, stage.id);
                                  }}
                                  disabled={app.currentStageId === stage.id}
                                  className="pl-6"
                                >
                                  {stage.name}
                                  {app.currentStageId === stage.id && (
                                    <Badge variant="outline" className="ml-auto text-xs">Current</Badge>
                                  )}
                                </DropdownMenuItem>
                              ))}

                              {/* TODO: Add Accept/Reject quick actions */}
                              {app.currentStage && (
                                <>
                                  <DropdownMenuItem disabled className="text-xs font-medium text-muted-foreground">
                                    Quick Actions:
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      // TODO: Implement accept
                                    }}
                                    className="pl-6 text-green-600"
                                  >
                                    <UserCheck className="h-4 w-4 mr-2" />
                                    Accept
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      // TODO: Implement reject
                                    }}
                                    className="pl-6 text-red-600"
                                  >
                                    <UserX className="h-4 w-4 mr-2" />
                                    Reject
                                  </DropdownMenuItem>
                                </>
                              )}

                              {/* Separator for destructive action */}
                              <DropdownMenuSeparator />

                              {/* Delete Application */}
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  confirmDelete(app);
                                }}
                                className="text-red-600 focus:text-red-600"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete Application
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">
                {selectedStageId === "all"
                  ? "No applications yet"
                  : `No applications in ${selectedStage?.name || "this stage"}`}
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                {selectedStageId === "all"
                  ? "Applications will appear here as candidates apply to this position."
                  : `Applications will appear here when moved to the ${selectedStage?.name || "selected"} stage.`}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Application</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {applicationToDelete?.applicantName}&apos;s application?
              This action cannot be undone and will permanently remove:
              <br />
              <br />
              • The application and all associated data
              <br />
              • All uploaded documents
              <br />
              • AI recommendations and analysis
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingApplication !== null}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteApplication}
              disabled={deletingApplication !== null}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              {deletingApplication ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete Application'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}