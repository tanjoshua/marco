"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { type JobStage } from "@/lib/db/schema/jobs";
import { type ApplicationWithRelations } from "@/lib/services/job-service";
import { getJobStagesAction, getJobApplicationsWithRelationsAction, testAiRecommendation, updateRecommendationAcceptance } from "@/lib/actions/application-actions";
import { moveApplicationToStage } from "@/lib/actions/stage-actions";
import { cn } from "@/lib/utils";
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
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import {
  Users,
  ArrowRight,
  Mail,
  Calendar,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Eye,
  UserCheck,
  UserX,
  ChevronDown,
  Brain,
  MoreHorizontal,
  MoveRight,
  Bot,
  XCircle,
  HelpCircle
} from "lucide-react";

// Helper functions for AI recommendation colors
const getRecommendationBgClass = (recommendation?: string) => {
  switch (recommendation) {
    case 'move_to_next_stage':
      return 'bg-green-50 dark:bg-green-950';
    case 'maybe':
      return 'bg-yellow-50 dark:bg-yellow-950';
    case 'no':
      return 'bg-red-50 dark:bg-red-950';
    default:
      return 'bg-muted';
  }
};

const getRecommendationBorderClass = (recommendation?: string) => {
  switch (recommendation) {
    case 'move_to_next_stage':
      return 'border-green-200 dark:border-green-800';
    case 'maybe':
      return 'border-yellow-200 dark:border-yellow-800';
    case 'no':
      return 'border-red-200 dark:border-red-800';
    default:
      return 'border-border';
  }
};

const getRecommendationIconClass = (recommendation?: string, fallbackColor?: string, animate?: boolean) => {
  const baseClass = 'h-4 w-4 mt-0.5 flex-shrink-0';
  const colorClass = (() => {
    switch (recommendation) {
      case 'move_to_next_stage':
        return 'text-green-600 dark:text-green-400';
      case 'maybe':
        return 'text-yellow-600 dark:text-yellow-400';
      case 'no':
        return 'text-red-600 dark:text-red-400';
      default:
        return fallbackColor || 'text-foreground';
    }
  })();

  return cn(baseClass, colorClass, animate && 'animate-spin');
};

const getRecommendationTextClass = (recommendation?: string) => {
  const baseClass = 'text-sm font-medium';
  const colorClass = (() => {
    switch (recommendation) {
      case 'move_to_next_stage':
        return 'text-green-800 dark:text-green-200';
      case 'maybe':
        return 'text-yellow-800 dark:text-yellow-200';
      case 'no':
        return 'text-red-800 dark:text-red-200';
      default:
        return 'text-foreground';
    }
  })();

  return cn(baseClass, colorClass);
};

const getRecommendationJustificationClass = (recommendation?: string) => {
  const baseClass = 'text-xs leading-relaxed mt-1';
  const colorClass = (() => {
    switch (recommendation) {
      case 'move_to_next_stage':
        return 'text-green-700 dark:text-green-300';
      case 'maybe':
        return 'text-yellow-700 dark:text-yellow-300';
      case 'no':
        return 'text-red-700 dark:text-red-300';
      default:
        return 'text-muted-foreground';
    }
  })();

  return cn(baseClass, colorClass);
};

interface ApplicantStageViewProps {
  jobId: string;
  organizationId: string;
}

export default function ApplicantStageView({ jobId, organizationId }: ApplicantStageViewProps) {
  const router = useRouter();
  const [stages, setStages] = useState<JobStage[]>([]);
  const [applications, setApplications] = useState<ApplicationWithRelations[]>([]);
  const [selectedStageId, setSelectedStageId] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [movingApplication, setMovingApplication] = useState<string | null>(null);
  const [reviewingWithAI, setReviewingWithAI] = useState<string | null>(null);
  const [acceptingRecommendation, setAcceptingRecommendation] = useState<string | null>(null);

  // Fetch stages and applications
  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch job stages
        const stagesResult = await getJobStagesAction(jobId);
        if (stagesResult.error) {
          toast.error(stagesResult.error);
          return;
        }

        // Fetch applications with current stage and AI recommendation info
        const applicationsResult = await getJobApplicationsWithRelationsAction(jobId);
        if (applicationsResult.error) {
          toast.error(applicationsResult.error);
          return;
        }

        setStages(stagesResult.stages || []);
        setApplications(applicationsResult.applications || []);

        // Auto-select first stage if available
        if (stagesResult.stages && stagesResult.stages.length > 0) {
          setSelectedStageId(stagesResult.stages[0].id);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error("Failed to load applications");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [jobId]);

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
        notes: 'Moved via dashboard'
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

  // Trigger AI review for an application
  const triggerAiReview = async (applicationId: string) => {
    try {
      setReviewingWithAI(applicationId);

      const result = await testAiRecommendation(applicationId);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      // Update local state to show processing
      setApplications(prev => prev.map(app =>
        app.id === applicationId
          ? { ...app, aiRecommendationStatus: 'processing' }
          : app
      ));

      toast.success("AI review started. This may take a few moments...");

      // Refresh data after a delay to pick up the completed recommendation
      setTimeout(async () => {
        try {
          const applicationsResult = await getJobApplicationsWithRelationsAction(jobId);
          if (applicationsResult.success && applicationsResult.applications) {
            setApplications(applicationsResult.applications);
          }
        } catch (error) {
          console.error("Error refreshing applications:", error);
        }
      }, 3000); // Wait 3 seconds then refresh

    } catch (error) {
      console.error("Error triggering AI review:", error);
      toast.error("Failed to start AI review");
    } finally {
      setReviewingWithAI(null);
    }
  };

  // Accept AI recommendation
  const acceptRecommendation = async (applicationId: string, recommendationId: string) => {
    try {
      setAcceptingRecommendation(applicationId);

      const result = await updateRecommendationAcceptance(recommendationId, organizationId, true);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      // Update local state
      setApplications(prev => prev.map(app =>
        app.id === applicationId && app.applicationRecommendations
          ? {
            ...app,
            applicationRecommendations: {
              ...app.applicationRecommendations,
              userAcceptedRecommendation: true
            }
          }
          : app
      ));

      toast.success("AI recommendation accepted");

    } catch (error) {
      console.error("Error accepting recommendation:", error);
      toast.error("Failed to accept recommendation");
    } finally {
      setAcceptingRecommendation(null);
    }
  };

  // Reject AI recommendation
  const rejectRecommendation = async (applicationId: string, recommendationId: string) => {
    try {
      setAcceptingRecommendation(applicationId);

      const result = await updateRecommendationAcceptance(recommendationId, organizationId, false);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      // Update local state to show rejection
      setApplications(prev => prev.map(app =>
        app.id === applicationId && app.applicationRecommendations
          ? {
            ...app,
            applicationRecommendations: {
              ...app.applicationRecommendations,
              userAcceptedRecommendation: false
            }
          }
          : app
      ));

      toast.success("AI recommendation noted but not followed");

    } catch (error) {
      console.error("Error rejecting recommendation:", error);
      toast.error("Failed to update recommendation");
    } finally {
      setAcceptingRecommendation(null);
    }
  };

  const selectedStage = selectedStageId === "all" ? null : stages.find(s => s.id === selectedStageId);
  const currentStageCount = stageCounts[selectedStageId] || 0;

  const getAIRecommendationDisplay = (app: ApplicationWithRelations) => {
    if (app.aiRecommendationStatus === 'not_started') {
      return { icon: Clock, color: "text-muted-foreground", label: "Pending AI Review" };
    }
    if (app.aiRecommendationStatus === 'processing') {
      return { icon: Loader2, color: "text-blue-500", label: "AI Analyzing...", animate: true };
    }
    if (app.aiRecommendationStatus === 'completed' && app.applicationRecommendations) {
      const rec = app.applicationRecommendations;

      if (rec.recommendation === 'move_to_next_stage') {
        return { icon: CheckCircle2, color: "text-green-500", label: "AI Recommends: Advance" };
      }
      if (rec.recommendation === 'maybe') {
        return { icon: AlertCircle, color: "text-yellow-500", label: "AI Recommends: Maybe" };
      }
      if (rec.recommendation === 'no') {
        return { icon: AlertCircle, color: "text-red-500", label: "AI Recommends: Decline" };
      }
    }
    return null;
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Applications by Stage
          </CardTitle>
          <CardDescription>Loading applications...</CardDescription>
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
              const aiRecommendation = getAIRecommendationDisplay(app);
              const IconComponent = aiRecommendation?.icon;
              const nextStage = stages.find(s => s.stageOrder === (app.currentStage?.stageOrder || 0) + 1);

              return (
                <Card
                  key={app.id}
                  className="cursor-pointer hover:shadow-md transition-shadow overflow-hidden pt-0"
                  onClick={() => router.push(`/dashboard/org/${organizationId}/jobs/${jobId}/applications/${app.id}`)}

                >
                  {/* AI Recommendation - Fills top of card */}
                  {aiRecommendation && IconComponent && (
                    <div className={cn(
                      "pt-4 px-4 pb-4 border-b",
                      getRecommendationBgClass(app.applicationRecommendations?.recommendation),
                      getRecommendationBorderClass(app.applicationRecommendations?.recommendation)
                    )}>
                      <div className="flex items-start gap-3">
                        <IconComponent
                          className={getRecommendationIconClass(app.applicationRecommendations?.recommendation, aiRecommendation.color, aiRecommendation.animate)}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className={getRecommendationTextClass(app.applicationRecommendations?.recommendation)}>
                              {aiRecommendation.label}
                            </span>
                            {/* Action buttons */}
                            <div className="flex items-center gap-1">
                              {app.applicationRecommendations?.userAcceptedRecommendation === true ? (
                                <Badge variant="outline" className="text-xs bg-background">
                                  Accepted
                                </Badge>
                              ) : app.applicationRecommendations?.userAcceptedRecommendation === false ? (
                                <Badge variant="outline" className="text-xs bg-background">
                                  Noted
                                </Badge>
                              ) : (
                                <div className="flex gap-1">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-6 text-xs flex-shrink-0"
                                    disabled={acceptingRecommendation === app.id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (app.applicationRecommendations?.id) {
                                        acceptRecommendation(app.id, app.applicationRecommendations.id);
                                      }
                                    }}
                                  >
                                    {acceptingRecommendation === app.id ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      'Accept'
                                    )}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-6 text-xs flex-shrink-0"
                                    disabled={acceptingRecommendation === app.id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (app.applicationRecommendations?.id) {
                                        rejectRecommendation(app.id, app.applicationRecommendations.id);
                                      }
                                    }}
                                  >
                                    {acceptingRecommendation === app.id ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      'Note'
                                    )}
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                          {/* AI Justification */}
                          {app.applicationRecommendations?.recommendationJustification && (
                            <p className={getRecommendationJustificationClass(app.applicationRecommendations?.recommendation)}>
                              {app.applicationRecommendations.recommendationJustification}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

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
                              disabled={movingApplication === app.id || reviewingWithAI === app.id}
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
                              ) : (
                                <>
                                  Actions
                                  <ChevronDown className="h-4 w-4 ml-2" />
                                </>
                              )}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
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
  );
}