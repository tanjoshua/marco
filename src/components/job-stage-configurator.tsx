"use client";

import { useState, useEffect } from "react";
import { JobStage, StageTemplate } from "@/lib/services/stage-service";

// UI Components
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Plus,
  X,
  ArrowUp,
  ArrowDown,
  RotateCcw
} from "lucide-react";




interface JobStageConfiguratorProps {
  value: JobStage[];
  onChange: (stages: JobStage[]) => void;
  templates: StageTemplate[];
}

export default function JobStageConfigurator({ value, onChange, templates }: JobStageConfiguratorProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");



  // Auto-select default template when templates are loaded and no template is selected
  useEffect(() => {
    if (templates.length > 0 && value.length === 0 && selectedTemplate === "") {
      // First try to find a system default template, otherwise use the first template
      const defaultTemplate = templates.find(t => t.isSystemDefault) || templates[0];
      if (defaultTemplate) {
        setSelectedTemplate(defaultTemplate.id);
        onChange(defaultTemplate.stages);
      }
    }
  }, [templates, value.length, selectedTemplate, onChange]);

  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplate(templateId);

    if (templateId === "no-template") {
      // No template selected - clear all stages
      onChange([]);
    } else {
      // Template selected - load template stages
      const template = templates.find(t => t.id === templateId);
      if (template) {
        onChange(template.stages);
      }
    }
  };

  const addStage = () => {
    const newStage: JobStage = {
      name: "",
      description: "",
      order: value.length + 1,
      aiRecommendationAutorun: false,
      aiRecommendationSystemPrompt: ""
    };
    onChange([...value, newStage]);
  };

  const updateStage = (index: number, field: keyof JobStage, newValue: string | number | boolean) => {
    const updated = value.map((stage, i) =>
      i === index ? { ...stage, [field]: newValue } : stage
    );
    onChange(updated);
  };

  const removeStage = (index: number) => {
    const updated = value.filter((_, i) => i !== index)
      .map((stage, i) => ({ ...stage, order: i + 1 }));
    onChange(updated);
  };

  const moveStage = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === value.length - 1)
    ) {
      return;
    }

    const updated = [...value];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;

    [updated[index], updated[swapIndex]] = [updated[swapIndex], updated[index]];

    // Update order numbers
    updated.forEach((stage, i) => {
      stage.order = i + 1;
    });

    onChange(updated);
  };

  const resetToTemplate = () => {
    if (selectedTemplate === "no-template") {
      // No template selected - clear all stages
      onChange([]);
    } else {
      // Reset to the currently selected template
      const template = templates.find(t => t.id === selectedTemplate);
      if (template) {
        onChange(template.stages);
      }
    }
  };



  return (
    <Card>
      <CardHeader>
        <CardTitle>Hiring Stages</CardTitle>
        <CardDescription>
          Configure the stages candidates will go through during the hiring process
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Template Selector */}
        <div className="space-y-2">
          <Label>Use Template</Label>
          <Select key={selectedTemplate} value={selectedTemplate} onValueChange={handleTemplateChange}>
            <SelectTrigger>
              <SelectValue placeholder="Select a template or start from scratch" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="no-template">
                <div className="flex items-center gap-2">
                  No Template
                  <Badge variant="outline" className="text-xs">Start from scratch</Badge>
                </div>
              </SelectItem>
              {templates.map((template) => (
                <SelectItem key={template.id} value={template.id}>
                  <div className="flex items-center gap-2">
                    {template.name}
                    {template.isSystemDefault && (
                      <Badge variant="secondary" className="text-xs">Default</Badge>
                    )}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectedTemplate && selectedTemplate !== "no-template" && (
            <p className="text-sm text-muted-foreground">
              {templates.find(t => t.id === selectedTemplate)?.description}
            </p>
          )}
          {selectedTemplate === "no-template" && (
            <p className="text-sm text-muted-foreground">
              Start with no stages and build your own hiring process from scratch.
            </p>
          )}
        </div>

        {/* Stage Preview */}
        {value.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Stages Preview ({value.length} stages)</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetToTemplate}
              >
                <RotateCcw className="h-4 w-4 mr-1" />
                {selectedTemplate === "no-template" ? "Clear All" : "Reset to Template"}
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              {value.map((stage, index) => (
                <Badge key={index} variant="outline" className="text-sm">
                  {index + 1}. {stage.name || `Stage ${index + 1}`}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Stage Customization */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>Stage Configuration</Label>
            <Button type="button" variant="outline" size="sm" onClick={addStage}>
              <Plus className="h-4 w-4 mr-1" />
              Add Stage
            </Button>
          </div>

          <div className="space-y-3">
            {value.map((stage, index) => (
              <Card key={index} className="p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary">{index + 1}</Badge>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => moveStage(index, 'up')}
                        disabled={index === 0}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => moveStage(index, 'down')}
                        disabled={index === value.length - 1}
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeStage(index)}
                        className="text-destructive hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Stage Name *</Label>
                      <Input
                        placeholder="e.g. Phone Screening"
                        value={stage.name}
                        onChange={(e) => updateStage(index, 'name', e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Description</Label>
                      <Input
                        placeholder="Brief description of this stage"
                        value={stage.description || ""}
                        onChange={(e) => updateStage(index, 'description', e.target.value)}
                      />
                    </div>
                  </div>

                  {/* AI Recommendation Configuration */}
                  <div className="space-y-3 border-t pt-3">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <Label className="text-xs font-medium">AI Recommendation</Label>
                        <p className="text-xs text-muted-foreground">
                          Enable AI-powered candidate recommendations for this stage
                        </p>
                      </div>
                      <Switch
                        checked={stage.aiRecommendationAutorun || false}
                        onCheckedChange={(checked) => updateStage(index, 'aiRecommendationAutorun', checked)}
                      />
                    </div>

                    {stage.aiRecommendationAutorun && (
                      <div className="space-y-1">
                        <Label className="text-xs">AI System Prompt</Label>
                        <Textarea
                          placeholder="Provide specific instructions for AI recommendations at this stage..."
                          value={stage.aiRecommendationSystemPrompt || ""}
                          onChange={(e) => updateStage(index, 'aiRecommendationSystemPrompt', e.target.value)}
                          className="min-h-[80px]"
                        />
                        <p className="text-xs text-muted-foreground">
                          This prompt will guide the AI in making recommendations for candidates at this stage.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {value.length === 0 && (
            <div className="text-center py-8 text-muted-foreground space-y-4">
              <p>No stages configured. Add a stage to get started.</p>
              <Button type="button" variant="outline" onClick={addStage}>
                <Plus className="h-4 w-4 mr-1" />
                Add Your First Stage
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}