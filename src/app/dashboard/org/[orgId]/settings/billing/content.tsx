"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, CreditCard, AlertTriangle, Calendar, DollarSign, Clock } from "lucide-react";
import { Organization } from "@workos-inc/node";
import BillingPortalButton from "@/components/billing-portal-button";
import { createCheckoutSession } from "@/lib/actions/organization-actions";
import { toast } from "sonner";
import { useState } from "react";

interface BillingContentProps {
    organizationId: string;
    organization: Organization;
    hasActiveSubscription: boolean;
    isTrialActive?: boolean;
    trialEndsAt?: Date;
    currentPlan: 'basic' | 'pro';
    stripeStatus: any; // eslint-disable-line @typescript-eslint/no-explicit-any
}

export default function BillingContent({
    organizationId,
    organization,
    hasActiveSubscription,
    isTrialActive = false,
    trialEndsAt,
    currentPlan,
    stripeStatus
}: BillingContentProps) {
    const [isCreatingCheckout, setIsCreatingCheckout] = useState(false);

    const handleStartCheckout = async (plan: 'basic' | 'pro') => {
        setIsCreatingCheckout(true);

        try {
            const result = await createCheckoutSession(organizationId, plan);

            if (result.success && result.checkoutUrl) {
                toast.success('Redirecting to checkout...');
                window.location.href = result.checkoutUrl;
            } else {
                toast.error('Error', {
                    description: result.error || 'Failed to start checkout'
                });
            }
        } catch (error) {
            console.error('Checkout error:', error);
            toast.error('An unexpected error occurred');
        } finally {
            setIsCreatingCheckout(false);
        }
    };

    const hasStripeCustomer = !!organization.stripeCustomerId;
    const needsPayment = hasStripeCustomer && !hasActiveSubscription && !isTrialActive;

    // Calculate days remaining in trial
    const trialDaysRemaining = trialEndsAt
        ? Math.ceil((trialEndsAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        : 0;

    if (isTrialActive && trialDaysRemaining > 0) {
        return (
            <div className="space-y-6">
                {/* Trial Status */}
                <Card className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                                <CardTitle className="text-blue-800 dark:text-blue-200">
                                    Free Trial Active
                                </CardTitle>
                            </div>
                            <Badge variant="secondary" className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                {trialDaysRemaining} days left
                            </Badge>
                        </div>
                        <CardDescription className="text-blue-700 dark:text-blue-300">
                            You&apos;re currently on a free trial of the {currentPlan} plan. Your subscription will automatically start after the trial period.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <BillingPortalButton organizationId={organizationId} />
                            {currentPlan === 'basic' && (
                                <Button
                                    onClick={() => handleStartCheckout('pro')}
                                    disabled={isCreatingCheckout}
                                    size="sm"
                                    className="sm:w-auto"
                                >
                                    {isCreatingCheckout ? 'Loading...' : 'Upgrade to Pro'}
                                </Button>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Trial Plan Details */}
                <div className="grid gap-4 md:grid-cols-2">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Trial Plan</CardTitle>
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                ${currentPlan === 'basic' ? '10' : '50'}/month after trial
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Trial Ends</CardTitle>
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-blue-600">
                                {trialEndsAt?.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Billing starts automatically
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Trial Policy */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <CreditCard className="h-5 w-5" />
                            Trial Information
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3 text-sm text-muted-foreground">
                            <p>• Your {currentPlan} plan trial ends on {trialEndsAt?.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                            <p>• Billing will start automatically at ${currentPlan === 'basic' ? '10' : '50'}/month</p>
                            <p>• You can cancel anytime through the billing portal</p>
                            <p>• 14-day money-back guarantee after trial ends</p>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (hasActiveSubscription) {
        return (
            <div className="space-y-6">
                {/* Current Subscription */}
                <Card className="border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                                <CardTitle className="text-emerald-800 dark:text-emerald-200">
                                    Active Subscription
                                </CardTitle>
                            </div>
                            <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                                {currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)} Plan
                            </Badge>
                        </div>
                        <CardDescription className="text-emerald-700 dark:text-emerald-300">
                            Your subscription is active and all features are available.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <BillingPortalButton organizationId={organizationId} />
                            {currentPlan === 'basic' && (
                                <Button
                                    onClick={() => handleStartCheckout('pro')}
                                    disabled={isCreatingCheckout}
                                    size="sm"
                                    className="sm:w-auto"
                                >
                                    {isCreatingCheckout ? 'Loading...' : 'Upgrade to Pro'}
                                </Button>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Plan Details */}
                <div className="grid gap-4 md:grid-cols-2">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Current Plan</CardTitle>
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                ${currentPlan === 'basic' ? '10' : '50'}/month
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Billing Status</CardTitle>
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-emerald-600">Active</div>
                            <p className="text-xs text-muted-foreground">
                                {stripeStatus?.status === 'active' ? 'Subscription is current' : 'Good standing'}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Plan Features */}
                <Card>
                    <CardHeader>
                        <CardTitle>Plan Features</CardTitle>
                        <CardDescription>
                            Features included in your {currentPlan} plan
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            <div className="flex items-center gap-2">
                                <CheckCircle className="h-4 w-4 text-emerald-600" />
                                <span className="text-sm">Job board & application tracking</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <CheckCircle className="h-4 w-4 text-emerald-600" />
                                <span className="text-sm">Team collaboration</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <CheckCircle className="h-4 w-4 text-emerald-600" />
                                <span className="text-sm">Custom workflows</span>
                            </div>
                            {currentPlan === 'pro' && (
                                <div className="flex items-center gap-2">
                                    <CheckCircle className="h-4 w-4 text-emerald-600" />
                                    <span className="text-sm">AI-powered resume analysis</span>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (needsPayment || !hasStripeCustomer) {
        return (
            <div className="space-y-6">
                <Alert className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950">
                    <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    <AlertDescription className="text-amber-800 dark:text-amber-200">
                        <div>
                            <strong>Complete your subscription setup</strong>
                            <p className="text-sm mt-1 text-amber-700 dark:text-amber-300">
                                Choose a plan to access all features and continue using Marco.
                            </p>
                        </div>
                    </AlertDescription>
                </Alert>

                {/* Plan Selection */}
                <div className="grid gap-6 md:grid-cols-2">
                    <Card className="relative">
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle>Basic Plan</CardTitle>
                                <div className="text-right">
                                    <div className="text-2xl font-bold">$10</div>
                                    <div className="text-sm text-muted-foreground">/month</div>
                                </div>
                            </div>
                            <CardDescription>
                                Perfect for small teams getting started
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2">
                                        <CheckCircle className="h-4 w-4 text-emerald-600" />
                                        <span className="text-sm">Job board & application tracking</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <CheckCircle className="h-4 w-4 text-emerald-600" />
                                        <span className="text-sm">Team collaboration</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <CheckCircle className="h-4 w-4 text-emerald-600" />
                                        <span className="text-sm">Custom workflows</span>
                                    </div>
                                </div>
                                <Button
                                    onClick={() => handleStartCheckout('basic')}
                                    disabled={isCreatingCheckout}
                                    className="w-full"
                                    variant="outline"
                                >
                                    {isCreatingCheckout ? 'Loading...' : 'Choose Basic'}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="relative border-primary">
                        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                            <Badge className="bg-primary text-primary-foreground">Popular</Badge>
                        </div>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle>Pro Plan</CardTitle>
                                <div className="text-right">
                                    <div className="text-2xl font-bold">$50</div>
                                    <div className="text-sm text-muted-foreground">/month</div>
                                </div>
                            </div>
                            <CardDescription>
                                Everything in Basic plus AI-powered features
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2">
                                        <CheckCircle className="h-4 w-4 text-emerald-600" />
                                        <span className="text-sm">Everything in Basic</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <CheckCircle className="h-4 w-4 text-emerald-600" />
                                        <span className="text-sm">AI-powered resume analysis</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <CheckCircle className="h-4 w-4 text-emerald-600" />
                                        <span className="text-sm">Smart candidate recommendations</span>
                                    </div>
                                </div>
                                <Button
                                    onClick={() => handleStartCheckout('pro')}
                                    disabled={isCreatingCheckout}
                                    className="w-full"
                                >
                                    {isCreatingCheckout ? 'Loading...' : 'Choose Pro'}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Policy Information */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <CreditCard className="h-5 w-5" />
                            Billing Information
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3 text-sm text-muted-foreground">
                            <p>• 14-day money-back guarantee - cancel anytime within 14 days for a full refund</p>
                            <p>• Secure payments processed by Stripe</p>
                            <p>• Update or cancel your subscription anytime</p>
                            <p>• All plans include email support</p>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return null;
}