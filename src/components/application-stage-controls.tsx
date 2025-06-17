"use client";

import { useState, useEffect } from "react";
import { Tables } from "@/lib/types/supabase";
import { 
  moveApplicationToStage, 
  getJobStages, 
  getApplicationStageHistory 
} from "@/lib/actions/stage-actions";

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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { 
  ArrowRight, 
  Clock, 
  User, 
  MessageSquare,
  CheckCircle2,
  Loader2
} from "lucide-react";
import { toast } from "sonner";

type JobStage = Tables<"job_stages">;
type Application = Tables<"applications">;

interface StageHistoryEntry {
  id: string;
  created_at: string;
  notes: string | null;
  moved_by_user_id: string | null;
  job_stages: {
    name: string;
    description: string | null;
  } | null;
}

interface ApplicationStageControlsProps {
  application: Application;
  currentStage?: JobStage | null;
  onStageChange?: () => void;
}

export default function ApplicationStageControls({ 
  application, 
  currentStage,
  onStageChange 
}: ApplicationStageControlsProps) {
  const [stages, setStages] = useState<JobStage[]>([]);
  const [stageHistory, setStageHistory] = useState<StageHistoryEntry[]>([]);
  const [selectedStageId, setSelectedStageId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [moving, setMoving] = useState(false);

  // Fetch stages and history
  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);

        // Fetch job stages
        const stagesResult = await getJobStages({ jobId: application.job_id });
        if (stagesResult.success && stagesResult.stages) {
          setStages(stagesResult.stages);
        } else {
          toast.error(stagesResult.error || "Failed to load stages");
        }

        // Fetch stage history
        const historyResult = await getApplicationStageHistory({ 
          applicationId: application.id 
        });
        if (historyResult.success && historyResult.history) {
          setStageHistory(historyResult.history);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error("Failed to load stage information");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [application.id, application.job_id]);

  const handleStageMove = async () => {
    if (!selectedStageId) {
      toast.error("Please select a stage");
      return;
    }

    try {
      setMoving(true);
      const result = await moveApplicationToStage({
        applicationId: application.id,
        newStageId: selectedStageId,
        notes: notes.trim()
      });

      if (result.success) {
        toast.success(result.message);
        setSelectedStageId("");
        setNotes("");
        
        // Refresh stage history
        const historyResult = await getApplicationStageHistory({ 
          applicationId: application.id 
        });
        if (historyResult.success && historyResult.history) {
          setStageHistory(historyResult.history);
        }

        // Notify parent component
        onStageChange?.();
      } else {
        toast.error(result.error || "Failed to move application");
      }
    } catch (error) {
      console.error("Error moving application:", error);
      toast.error("An unexpected error occurred");
    } finally {
      setMoving(false);
    }
  };

  const nextStage = currentStage ? 
    stages.find(s => s.stage_order === currentStage.stage_order + 1) : 
    stages[0];

  const prevStage = currentStage ? 
    stages.find(s => s.stage_order === currentStage.stage_order - 1) : 
    null;

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Stage Management</CardTitle>
          <CardDescription>Loading stage information...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Current Stage */}
      <Card>
        <CardHeader>
          <CardTitle>Current Stage</CardTitle>
          <CardDescription>
            Manage this application's progress through the hiring process
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {currentStage ? (
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <div>
                <h4 className="font-medium">{currentStage.name}</h4>
                {currentStage.description && (
                  <p className="text-sm text-muted-foreground">{currentStage.description}</p>
                )}
              </div>
              <Badge variant="default">
                Stage {currentStage.stage_order} of {stages.length}
              </Badge>
            </div>
          ) : (
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <div>
                <h4 className="font-medium">No Stage Assigned</h4>
                <p className="text-sm text-muted-foreground">
                  This application hasn't been assigned to a stage yet
                </p>
              </div>
              <Badge variant="secondary">Unassigned</Badge>
            </div>
          )}

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2">
            {nextStage && (
              <Button
                variant="default"
                size="sm"
                onClick={() => {
                  setSelectedStageId(nextStage.id);
                  handleStageMove();
                }}
                disabled={moving}
              >
                {moving ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4 mr-2" />
                )}
                Move to {nextStage.name}
              </Button>
            )}
            
            {prevStage && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedStageId(prevStage.id);
                  handleStageMove();
                }}
                disabled={moving}
              >
                Back to {prevStage.name}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Move to Specific Stage */}
      <Card>
        <CardHeader>
          <CardTitle>Move to Stage</CardTitle>
          <CardDescription>
            Move this application to a specific stage in the hiring process
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Select Stage</Label>
            <Select value={selectedStageId} onValueChange={setSelectedStageId}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a stage..." />
              </SelectTrigger>
              <SelectContent>
                {stages.map((stage) => (
                  <SelectItem 
                    key={stage.id} 
                    value={stage.id}
                    disabled={stage.id === application.current_stage_id}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span>{stage.name}</span>
                      {stage.id === application.current_stage_id && (
                        <Badge variant="outline" className="ml-2 text-xs">Current</Badge>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Notes (Optional)</Label>
            <Textarea
              placeholder="Add any notes about this stage transition..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[80px]"
            />
          </div>

          <Button 
            onClick={handleStageMove}
            disabled={!selectedStageId || moving}
            className="w-full"
          >
            {moving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Moving Application...
              </>
            ) : (
              <>
                <ArrowRight className="h-4 w-4 mr-2" />
                Move Application
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Stage History */}
      {stageHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Stage History</CardTitle>
            <CardDescription>
              Track this application's progress through different stages
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stageHistory.map((entry, index) => (
                <div key={entry.id}>
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 mt-1">
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {entry.job_stages?.name || "Unknown Stage"}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {new Date(entry.created_at).toLocaleDateString()}
                        </Badge>
                      </div>
                      
                      {entry.notes && (
                        <div className="flex items-start gap-2 text-sm text-muted-foreground">
                          <MessageSquare className="h-3 w-3 mt-0.5 flex-shrink-0" />
                          <span>{entry.notes}</span>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(entry.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                  
                  {index < stageHistory.length - 1 && (
                    <Separator className="ml-6 mt-4" />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}