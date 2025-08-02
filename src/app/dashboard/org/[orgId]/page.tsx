
import { workos } from "@/lib/workos";
import { withAuth } from "@workos-inc/authkit-nextjs";
import BillingStatus from "@/components/billing-status";
import CheckoutStatusHandler from "@/components/checkout-status-handler";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Building2, Users, Briefcase, FileText, Plus } from "lucide-react";
import Link from "next/link";
import { getUserPlan, getStripeSubscriptionStatus } from "@/lib/stripe";

export default async function OrganizationDashboard({ params }: { params: Promise<{ orgId: string }> }) {
    const { orgId } = await params;

    // Get organization and user info
    const [organization, userInfo] = await Promise.all([
        workos.organizations.getOrganization(orgId),
        withAuth({ ensureSignedIn: true })
    ]);

    if (!organization) {
        return <div>Organization not found</div>;
    }

    // Get subscription status from Stripe if available
    let stripeStatus = null;
    if (organization.stripeCustomerId) {
        stripeStatus = await getStripeSubscriptionStatus(organization.stripeCustomerId);
    }

    // Combine WorkOS entitlements with Stripe subscription status
    const entitlements = userInfo.entitlements || [];
    const userPlan = getUserPlan(entitlements);
    const hasActiveSubscription = userPlan !== 'unpaid';

    // Use Stripe data for trial status if available, otherwise fall back to entitlements
    const isTrialActive = stripeStatus?.isTrialActive || false;
    const trialEndsAt = stripeStatus?.trialEndsAt;

    // Payment status logic:
    const hasStripeCustomer = !!organization.stripeCustomerId;
    const needsPayment = hasStripeCustomer && !hasActiveSubscription && !isTrialActive;

    return (
        <div className="space-y-6">
            <CheckoutStatusHandler />

            {/* Page Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                    <p className="text-muted-foreground">
                        Welcome back to {organization.name}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="flex items-center gap-1">
                        <Building2 className="h-3 w-3" />
                        {organization.externalId || 'Organization'}
                    </Badge>
                </div>
            </div>

            {/* Debug info for development */}
            {process.env.NODE_ENV === 'development' && (
                <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950">
                    <CardHeader>
                        <CardTitle className="text-sm text-amber-800 dark:text-amber-200">Debug Info (Dev Only)</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm text-amber-700 dark:text-amber-300">
                        <p><strong>Entitlements:</strong> {entitlements.length > 0 ? entitlements.join(', ') : 'None'}</p>
                        <p><strong>Has Active Subscription:</strong> {hasActiveSubscription ? 'Yes' : 'No'}</p>
                        <p><strong>Has Stripe Customer:</strong> {hasStripeCustomer ? 'Yes' : 'No'}</p>
                        <p><strong>Stripe Status:</strong> {stripeStatus?.status || 'N/A'}</p>
                        <p><strong>Is Trial Active:</strong> {isTrialActive ? 'Yes' : 'No'}</p>
                        {trialEndsAt && <p><strong>Trial Ends:</strong> {trialEndsAt.toLocaleDateString()}</p>}
                        <p><strong>Needs Payment:</strong> {needsPayment ? 'Yes' : 'No'}</p>
                        <p><strong>Current Plan:</strong> {userPlan}</p>
                    </CardContent>
                </Card>
            )}

            {/* Billing Status - Show for trial active or payment needed */}
            {(needsPayment || isTrialActive) && (
                <BillingStatus
                    organizationId={orgId}
                    hasActiveSubscription={hasActiveSubscription}
                    isTrialActive={isTrialActive}
                    trialEndsAt={trialEndsAt || undefined}
                    currentPlan={userPlan === 'unpaid' ? 'basic' : userPlan}
                    showUpgradeOptions={true}
                />
            )}

            {/* Quick Actions */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Post New Job</CardTitle>
                        <Briefcase className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-muted-foreground mb-3">
                            Create and publish a new job opening
                        </p>
                        <Button asChild size="sm" className="w-full">
                            <Link href={`/dashboard/org/${orgId}/jobs/new`}>
                                <Plus className="h-4 w-4 mr-1" />
                                Create Job
                            </Link>
                        </Button>
                    </CardContent>
                </Card>

                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">View Jobs</CardTitle>
                        <FileText className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-muted-foreground mb-3">
                            Manage all your job postings
                        </p>
                        <Button asChild variant="outline" size="sm" className="w-full">
                            <Link href={`/dashboard/org/${orgId}/jobs`}>
                                View All Jobs
                            </Link>
                        </Button>
                    </CardContent>
                </Card>

                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Team Settings</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-muted-foreground mb-3">
                            Manage departments and locations
                        </p>
                        <Button asChild variant="outline" size="sm" className="w-full">
                            <Link href={`/dashboard/org/${orgId}/settings`}>
                                Settings
                            </Link>
                        </Button>
                    </CardContent>
                </Card>

                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Job Board</CardTitle>
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-muted-foreground mb-3">
                            Visit your public job board
                        </p>
                        <Button asChild variant="outline" size="sm" className="w-full">
                            <Link href={`/jobs/${organization.externalId || orgId}`} target="_blank">
                                View Public Board
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>

            {/* Recent Activity Overview */}
            <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Recent Activity</CardTitle>
                        <CardDescription>
                            Latest updates in your organization
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            <div className="flex items-center space-x-3">
                                <div className="h-2 w-2 bg-emerald-500 rounded-full"></div>
                                <p className="text-sm text-foreground">Organization created successfully</p>
                            </div>
                            <div className="flex items-center space-x-3">
                                <div className="h-2 w-2 bg-blue-500 rounded-full"></div>
                                <p className="text-sm text-foreground">Default hiring process configured</p>
                            </div>
                            {isTrialActive && (
                                <div className="flex items-center space-x-3">
                                    <div className="h-2 w-2 bg-blue-500 rounded-full"></div>
                                    <p className="text-sm text-foreground">Free trial active - {trialEndsAt ? Math.ceil((trialEndsAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : '14'} days remaining</p>
                                </div>
                            )}
                            {needsPayment && (
                                <div className="flex items-center space-x-3">
                                    <div className="h-2 w-2 bg-amber-500 rounded-full"></div>
                                    <p className="text-sm text-foreground">Complete subscription setup to unlock all features</p>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Getting Started</CardTitle>
                        <CardDescription>
                            Quick steps to get your hiring process running
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            <div className="flex items-center space-x-3">
                                <div className="h-2 w-2 bg-emerald-500 rounded-full"></div>
                                <p className="text-sm text-foreground">✓ Organization setup complete</p>
                            </div>
                            <div className="flex items-center space-x-3">
                                <div className={`h-2 w-2 rounded-full ${hasActiveSubscription ? 'bg-emerald-500' :
                                    isTrialActive ? 'bg-blue-500' :
                                        'bg-muted'
                                    }`}></div>
                                <p className={`text-sm ${(hasActiveSubscription || isTrialActive) ? 'text-foreground' : 'text-muted-foreground'}`}>
                                    {hasActiveSubscription ? '✓ Subscription active' :
                                        isTrialActive ? '✓ Free trial active' :
                                            'Complete subscription setup'}
                                </p>
                            </div>
                            <div className="flex items-center space-x-3">
                                <div className="h-2 w-2 bg-muted rounded-full"></div>
                                <p className="text-sm text-muted-foreground">Post your first job</p>
                            </div>
                            <div className="flex items-center space-x-3">
                                <div className="h-2 w-2 bg-muted rounded-full"></div>
                                <p className="text-sm text-muted-foreground">Share your job board link</p>
                            </div>
                            <div className="flex items-center space-x-3">
                                <div className="h-2 w-2 bg-muted rounded-full"></div>
                                <p className="text-sm text-muted-foreground">Review applications</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}