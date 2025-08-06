
import { workos } from "@/lib/workos";
import { withAuth } from "@workos-inc/authkit-nextjs";
import BillingStatus from "@/components/billing-status";
import CheckoutStatusHandler from "@/components/checkout-status-handler";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Building2, BriefcaseBusiness, Globe, Plus } from "lucide-react";
import Link from "next/link";
import { getStripeSubscriptionStatus } from "@/lib/stripe";
import { getOrganizationLocations, getOrganizationDepartments } from "@/lib/services/organization-service";
import { getOrganizationJobs } from "@/lib/services/job-service";
import { getUserAccess } from "@/lib/services/access-control-service";

export default async function OrganizationDashboard({ params }: { params: Promise<{ orgId: string }> }) {
    const { orgId } = await params;

    // Get organization and user info
    const [organization, userInfo, departments, locations, jobs, userAccess] = await Promise.all([
        workos.organizations.getOrganization(orgId),
        withAuth({ ensureSignedIn: true }),
        getOrganizationDepartments(orgId),
        getOrganizationLocations(orgId),
        getOrganizationJobs(orgId),
        getUserAccess(orgId)
    ]);

    if (!organization) {
        return <div>Organization not found</div>;
    }

    // Get subscription status from Stripe if available (for debug info)
    let stripeStatus = null;
    if (organization.stripeCustomerId) {
        stripeStatus = await getStripeSubscriptionStatus(organization.stripeCustomerId);
    }

    // Use access control service results
    const hasActiveSubscription = userAccess.hasAccess && !userAccess.isTrialActive;
    const isTrialActive = userAccess.isTrialActive;
    const trialEndsAt = userAccess.trialEndsAt;
    const currentPlan = userAccess.plan || 'basic';

    // Payment status logic:
    const hasStripeCustomer = !!organization.stripeCustomerId;
    const needsPayment = hasStripeCustomer && !userAccess.hasAccess;

    // Organization setup completion checks
    const hasLocations = locations.length > 0;
    const hasDepartments = departments.length > 0;
    const hasJobs = jobs.length > 0;
    const isOrgSetupComplete = hasLocations && hasDepartments;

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
                        <p><strong>Entitlements:</strong> {(userInfo.entitlements?.length || 0) > 0 ? userInfo.entitlements!.join(', ') : 'None'}</p>
                        <p><strong>Has Active Subscription:</strong> {hasActiveSubscription ? 'Yes' : 'No'}</p>
                        <p><strong>Has Stripe Customer:</strong> {hasStripeCustomer ? 'Yes' : 'No'}</p>
                        <p><strong>Stripe Status:</strong> {stripeStatus?.status || 'N/A'}</p>
                        <p><strong>Is Trial Active:</strong> {isTrialActive ? 'Yes' : 'No'}</p>
                        {trialEndsAt && <p><strong>Trial Ends:</strong> {trialEndsAt.toLocaleDateString()}</p>}
                        <p><strong>Needs Payment:</strong> {needsPayment ? 'Yes' : 'No'}</p>
                        <p><strong>Current Plan:</strong> {currentPlan}</p>
                        <p><strong>Access Source:</strong> {userAccess.source}</p>
                        <hr className="my-2" />
                        <p><strong>Departments:</strong> {departments.length}</p>
                        <p><strong>Locations:</strong> {locations.length}</p>
                        <p><strong>Jobs:</strong> {jobs.length}</p>
                        <p><strong>Org Setup Complete:</strong> {isOrgSetupComplete ? 'Yes' : 'No'}</p>
                    </CardContent>
                </Card>
            )}

            {/* Billing Status - Show for trial active or payment needed */}
            {(needsPayment || isTrialActive) && (
                <BillingStatus
                    organizationId={orgId}
                    hasActiveSubscription={hasActiveSubscription}
                    isTrialActive={isTrialActive}
                    trialEndsAt={trialEndsAt}
                    currentPlan={currentPlan}
                    showUpgradeOptions={true}
                />
            )}

            {/* Quick Actions */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Jobs</CardTitle>
                        <BriefcaseBusiness className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-muted-foreground mb-3">
                            Manage all your job postings
                        </p>
                        <div className="space-y-2">
                            <Button asChild size="sm" className="w-full">
                                <Link href={`/dashboard/org/${orgId}/jobs/new`}>
                                    <Plus className="h-4 w-4 mr-1" />
                                    Create Job
                                </Link>
                            </Button>
                            <Button asChild variant="outline" size="sm" className="w-full">
                                <Link href={`/dashboard/org/${orgId}/jobs`}>
                                    View All Jobs
                                </Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Organization</CardTitle>
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-muted-foreground mb-3">
                            Manage departments and locations
                        </p>
                        <Button asChild variant="outline" size="sm" className="w-full">
                            <Link href={`/dashboard/org/${orgId}/settings`}>
                                Organization Settings
                            </Link>
                        </Button>
                    </CardContent>
                </Card>

                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Job Board</CardTitle>
                        <Globe className="h-4 w-4 text-muted-foreground" />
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

            {/* Getting Started */}
            <div className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Getting Started</CardTitle>
                        <CardDescription>
                            Quick steps to get your hiring process running
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                    <div className={`h-2 w-2 rounded-full ${hasActiveSubscription ? 'bg-emerald-500' :
                                        isTrialActive ? 'bg-blue-500' :
                                            'bg-muted'
                                        }`}></div>
                                    <p className={`text-sm ${(hasActiveSubscription || isTrialActive) ? 'text-foreground' : 'text-muted-foreground'}`}>
                                        {hasActiveSubscription ? '✓ Subscription active' :
                                            isTrialActive ? `✓ ${currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)} plan trial active` :
                                                'Complete subscription setup'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center space-x-3">
                                <div className={`h-2 w-2 rounded-full ${isOrgSetupComplete ? 'bg-emerald-500' : 'bg-muted'}`}></div>
                                {isOrgSetupComplete ? (
                                    <p className="text-sm text-foreground">✓ Organization setup complete</p>
                                ) : (
                                    <Link href={`/dashboard/org/${orgId}/settings`} className="text-sm text-muted-foreground hover:text-foreground hover:underline">
                                        Add departments and locations
                                    </Link>
                                )}
                            </div>

                            <div className="flex items-center space-x-3">
                                <div className={`h-2 w-2 rounded-full ${hasJobs ? 'bg-emerald-500' : 'bg-muted'}`}></div>
                                {hasJobs ? (
                                    <p className="text-sm text-foreground">✓ First job posted</p>
                                ) : (
                                    <Link href={`/dashboard/org/${orgId}/jobs/new`} className="text-sm text-muted-foreground hover:text-foreground hover:underline">
                                        Post your first job
                                    </Link>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}