"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Organization, OrganizationLocation, OrganizationDepartment } from "@/lib/types/database";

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
import { Label } from "@/components/ui/label";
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

export default function NewJobPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [locations, setLocations] = useState<OrganizationLocation[]>([]);
  const [departments, setDepartments] = useState<OrganizationDepartment[]>([]);

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    location: "",
    job_type: "Full time",
    description: "",
    department: "",
  });

  const [publishImmediately, setPublishImmediately] = useState(false);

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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleJobTypeChange = (value: string) => {
    setFormData((prev) => ({ ...prev, job_type: value }));
  };

  const handleLocationChange = (value: string) => {
    setFormData((prev) => ({ ...prev, location: value }));
  };

  const handleDepartmentChange = (value: string) => {
    setFormData((prev) => ({ ...prev, department: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!organization) return;

    try {
      setSubmitting(true);
      const supabase = createClient();

      // Add the job to the database
      const { error } = await supabase
        .from('jobs')
        .insert([{
          title: formData.title,
          location: formData.location || null,
          job_type: formData.job_type,
          description: formData.description,
          department: formData.department || null,
          organization_id: organization.id,
          status: publishImmediately ? 'published' : 'draft',
          published_at: publishImmediately ? new Date().toISOString() : null
        }])
        .select();

      if (error) {
        throw error;
      }

      toast("Job Created", {
        description: publishImmediately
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
    } finally {
      setSubmitting(false);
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
    <div className="container px-4 py-8 max-w-4xl">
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

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>
                Essential details about the position
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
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
                  {locations.length > 0 ? (
                    <Select
                      value={formData.location}
                      onValueChange={handleLocationChange}
                    >
                      <SelectTrigger id="location">
                        <SelectValue placeholder="Select a location" />
                      </SelectTrigger>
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
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="department">Department</Label>
                {departments.length > 0 ? (
                  <Select
                    value={formData.department}
                    onValueChange={handleDepartmentChange}
                  >
                    <SelectTrigger id="department">
                      <SelectValue placeholder="Select a department" />
                    </SelectTrigger>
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
              </div>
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
                <p className="text-sm text-muted-foreground">
                  This will be visible to candidates on the public job posting.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Job Status */}
          <Card>
            <CardHeader>
              <CardTitle>Job Status</CardTitle>
              <CardDescription>Control whether this job is visible to candidates</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label htmlFor="publish-toggle">Publish Job</Label>
                  <p className="text-sm text-muted-foreground">Make this job visible on your public job board</p>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    id="publish-toggle"
                    checked={publishImmediately}
                    onCheckedChange={setPublishImmediately}
                  />
                  <Badge variant={publishImmediately ? "default" : "secondary"}>
                    {publishImmediately ? "Active" : "Draft"}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Submit Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <Button type="submit" disabled={submitting} className="flex-1">
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {submitting ? "Creating..." : "Create Job"}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.back()} className="flex-1">
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
