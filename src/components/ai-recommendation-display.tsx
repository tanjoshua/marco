"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { updateRecommendationAcceptance } from "@/lib/actions/stage-actions";
import { ApplicationWithRelations, ApplicationDetailWithRelations } from "@/lib/services/job-service";

// UI Components
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle2, AlertCircle, Clock } from "lucide-react";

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

type ApplicationType = ApplicationWithRelations | ApplicationDetailWithRelations;

const getAIRecommendationDisplay = (app: ApplicationType) => {
    if (app.aiRecommendationStatus === 'not_started') {
        return { icon: Clock, color: "text-muted-foreground", label: "Pending AI Review" };
    }
    if (app.aiRecommendationStatus === 'processing') {
        return { icon: Loader2, color: "text-blue-500", label: "AI Analyzing...", animate: true };
    }
    if (app.aiRecommendationStatus === 'completed') {
        // Check if we have recommendation data
        if (app.applicationRecommendations) {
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
        } else {
            // Status is completed but no recommendation data found - show error state
            return { icon: AlertCircle, color: "text-red-500", label: "AI Recommendation Error" };
        }
    }
    return null;
};

interface AIRecommendationDisplayProps {
    application: ApplicationType;
    organizationId: string;
    showActions?: boolean;
    className?: string;
    onRecommendationUpdate?: (userAcceptanceState: 'accepted' | 'rejected') => void;
}

export default function AIRecommendationDisplay({
    application,
    organizationId,
    showActions = true,
    className,
    onRecommendationUpdate
}: AIRecommendationDisplayProps) {
    const [isAcceptingRecommendation, setIsAcceptingRecommendation] = useState(false);
    const aiRecommendation = getAIRecommendationDisplay(application);

    if (!aiRecommendation || application.aiRecommendationStatus === 'not_started' || !aiRecommendation.icon) {
        return null;
    }

    const IconComponent = aiRecommendation.icon;

    const handleAcceptRecommendation = async (recommendationId: string) => {
        try {
            setIsAcceptingRecommendation(true);
            const result = await updateRecommendationAcceptance(recommendationId, organizationId, true);

            if (result.error) {
                toast.error("Error", {
                    description: result.error,
                });
                return;
            }

            onRecommendationUpdate?.('accepted');
            toast.success("Recommendation accepted");
        } catch (error) {
            console.error("Error accepting recommendation:", error);
            toast.error("Error", {
                description: "Failed to accept recommendation",
            });
        } finally {
            setIsAcceptingRecommendation(false);
        }
    };

    const handleRejectRecommendation = async (recommendationId: string) => {
        try {
            setIsAcceptingRecommendation(true);
            const result = await updateRecommendationAcceptance(recommendationId, organizationId, false);

            if (result.error) {
                toast.error("Error", {
                    description: result.error,
                });
                return;
            }

            onRecommendationUpdate?.('rejected');
            toast.success("Recommendation noted but not followed");
        } catch (error) {
            console.error("Error rejecting recommendation:", error);
            toast.error("Error", {
                description: "Failed to reject recommendation",
            });
        } finally {
            setIsAcceptingRecommendation(false);
        }
    };

    return (
        <div className={cn(
            "pt-4 px-4 pb-4",
            getRecommendationBgClass(application.applicationRecommendations?.recommendation),
            getRecommendationBorderClass(application.applicationRecommendations?.recommendation),
            className
        )}
            onClick={(e) => e.stopPropagation()}
        >
            <div className="flex items-start gap-3">
                <IconComponent
                    className={getRecommendationIconClass(
                        application.applicationRecommendations?.recommendation,
                        aiRecommendation.color,
                        aiRecommendation.animate
                    )}
                />
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <span className={getRecommendationTextClass(application.applicationRecommendations?.recommendation)}>
                            {aiRecommendation.label}
                        </span>
                        {/* Action buttons */}
                        {showActions && application.applicationRecommendations && (
                            application.applicationRecommendations.userAcceptanceState === 'accepted' ? (
                                <Badge variant="outline" className="text-xs bg-background">
                                    Accepted
                                </Badge>
                            ) : application.applicationRecommendations.userAcceptanceState === 'rejected' ? (
                                <Badge variant="outline" className="text-xs bg-background">
                                    Noted
                                </Badge>
                            ) : (
                                <div className="flex gap-1">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-6 text-xs flex-shrink-0"
                                        disabled={isAcceptingRecommendation}
                                        onClick={() => {
                                            if (application.applicationRecommendations?.id) {
                                                handleRejectRecommendation(application.applicationRecommendations.id);
                                            }
                                        }}
                                    >
                                        {isAcceptingRecommendation ? (
                                            <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                            'Reject'
                                        )}
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-6 text-xs flex-shrink-0"
                                        disabled={isAcceptingRecommendation}
                                        onClick={() => {
                                            if (application.applicationRecommendations?.id) {
                                                handleAcceptRecommendation(application.applicationRecommendations.id);
                                            }
                                        }}
                                    >
                                        {isAcceptingRecommendation ? (
                                            <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                            'Accept'
                                        )}
                                    </Button>
                                </div>
                            )
                        )}
                    </div>
                    {/* AI Justification */}
                    {application.applicationRecommendations?.recommendationJustification && (
                        <p className={getRecommendationJustificationClass(application.applicationRecommendations?.recommendation)}>
                            {application.applicationRecommendations.recommendationJustification}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
} 