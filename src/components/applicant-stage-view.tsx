"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Tables } from "@/lib/types/supabase";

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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Users, 
  ChevronRight, 
  MoreHorizontal, 
  ArrowRight,
  Mail,
  Calendar,
  Loader2,
  Brain,
  CheckCircle2,
  AlertCircle,
  Clock,
  Eye,
  UserCheck,
  UserX,
  ChevronDown
} from "lucide-react";
import { toast } from "sonner";

type JobStage = Tables<"job_stages">;
type Application = Tables<"applications"> & {
  current_stage?: JobStage | null;
  application_recommendations?: Tables<"application_recommendations"> | null;
};

interface ApplicantStageViewProps {
  jobId: string;
  organizationId: string;
}

export default function ApplicantStageView({ jobId, organizationId }: ApplicantStageViewProps) {
  const router = useRouter();
  const [stages, setStages] = useState<JobStage[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedStageId, setSelectedStageId] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [movingApplication, setMovingApplication] = useState<string | null>(null);

  // Fetch stages and applications
  useEffect(() => {
    async function fetchData() {
      try {
        const supabase = createClient();

        // Fetch job stages
        const { data: stagesData, error: stagesError } = await supabase
          .from('job_stages')
          .select('*')
          .eq('job_id', jobId)
          .order('stage_order');

        if (stagesError) throw stagesError;

        // Fetch applications with current stage and AI recommendation info
        const { data: applicationsData, error: applicationsError } = await supabase
          .from('applications')
          .select(`
            *,
            current_stage:job_stages(*),
            application_recommendations(*)
          `)
          .eq('job_id', jobId)
          .order('created_at', { ascending: false });

        if (applicationsError) throw applicationsError;

        setStages(stagesData || []);
        setApplications(applicationsData || []);

        // Auto-select first stage if available
        if (stagesData && stagesData.length > 0) {
          setSelectedStageId(stagesData[0].id);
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
      return applications.filter(app => !app.current_stage_id);
    }
    return applications.filter(app => app.current_stage_id === selectedStageId);
  }, [applications, selectedStageId]);

  // Get stage counts for display
  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: applications.length,
      "no-stage": applications.filter(app => !app.current_stage_id).length
    };
    
    stages.forEach(stage => {
      counts[stage.id] = applications.filter(app => app.current_stage_id === stage.id).length;
    });
    
    return counts;
  }, [applications, stages]);

  // Move application to different stage
  const moveApplication = async (applicationId: string, newStageId: string) => {
    try {
      setMovingApplication(applicationId);
      const supabase = createClient();

      // Update application's current stage
      const { error: updateError } = await supabase
        .from('applications')
        .update({ current_stage_id: newStageId })
        .eq('id', applicationId);

      if (updateError) throw updateError;

      // Add to stage history
      const { error: historyError } = await supabase
        .from('application_stage_history')
        .insert({
          application_id: applicationId,
          job_stage_id: newStageId,
          organization_id: organizationId,
          moved_by_user_id: (await supabase.auth.getSession()).data.session?.user.id,
          notes: 'Moved via dashboard'
        });

      if (historyError) throw historyError;

      // Update local state
      setApplications(prev => prev.map(app => 
        app.id === applicationId 
          ? { ...app, current_stage_id: newStageId, current_stage: stages.find(s => s.id === newStageId) || null }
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

  const selectedStage = selectedStageId === "all" ? null : stages.find(s => s.id === selectedStageId);
  const currentStageCount = stageCounts[selectedStageId] || 0;

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getAIRecommendationDisplay = (app: Application) => {
    if (app.ai_recommendation_status === 'not_started') {
      return { icon: Clock, color: "text-muted-foreground", label: "Pending AI Review" };
    }
    if (app.ai_recommendation_status === 'processing') {
      return { icon: Loader2, color: "text-blue-500", label: "AI Analyzing...", animate: true };
    }
    if (app.ai_recommendation_status === 'completed' && app.application_recommendations) {
      const rec = Array.isArray(app.application_recommendations) 
        ? app.application_recommendations[0] 
        : app.application_recommendations;
      
      if (rec?.recommendation === 'move_to_next_stage') {
        return { icon: CheckCircle2, color: "text-green-500", label: "AI Recommends: Advance" };
      }
      if (rec?.recommendation === 'maybe') {
        return { icon: AlertCircle, color: "text-yellow-500", label: "AI Recommends: Maybe" };
      }
      if (rec?.recommendation === 'no') {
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
              const nextStage = stages.find(s => s.stage_order === (app.current_stage?.stage_order || 0) + 1);
              
              return (
                <Card 
                  key={app.id} 
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => router.push(`/dashboard/applications/${app.id}`)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      {/* Main Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-lg truncate">
                            {app.applicant_name}
                          </h4>
                          {app.current_stage ? (
                            <Badge variant="outline" className="text-xs">
                              {app.current_stage.name}
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-xs">No stage</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Mail className="h-4 w-4" />
                            <span className="truncate">{app.applicant_email}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            <span>Applied {new Date(app.created_at).toLocaleDateString()}</span>
                          </div>
                        </div>

                        {/* AI Recommendation */}
                        {aiRecommendation && IconComponent && (
                          <div className="flex items-center gap-2 mt-2 p-2 bg-muted/50 rounded-md">
                            <IconComponent 
                              className={`h-4 w-4 ${aiRecommendation.color} ${
                                aiRecommendation.animate ? 'animate-spin' : ''
                              }`} 
                            />
                            <span className="text-sm font-medium text-muted-foreground">
                              {aiRecommendation.label}
                            </span>
                            {app.application_recommendations && 
                             Array.isArray(app.application_recommendations) ? 
                             app.application_recommendations[0]?.user_accepted_recommendation === false :
                             app.application_recommendations?.user_accepted_recommendation === false && (
                              <div className="ml-auto">
                                <Button 
                                  size="sm" 
                                  variant="outline" 
                                  className="h-7 text-xs"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    // TODO: Implement accept recommendation
                                  }}
                                >
                                  Accept
                                </Button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Actions Dropdown */}
                      <div className="flex items-center gap-2">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button 
                              variant="outline" 
                              size="sm"
                              disabled={movingApplication === app.id}
                              className="min-w-[100px]"
                            >
                              {movingApplication === app.id ? (
                                <>
                                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  Processing...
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
                                router.push(`/dashboard/applications/${app.id}`);
                              }}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              View Application
                            </DropdownMenuItem>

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
                                disabled={app.current_stage_id === stage.id}
                                className="pl-6"
                              >
                                {stage.name}
                                {app.current_stage_id === stage.id && (
                                  <Badge variant="outline" className="ml-auto text-xs">Current</Badge>
                                )}
                              </DropdownMenuItem>
                            ))}

                            {/* TODO: Add Accept/Reject quick actions */}
                            {app.current_stage && (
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