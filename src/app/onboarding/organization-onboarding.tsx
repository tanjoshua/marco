"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
// import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { createOrganization } from "@/lib/actions/organization-actions";
import { logout } from "@/lib/actions/auth-actions";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { User } from "@workos-inc/node";
import { Building2, Users, LogOut, X } from "lucide-react";

interface OrganizationOnboardingProps {
    user: User;
}

export default function OrganizationOnboarding({ user }: OrganizationOnboardingProps) {
    const router = useRouter();
    const [isCreating, setIsCreating] = useState(false);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        slug: "",
        plan: "basic" as "basic" | "pro",
    });

    const handleCreateOrganization = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsCreating(true);

        try {
            console.log(`Creating organization "${formData.name}" with slug "${formData.slug}" on ${formData.plan} plan`);
            const result = await createOrganization(formData.name, formData.slug, formData.plan);

            if (result.success && result.organization) {
                toast.success("Organization Created", {
                    description: "Redirecting to complete your subscription...",
                });

                // Reset form and close
                setFormData({ name: "", slug: "", plan: "basic" });
                setShowCreateForm(false);

                // Redirect to Stripe checkout for subscription
                if (result.checkoutUrl) {
                    window.location.href = result.checkoutUrl;
                } else {
                    // Fallback: redirect to dashboard if no checkout URL
                    router.push(`/dashboard/org/${result.organization.id}`);
                }
            } else {
                toast.error("Error", {
                    description: result.error || "Failed to create organization.",
                });
            }
        } catch (error) {
            console.error("Error creating organization:", error);
            toast.error("Error", {
                description: "An unexpected error occurred.",
            });
        } finally {
            setIsCreating(false);
        }
    };



    return (
        <div className="container max-w-4xl mx-auto py-16 px-4">
            {/* Logout Button */}
            <div className="flex justify-end mb-8">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={logout}
                    className="text-muted-foreground hover:text-foreground"
                >
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                </Button>
            </div>

            <div className="text-center mb-12">
                <h1 className="text-4xl font-bold text-foreground mb-4">Welcome to Marco!</h1>
                <p className="text-xl text-muted-foreground mb-2">
                    Hello {user.firstName || user.email}! 👋
                </p>
                <p className="text-muted-foreground">
                    To start using Marco, you need to create an organization for your company or team.
                </p>
            </div>

            <div className="max-w-2xl mx-auto grid gap-8">
                {/* Create Organization - Main Action */}
                {!showCreateForm && (
                    <Card className="relative overflow-hidden border-2 hover:border-primary/50 transition-colors">
                        <CardHeader className="text-center">
                            <div className="mx-auto mb-4 p-3 bg-primary/10 rounded-full w-fit">
                                <Building2 className="h-8 w-8 text-primary" />
                            </div>
                            <CardTitle className="text-2xl">Create Your Organization</CardTitle>
                            <CardDescription className="text-lg">
                                Start fresh by creating a new organization for your company or team
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="text-center">
                            <ul className="text-sm text-muted-foreground mb-6 space-y-2">
                                <li>• You&apos;ll be the organization admin</li>
                                <li>• Invite team members later</li>
                                <li>• Full control over settings and job postings</li>
                            </ul>
                            <Button
                                onClick={() => setShowCreateForm(true)}
                                className="w-full"
                                size="lg"
                            >
                                Create New Organization
                            </Button>
                        </CardContent>
                    </Card>
                )}

                {/* Expandable Organization Creation Form */}
                {showCreateForm && (
                    <Card className="border-primary/20 bg-primary/5">
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle className="flex items-center gap-2">
                                    <Building2 className="h-5 w-5" />
                                    Create Your Organization
                                </CardTitle>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                        setShowCreateForm(false);
                                        setFormData({ name: "", slug: "", plan: "basic" });
                                    }}
                                    className="h-8 w-8 p-0 hover:bg-muted"
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            </div>
                            <CardDescription>
                                Set up your organization and choose your plan
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleCreateOrganization} className="space-y-6">
                                {/* Organization Details */}
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="name">Organization Name *</Label>
                                        <Input
                                            id="name"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            placeholder="Enter your organization name"
                                            required
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="slug">Job Board URL *</Label>
                                        <div className="flex items-center space-x-2">
                                            <span className="text-sm text-muted-foreground">marco.com/jobs/</span>
                                            <Input
                                                id="slug"
                                                value={formData.slug}
                                                onChange={(e) => {
                                                    // Only allow lowercase letters, numbers, and hyphens
                                                    const slug = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
                                                    setFormData({ ...formData, slug });
                                                }}
                                                placeholder="your-organization"
                                                required
                                                className="flex-1"
                                            />
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            This will be your public job board URL. Only lowercase letters, numbers, and hyphens allowed.
                                        </p>
                                    </div>
                                </div>

                                {/* Pricing Plans */}
                                <div className="space-y-4">
                                    <Label className="text-base font-medium">Choose Your Plan</Label>
                                    <div className="grid md:grid-cols-2 gap-4">
                                        {/* Basic Plan */}
                                        <Card
                                            className={`cursor-pointer transition-all ${formData.plan === 'basic'
                                                ? 'border-primary bg-primary/5'
                                                : 'border-border hover:border-primary/50'
                                                }`}
                                            onClick={() => setFormData({ ...formData, plan: 'basic' })}
                                        >
                                            <CardContent className="p-4">
                                                <div className="flex items-center justify-between mb-2">
                                                    <h3 className="font-semibold">Basic Plan</h3>
                                                    <div className="text-right">
                                                        <div className="text-2xl font-bold">$10<span className="text-sm font-normal">/month</span></div>
                                                        <div className="text-xs text-muted-foreground">2 weeks free</div>
                                                    </div>
                                                </div>
                                                <ul className="text-sm text-muted-foreground space-y-1">
                                                    <li>• Job board & application tracking</li>
                                                </ul>
                                            </CardContent>
                                        </Card>

                                        {/* Pro Plan */}
                                        <Card
                                            className={`cursor-pointer transition-all ${formData.plan === 'pro'
                                                ? 'border-primary bg-primary/5'
                                                : 'border-border hover:border-primary/50'
                                                }`}
                                            onClick={() => setFormData({ ...formData, plan: 'pro' })}
                                        >
                                            <CardContent className="p-4">
                                                <div className="flex items-center justify-between mb-2">
                                                    <h3 className="font-semibold">Pro Plan</h3>
                                                    <div className="text-right">
                                                        <div className="text-2xl font-bold">$50<span className="text-sm font-normal">/month</span></div>
                                                        <div className="text-xs text-muted-foreground">2 weeks free</div>
                                                    </div>
                                                </div>
                                                <ul className="text-sm text-muted-foreground space-y-1">
                                                    <li>• Everything in Basic + AI features</li>
                                                </ul>
                                            </CardContent>
                                        </Card>
                                    </div>
                                </div>

                                {/* Form Actions */}
                                <div className="pt-4 border-t">
                                    <Button
                                        type="submit"
                                        disabled={isCreating || !formData.name.trim() || !formData.slug.trim()}
                                        className="w-full"
                                        size="lg"
                                    >
                                        {isCreating ? "Creating..." : `Create Organization - ${formData.plan === 'basic' ? '$10' : '$50'}/month`}
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {/* Join Organization - Informational */}
                <Alert className="border-muted">
                    <Users className="h-4 w-4" />
                    <AlertDescription className="text-sm">
                        <strong>Already part of a team?</strong> If you&apos;re supposed to join an existing organization,
                        ask your team admin to send you an invitation to their Marco workspace.
                        Check your email for any pending invitations.
                    </AlertDescription>
                </Alert>
            </div>
        </div>
    );
}