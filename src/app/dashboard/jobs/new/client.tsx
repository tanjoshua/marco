"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { createClient } from "@/lib/supabase/client";
import { Tables } from "@/lib/types/supabase";
import { StageTemplate } from "@/lib/services/stage-service";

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
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Loader2, ArrowLeft, AlertCircle } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import JobStageConfigurator from "@/components/job-stage-configurator";

const jobTypes = [
    "Full time",
    "Part time",
    "Contract",
    "Internship",
    "Temporary",
    "Remote",
];

// Form validation schema
const jobFormSchema = z.object({
    title: z.string().min(1, "Job title is required").max(100, "Job title must be less than 100 characters"),
    location_id: z.string().min(1, "Location is required"),
    job_type: z.string().min(1, "Job type is required"),
    description: z.string().min(10, "Job description must be at least 10 characters").max(5000, "Job description must be less than 5000 characters"),
    department_id: z.string().min(1, "Department is required"),
    stages: z.array(z.object({
        name: z.string().min(1, "Stage name is required"),
        description: z.string(),
        order: z.number()
    })).min(1, "At least one stage is required"),
    publishImmediately: z.boolean(),
    autoRunAI: z.boolean(),
    aiSystemPrompt: z.string().optional(),
});

type JobFormValues = z.infer<typeof jobFormSchema>;

interface NewJobClientProps {
    organization: Tables<"organizations">;
    locations: Tables<"organization_locations">[];
    departments: Tables<"organization_departments">[];
    templates: StageTemplate[];
}

export default function NewJobClient({
    organization,
    locations,
    departments,
    templates
}: NewJobClientProps) {
    const router = useRouter();

    const form = useForm<JobFormValues>({
        resolver: zodResolver(jobFormSchema),
        defaultValues: {
            title: "",
            location_id: "",
            job_type: "Full time",
            description: "",
            department_id: "",
            stages: [],
            publishImmediately: false,
            autoRunAI: false,
            aiSystemPrompt: "",
        },
    });

    const onSubmit = async (values: JobFormValues) => {
        try {
            const supabase = createClient();

            // First, add the job to the database
            const { data: jobData, error: jobError } = await supabase
                .from('jobs')
                .insert([{
                    title: values.title,
                    location_id: values.location_id,
                    job_type: values.job_type,
                    description: values.description,
                    department_id: values.department_id,
                    organization_id: organization.id,
                    status: values.publishImmediately ? 'published' : 'draft',
                    published_at: values.publishImmediately ? new Date().toISOString() : null,
                    ai_recommendation_autorun: values.autoRunAI,
                    ai_recommendation_system_prompt: values.aiSystemPrompt || null
                }])
                .select()
                .single();

            if (jobError) {
                throw jobError;
            }

            // Handle custom stages if provided
            if (values.stages && values.stages.length > 0 && jobData) {
                // First, delete any auto-created default stages
                await supabase
                    .from('job_stages')
                    .delete()
                    .eq('job_id', jobData.id)
                    .eq('is_default', true);

                // Then insert our custom stages
                const stageInserts = values.stages.map(stage => ({
                    job_id: jobData.id,
                    organization_id: organization.id,
                    name: stage.name,
                    description: stage.description,
                    stage_order: stage.order,
                    is_default: false // Custom stages are not default
                }));

                const { error: stagesError } = await supabase
                    .from('job_stages')
                    .insert(stageInserts);

                if (stagesError) {
                    console.error("Error creating stages:", stagesError);
                    // Don't fail the whole process if stages fail
                    toast.error("Warning", {
                        description: "Job created but there was an issue with custom stages. Default stages will be used.",
                    });
                }
            }

            toast("Job Created", {
                description: values.publishImmediately
                    ? "Your job listing has been published and is now live."
                    : "Your job listing has been created as a draft.",
            });

            // Redirect to the jobs listing page
            router.push("/dashboard/jobs");
        } catch (error) {
            console.error("Error creating job:", error);
            toast.error("Error", {
                description: "There was an error creating your job listing.",
            });
        }
    };

    return (
        <div className="container max-w-4xl">
            <div className="space-y-6">
                {/* Header */}
                <div className="space-y-4">
                    <Button variant="ghost" size="sm" asChild>
                        <Link href="/dashboard/jobs">
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Back to Jobs
                        </Link>
                    </Button>

                    <div>
                        <h1 className="text-3xl font-bold">Create Job Listing</h1>
                        <p className="text-muted-foreground">Add a new job opening to your board</p>
                    </div>
                </div>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                        {/* Basic Information */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Basic Information</CardTitle>
                                <CardDescription>
                                    Essential details about the position
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <FormField
                                    control={form.control}
                                    name="title"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Job Title *</FormLabel>
                                            <FormControl>
                                                <Input
                                                    placeholder="e.g. Software Engineer"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <FormField
                                        control={form.control}
                                        name="location_id"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Location *</FormLabel>
                                                {locations.length > 0 ? (
                                                    <Select onValueChange={field.onChange} value={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="Select a location" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {locations.map((location) => (
                                                                <SelectItem key={location.id} value={location.id}>
                                                                    {location.name}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                ) : (
                                                    <div className="flex items-center gap-2 p-2 border rounded-md bg-muted/50">
                                                        <AlertCircle className="h-4 w-4 text-muted-foreground" />
                                                        <span className="text-sm text-muted-foreground">
                                                            No locations configured.{" "}
                                                            <Link href="/dashboard/organization" className="underline hover:no-underline">
                                                                Add locations
                                                            </Link>
                                                        </span>
                                                    </div>
                                                )}
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="job_type"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Job Type *</FormLabel>
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select job type" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {jobTypes.map((type) => (
                                                            <SelectItem key={type} value={type}>
                                                                {type}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <FormField
                                    control={form.control}
                                    name="department_id"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Department *</FormLabel>
                                            {departments.length > 0 ? (
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select a department" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {departments.map((department) => (
                                                            <SelectItem key={department.id} value={department.id}>
                                                                {department.name}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            ) : (
                                                <div className="flex items-center gap-2 p-2 border rounded-md bg-muted/50">
                                                    <AlertCircle className="h-4 w-4 text-muted-foreground" />
                                                    <span className="text-sm text-muted-foreground">
                                                        No departments configured.{" "}
                                                        <Link href="/dashboard/organization" className="underline hover:no-underline">
                                                            Add departments
                                                        </Link>
                                                    </span>
                                                </div>
                                            )}
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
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
                                <FormField
                                    control={form.control}
                                    name="description"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Job Description *</FormLabel>
                                            <FormControl>
                                                <Textarea
                                                    placeholder="Describe the role and your company..."
                                                    className="min-h-[150px]"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormDescription>
                                                This will be visible to candidates on the public job posting.
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </CardContent>
                        </Card>

                        {/* Hiring Stages Configuration */}
                        <FormField
                            control={form.control}
                            name="stages"
                            render={({ field }) => (
                                <FormItem>
                                    <FormControl>
                                        <JobStageConfigurator
                                            value={field.value}
                                            onChange={field.onChange}
                                            templates={templates}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Job Status */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Job Status</CardTitle>
                                <CardDescription>Control whether this job is visible to candidates</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <FormField
                                    control={form.control}
                                    name="publishImmediately"
                                    render={({ field }) => (
                                        <FormItem className="flex items-center justify-between">
                                            <div className="space-y-1">
                                                <FormLabel>Publish Job</FormLabel>
                                                <FormDescription>
                                                    Make this job visible on your public job board
                                                </FormDescription>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <FormControl>
                                                    <Switch
                                                        checked={field.value}
                                                        onCheckedChange={field.onChange}
                                                    />
                                                </FormControl>
                                                <Badge variant={field.value ? "default" : "secondary"}>
                                                    {field.value ? "Active" : "Draft"}
                                                </Badge>
                                            </div>
                                        </FormItem>
                                    )}
                                />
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
                                <FormField
                                    control={form.control}
                                    name="autoRunAI"
                                    render={({ field }) => (
                                        <FormItem className="flex items-center justify-between">
                                            <div className="space-y-1">
                                                <FormLabel>Auto-run AI Recommendations</FormLabel>
                                                <FormDescription>
                                                    Automatically analyze applications as they are submitted
                                                </FormDescription>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <FormControl>
                                                    <Switch
                                                        checked={field.value}
                                                        onCheckedChange={field.onChange}
                                                    />
                                                </FormControl>
                                                <Badge variant={field.value ? "default" : "secondary"}>
                                                    {field.value ? "Enabled" : "Disabled"}
                                                </Badge>
                                            </div>
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="aiSystemPrompt"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>AI System Prompt</FormLabel>
                                            <FormControl>
                                                <Textarea
                                                    placeholder="Describe what kind of applicants you're looking for. For example: 'We need candidates with 3+ years of React experience, strong problem-solving skills, and experience working in fast-paced startup environments. Prioritize candidates who show initiative and have contributed to open-source projects.'"
                                                    className="min-h-[120px]"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormDescription>
                                                This prompt will guide the AI in evaluating applications. Be specific about skills, experience, and qualities you value.
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </CardContent>
                        </Card>

                        {/* Submit Buttons */}
                        <div className="flex flex-col sm:flex-row gap-4 pt-4">
                            <Button type="submit" disabled={form.formState.isSubmitting} className="flex-1">
                                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                {form.formState.isSubmitting ? "Creating..." : "Create Job"}
                            </Button>
                            <Button type="button" variant="outline" onClick={() => router.back()} className="flex-1">
                                Cancel
                            </Button>
                        </div>
                    </form>
                </Form>
            </div>
        </div>
    );
} 