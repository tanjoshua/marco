"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { createClient } from "@/lib/supabase/client";
import { Job, Organization, OrganizationLocation, OrganizationDepartment } from "@/lib/types/database";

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
import { Skeleton } from "@/components/ui/skeleton";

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
    location: z.string().optional(),
    job_type: z.string().min(1, "Job type is required"),
    description: z.string().min(10, "Job description must be at least 10 characters").max(5000, "Job description must be less than 5000 characters"),
    department: z.string().optional(),
    publishImmediately: z.boolean(),
    autoRunAI: z.boolean(),
    aiSystemPrompt: z.string().optional(),
});

type JobFormValues = z.infer<typeof jobFormSchema>;

interface EditJobClientProps {
    job: Job;
}

export default function EditJobClient({ job }: EditJobClientProps) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [organization, setOrganization] = useState<Organization | null>(null);
    const [locations, setLocations] = useState<OrganizationLocation[]>([]);
    const [departments, setDepartments] = useState<OrganizationDepartment[]>([]);

    const form = useForm<JobFormValues>({
        resolver: zodResolver(jobFormSchema),
        defaultValues: {
            title: job.title || "",
            location: job.location_id || "",
            job_type: job.job_type || "Full time",
            description: job.description || "",
            department: job.department_id || "",
            publishImmediately: job.status === 'published',
            autoRunAI: job.ai_recommendation_autorun || false,
            aiSystemPrompt: job.ai_recommendation_system_prompt || "",
        },
    });

    useEffect(() => {
        async function fetchData() {
            try {
                setLoading(true);
                const supabase = createClient();

                // Get current user
                const { data: { session } } = await supabase.auth.getSession();

                if (!session) {
                    router.push("/login");
                    return;
                }

                // Get user's organization from the join table
                const { data: userOrgData } = await supabase
                    .from('users_organizations')
                    .select('organization_id')
                    .eq('user_id', session.user.id)
                    .single();

                if (!userOrgData?.organization_id) {
                    // User doesn't have an organization yet
                    router.push("/dashboard/settings");
                    return;
                }

                // Get organization details
                const { data: orgData } = await supabase
                    .from('organizations')
                    .select('*')
                    .eq('id', userOrgData.organization_id)
                    .single();

                if (orgData) {
                    setOrganization(orgData);

                    // Fetch locations and departments
                    const [locationsResult, departmentsResult] = await Promise.all([
                        supabase
                            .from('organization_locations')
                            .select('*')
                            .eq('organization_id', orgData.id)
                            .order('name'),
                        supabase
                            .from('organization_departments')
                            .select('*')
                            .eq('organization_id', orgData.id)
                            .order('name')
                    ]);

                    if (locationsResult.data) setLocations(locationsResult.data);
                    if (departmentsResult.data) setDepartments(departmentsResult.data);
                }
            } catch (error) {
                console.error("Error fetching data:", error);
            } finally {
                setLoading(false);
            }
        }

        fetchData();
    }, [router]);

    const onSubmit = async (values: JobFormValues) => {
        if (!organization) {
            toast.error("Organization not found", {
                description: "Please refresh the page and try again.",
            });
            return;
        }

        try {
            const supabase = createClient();

            // First verify that the job belongs to the user's organization (for security)
            const { data: jobCheck, error: checkError } = await supabase
                .from('jobs')
                .select('organization_id')
                .eq('id', job.id)
                .single();

            if (checkError || !jobCheck || jobCheck.organization_id !== organization.id) {
                toast.error("Access Denied", {
                    description: "You don't have permission to edit this job.",
                });
                return;
            }

            // Update the job in the database (removed updated_at since it's not in the schema)
            const { error } = await supabase
                .from('jobs')
                .update({
                    title: values.title,
                    location_id: values.location || null,
                    job_type: values.job_type,
                    description: values.description,
                    department_id: values.department || null,
                    status: values.publishImmediately ? 'published' : 'draft',
                    published_at: values.publishImmediately && job.status !== 'published' ? new Date().toISOString() : (values.publishImmediately ? job.published_at : null),
                    ai_recommendation_autorun: values.autoRunAI,
                    ai_recommendation_system_prompt: values.aiSystemPrompt || null
                })
                .eq('id', job.id);

            if (error) {
                console.error("Database error:", error);
                throw error;
            }

            toast("Job Updated", {
                description: "Your job listing has been updated successfully.",
            });

            // Redirect to the job detail page
            router.push(`/dashboard/jobs/${job.id}`);
        } catch (error) {
            console.error("Error updating job:", error);

            // More detailed error handling
            if (error instanceof Error) {
                toast.error("Update Failed", {
                    description: error.message || "There was an error updating your job listing.",
                });
            } else {
                toast.error("Update Failed", {
                    description: "There was an unexpected error updating your job listing.",
                });
            }
        }
    };

    if (loading) {
        return (
            <div className="container px-4 py-8 max-w-4xl">
                <div className="space-y-6">
                    {/* Header Skeleton */}
                    <div className="space-y-4">
                        <Skeleton className="h-10 w-32" />
                        <div>
                            <Skeleton className="h-8 w-48" />
                            <Skeleton className="h-4 w-96 mt-2" />
                        </div>
                    </div>

                    {/* Form Skeleton */}
                    <Card>
                        <CardHeader>
                            <Skeleton className="h-6 w-32" />
                            <Skeleton className="h-4 w-80" />
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-20" />
                                    <Skeleton className="h-10 w-full" />
                                </div>
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-24" />
                                    <Skeleton className="h-10 w-full" />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                                <Skeleton className="h-32 w-full" />
                            </div>
                            <div className="flex items-center space-x-2">
                                <Skeleton className="h-5 w-5 rounded" />
                                <Skeleton className="h-4 w-40" />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    return (
        <div className="container max-w-4xl">
            <div className="space-y-6">
                {/* Header */}
                <div className="space-y-4">
                    <Button variant="ghost" size="sm" asChild>
                        <Link href={`/dashboard/jobs/${job.id}`}>
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Back to Job
                        </Link>
                    </Button>

                    <div>
                        <h1 className="text-3xl font-bold">Edit Job Listing</h1>
                        <p className="text-muted-foreground">Update your job opening details</p>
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
                                        name="location"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Location</FormLabel>
                                                {locations.length > 0 ? (
                                                    <Select onValueChange={field.onChange} value={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="Select a location" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {locations.map((location) => (
                                                                <SelectItem key={location.id} value={location.name}>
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
                                                <FormLabel>Job Type</FormLabel>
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
                                    name="department"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Department</FormLabel>
                                            {departments.length > 0 ? (
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select a department" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {departments.map((department) => (
                                                            <SelectItem key={department.id} value={department.name}>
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
                                {form.formState.isSubmitting ? "Updating..." : "Update Job"}
                            </Button>
                            <Button type="button" variant="outline" onClick={() => router.push(`/dashboard/jobs/${job.id}`)} className="flex-1">
                                Cancel
                            </Button>
                        </div>
                    </form>
                </Form>
            </div>
        </div>
    );
} 