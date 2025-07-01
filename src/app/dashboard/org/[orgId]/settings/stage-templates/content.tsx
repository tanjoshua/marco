"use client";

import { useState } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Plus, Trash2, Loader2, Settings } from "lucide-react";
import { toast } from "sonner";
import { Organization } from "@workos-inc/node";
import { StageTemplate } from "@/lib/services/stage-service";
import { addStageTemplate, removeStageTemplate } from "@/lib/actions/organization-actions";

interface StageTemplatesContentProps {
    organization: Organization;
    initialStageTemplates: StageTemplate[];
}

interface JobStage {
    name: string;
    description: string;
    order: number;
}

export default function StageTemplatesContent({
    organization,
    initialStageTemplates,
}: StageTemplatesContentProps) {
    const [stageTemplates, setStageTemplates] = useState<StageTemplate[]>(initialStageTemplates);
    const [newTemplateName, setNewTemplateName] = useState("");
    const [newTemplateDescription, setNewTemplateDescription] = useState("");
    const [newTemplateStages, setNewTemplateStages] = useState<JobStage[]>([
        { name: "Application Review", description: "Initial review of the application", order: 1 },
        { name: "Interview", description: "Interview process with the candidate", order: 2 },
        { name: "Offer", description: "Final decision and offer stage", order: 3 }
    ]);
    const [addingTemplate, setAddingTemplate] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [sheetOpen, setSheetOpen] = useState(false);

    const handleAddTemplate = async () => {
        if (!newTemplateName.trim()) {
            toast.error("Please enter a template name");
            return;
        }

        if (newTemplateStages.length === 0) {
            toast.error("Please add at least one stage");
            return;
        }

        setAddingTemplate(true);
        try {
            const result = await addStageTemplate(
                organization.id,
                newTemplateName,
                newTemplateDescription || null,
                newTemplateStages
            );

            if (result.success && result.template) {
                const newTemplate: StageTemplate = {
                    id: result.template.id,
                    organizationId: result.template.organizationId,
                    name: result.template.name,
                    description: result.template.description,
                    stages: Array.isArray(result.template.stages) ? result.template.stages as JobStage[] : [],
                    isSystemDefault: result.template.isSystemDefault,
                    createdAt: result.template.createdAt
                };
                setStageTemplates(prev => [...prev, newTemplate]);
                setNewTemplateName("");
                setNewTemplateDescription("");
                setNewTemplateStages([
                    { name: "Application Review", description: "Initial review of the application", order: 1 },
                    { name: "Interview", description: "Interview process with the candidate", order: 2 },
                    { name: "Offer", description: "Final decision and offer stage", order: 3 }
                ]);
                setSheetOpen(false);
                toast.success("Stage template added successfully");
            } else {
                toast.error(result.error || "Failed to add stage template");
            }
        } catch (error) {
            console.error("Add stage template error:", error);
            toast.error("Failed to add stage template");
        } finally {
            setAddingTemplate(false);
        }
    };

    const handleRemoveTemplate = async (id: string, name: string) => {
        setDeletingId(id);
        try {
            const result = await removeStageTemplate(organization.id, id);

            if (result.success) {
                setStageTemplates(prev => prev.filter(template => template.id !== id));
                toast.success(`Stage template "${name}" deleted successfully`);
            } else {
                toast.error(result.error || "Failed to delete stage template");
            }
        } catch (error) {
            console.error("Remove stage template error:", error);
            toast.error("Failed to delete stage template");
        } finally {
            setDeletingId(null);
        }
    };

    const updateStage = (index: number, field: keyof JobStage, value: string | number) => {
        setNewTemplateStages(prev =>
            prev.map((stage, i) =>
                i === index ? { ...stage, [field]: value } : stage
            )
        );
    };

    const addStage = () => {
        const newOrder = Math.max(...newTemplateStages.map(s => s.order), 0) + 1;
        setNewTemplateStages(prev => [...prev, { name: "", description: "", order: newOrder }]);
    };

    const removeStage = (index: number) => {
        if (newTemplateStages.length > 1) {
            setNewTemplateStages(prev => prev.filter((_, i) => i !== index));
        } else {
            toast.error("At least one stage is required");
        }
    };

    return (
        <div className="space-y-6">
            {/* Templates table */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Stage Templates</CardTitle>
                            <CardDescription>
                                Manage your organization&apos;s hiring stage templates.
                            </CardDescription>
                        </div>
                        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                            <SheetTrigger asChild>
                                <Button>
                                    <Plus className="h-4 w-4 mr-2" />
                                    New Template
                                </Button>
                            </SheetTrigger>
                            <SheetContent className="w-full max-w-2xl sm:max-w-4xl lg:max-w-5xl overflow-y-auto">
                                <SheetHeader className="space-y-3">
                                    <SheetTitle>Create Stage Template</SheetTitle>
                                    <SheetDescription>
                                        Create reusable hiring stage templates for your job postings.
                                    </SheetDescription>
                                </SheetHeader>

                                <div className="space-y-8 p-4">
                                    {/* Basic Information */}
                                    <div className="space-y-4">
                                        <div className="space-y-1">
                                            <h3 className="text-lg font-medium">Basic Information</h3>
                                            <p className="text-sm text-muted-foreground">
                                                Essential details about your stage template
                                            </p>
                                        </div>
                                        <div className="space-y-4">
                                            <div className="space-y-2">
                                                <Label htmlFor="template-name">Template Name</Label>
                                                <Input
                                                    id="template-name"
                                                    placeholder="e.g., Standard Hiring Process"
                                                    value={newTemplateName}
                                                    onChange={(e) => setNewTemplateName(e.target.value)}
                                                    disabled={addingTemplate}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="template-description">Description (Optional)</Label>
                                                <Input
                                                    id="template-description"
                                                    placeholder="Brief description of this template"
                                                    value={newTemplateDescription}
                                                    onChange={(e) => setNewTemplateDescription(e.target.value)}
                                                    disabled={addingTemplate}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Stages Configuration */}
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <div className="space-y-1">
                                                <h3 className="text-lg font-medium">Hiring Stages</h3>
                                                <p className="text-sm text-muted-foreground">
                                                    Define the stages candidates will go through
                                                </p>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={addStage}
                                                disabled={addingTemplate}
                                            >
                                                <Plus className="h-4 w-4 mr-1" />
                                                Add Stage
                                            </Button>
                                        </div>
                                        <div className="space-y-4">
                                            {newTemplateStages.map((stage, index) => (
                                                <div key={index} className="p-4 border rounded-lg bg-muted/20 space-y-3">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm font-medium text-muted-foreground">
                                                            Stage {index + 1}
                                                        </span>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 w-8 p-0 hover:bg-destructive hover:text-destructive-foreground"
                                                            onClick={() => removeStage(index)}
                                                            disabled={addingTemplate || newTemplateStages.length === 1}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                                        <div className="space-y-2 sm:col-span-2">
                                                            <Label className="text-sm">Stage Name</Label>
                                                            <Input
                                                                placeholder="e.g., Application Review"
                                                                value={stage.name}
                                                                onChange={(e) => updateStage(index, 'name', e.target.value)}
                                                                disabled={addingTemplate}
                                                            />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label className="text-sm">Order</Label>
                                                            <Input
                                                                type="number"
                                                                placeholder="1"
                                                                value={stage.order}
                                                                onChange={(e) => updateStage(index, 'order', parseInt(e.target.value) || 1)}
                                                                disabled={addingTemplate}
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="space-y-2">
                                                        <Label className="text-sm">Description</Label>
                                                        <Textarea
                                                            placeholder="Describe what happens in this stage..."
                                                            value={stage.description}
                                                            onChange={(e) => updateStage(index, 'description', e.target.value)}
                                                            disabled={addingTemplate}
                                                            className="min-h-[80px]"
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Submit Button */}
                                    <div className="flex justify-end pt-4 border-t">
                                        <Button
                                            onClick={handleAddTemplate}
                                            disabled={!newTemplateName.trim() || newTemplateStages.length === 0 || addingTemplate}
                                            className="min-w-[140px]"
                                        >
                                            {addingTemplate ? (
                                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                            ) : (
                                                <Plus className="h-4 w-4 mr-2" />
                                            )}
                                            Create Template
                                        </Button>
                                    </div>
                                </div>
                            </SheetContent>
                        </Sheet>
                    </div>
                </CardHeader>
                <CardContent>
                    {stageTemplates.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Template Name</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Stages</TableHead>
                                    <TableHead className="w-[100px]">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {stageTemplates.map((template) => (
                                    <TableRow key={template.id}>
                                        <TableCell className="font-medium">
                                            {template.name}
                                            {template.isSystemDefault && (
                                                <Badge variant="secondary" className="ml-2">
                                                    Default
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell>{template.description || "—"}</TableCell>
                                        <TableCell>
                                            <div className="flex flex-wrap gap-1">
                                                {template.stages.slice(0, 3).map((stage, idx) => (
                                                    <Badge key={idx} variant="outline" className="text-xs">
                                                        {stage.name}
                                                    </Badge>
                                                ))}
                                                {template.stages.length > 3 && (
                                                    <Badge variant="outline" className="text-xs">
                                                        +{template.stages.length - 3} more
                                                    </Badge>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-8 w-8 p-0 hover:bg-destructive hover:text-destructive-foreground"
                                                onClick={() => handleRemoveTemplate(template.id, template.name)}
                                                disabled={deletingId === template.id}
                                            >
                                                {deletingId === template.id ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : (
                                                    <Trash2 className="h-4 w-4" />
                                                )}
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <div className="text-center py-12">
                            <Settings className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-foreground mb-2">No stage templates yet</h3>
                            <p className="text-muted-foreground text-sm mb-4">
                                Create your first hiring stage template to get started.
                            </p>
                            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                                <SheetTrigger asChild>
                                    <Button>
                                        <Plus className="h-4 w-4 mr-2" />
                                        Create Template
                                    </Button>
                                </SheetTrigger>
                            </Sheet>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
} 