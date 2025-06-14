"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Job } from "@/lib/types/database";

// UI Components
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";

const jobTypes = [
    "full-time",
    "part-time",
    "contract",
    "internship",
    "temporary",
    "remote",
];

export default function EditJobPage({ params }: { params: { id: string } }) {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [job, setJob] = useState<Job | null>(null);

    // Form state
    const [formData, setFormData] = useState({
        title: "",
        location: "",
        job_type: "full-time",
        salary_range: "",
        description: "",
        requirements: "",
        responsibilities: "",
    });

    useEffect(() => {
        async function fetchData() {
            try {
                setLoading(true);
                const supabase = createClient();

                // Get job details
                const { data, error } = await supabase
                    .from('jobs')
                    .select('*')
                    .eq('id', params.id)
                    .single();

                if (error || !data) {
                    console.error("Error fetching job:", error);
                    router.push('/dashboard/jobs');
                    return;
                }

                setJob(data);

                // Set form data
                setFormData({
                    title: data.title || "",
                    location: data.location || "",
                    job_type: data.job_type || "full-time",
                    salary_range: data.salary_range || "",
                    description: data.description || "",
                    requirements: data.requirements || "",
                    responsibilities: data.responsibilities || "",
                });
            } catch (error) {
                console.error("Error fetching data:", error);
            } finally {
                setLoading(false);
            }
        }

        fetchData();
    }, [params.id, router]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleJobTypeChange = (value: string) => {
        setFormData((prev) => ({ ...prev, job_type: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!job) return;

        try {
            setSubmitting(true);
            const supabase = createClient();

            // Update the job in the database
            const { error } = await supabase
                .from('jobs')
                .update({
                    ...formData,
                    updated_at: new Date().toISOString()
                })
                .eq('id', job.id);

            if (error) {
                throw error;
            }

            toast("Job Updated", {
                description: "Your job listing has been updated successfully.",
            });

            // Redirect to the job detail page
            router.push(`/dashboard/jobs/${job.id}`);
        } catch (error) {
            console.error("Error updating job:", error);
            toast.error("Error", {
                description: "There was an error updating your job listing.",
            });
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <p>Loading job details...</p>
            </div>
        );
    }

    if (!job) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Job Not Found</CardTitle>
                    <CardDescription>
                        The job listing you&apos;re trying to edit doesn&apos;t exist or you don&apos;t have permission to edit it.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Link href="/dashboard/jobs">
                        <Button>
                            Back to Jobs
                        </Button>
                    </Link>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center">
                <Link href={`/dashboard/jobs/${job.id}`} className="mr-4">
                    <Button variant="ghost" size="sm">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Job
                    </Button>
                </Link>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Edit Job</h1>
                    <p className="text-gray-500">Update your job listing details</p>
                </div>
            </div>

            <form onSubmit={handleSubmit}>
                <Card>
                    <CardHeader>
                        <CardTitle>Job Details</CardTitle>
                        <CardDescription>
                            Make changes to your job listing information below.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* Basic Info */}
                        <div className="space-y-4">
                            <div className="grid gap-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="title">Job Title *</Label>
                                    <Input
                                        id="title"
                                        name="title"
                                        value={formData.title}
                                        onChange={handleChange}
                                        placeholder="e.g. Software Engineer"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="location">Location</Label>
                                    <Input
                                        id="location"
                                        name="location"
                                        value={formData.location}
                                        onChange={handleChange}
                                        placeholder="e.g. New York, NY or Remote"
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="job_type">Job Type</Label>
                                    <Select
                                        value={formData.job_type}
                                        onValueChange={handleJobTypeChange}
                                    >
                                        <SelectTrigger id="job_type">
                                            <SelectValue placeholder="Select job type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {jobTypes.map((type) => (
                                                <SelectItem key={type} value={type}>
                                                    {type.charAt(0).toUpperCase() + type.slice(1)}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="salary_range">Salary Range</Label>
                                <Input
                                    id="salary_range"
                                    name="salary_range"
                                    value={formData.salary_range}
                                    onChange={handleChange}
                                    placeholder="e.g. $50,000 - $70,000 per year"
                                />
                            </div>
                        </div>

                        <Separator />

                        {/* Description */}
                        <div className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="description">Job Description *</Label>
                                <Textarea
                                    id="description"
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    placeholder="Describe the role and your company..."
                                    className="min-h-[150px]"
                                    required
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="requirements">Requirements</Label>
                                <Textarea
                                    id="requirements"
                                    name="requirements"
                                    value={formData.requirements}
                                    onChange={handleChange}
                                    placeholder="List the requirements for this position..."
                                    className="min-h-[100px]"
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="responsibilities">Responsibilities</Label>
                                <Textarea
                                    id="responsibilities"
                                    name="responsibilities"
                                    value={formData.responsibilities}
                                    onChange={handleChange}
                                    placeholder="List the key responsibilities for this role..."
                                    className="min-h-[100px]"
                                />
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter className="flex justify-between">
                        <Button
                            variant="outline"
                            type="button"
                            onClick={() => router.push(`/dashboard/jobs/${job.id}`)}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={submitting}>
                            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {submitting ? "Saving..." : "Save Changes"}
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </div>
    );
}
