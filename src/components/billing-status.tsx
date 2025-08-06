"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { createCheckoutSession } from '@/lib/actions/organization-actions';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle, Clock } from 'lucide-react';

interface BillingStatusProps {
    organizationId: string;
    hasActiveSubscription?: boolean;
    isTrialActive?: boolean;
    trialEndsAt?: Date;
    currentPlan?: 'basic' | 'pro';
    showUpgradeOptions?: boolean;
}

export default function BillingStatus({
    organizationId,
    hasActiveSubscription = false,
    isTrialActive = false,
    trialEndsAt,
    currentPlan = 'basic',
    showUpgradeOptions = true
}: BillingStatusProps) {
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

    // Calculate days remaining in trial
    const trialDaysRemaining = trialEndsAt
        ? Math.ceil((trialEndsAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        : 0;

    if (hasActiveSubscription) {
        return (
            <Card className="border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950">
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                            <CardTitle className="text-emerald-800 dark:text-emerald-200">Active Subscription</CardTitle>
                        </div>
                        <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                            {currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)} Plan
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-emerald-700 dark:text-emerald-300">
                        Your {currentPlan} plan is active and all features are available.
                    </p>
                    {showUpgradeOptions && currentPlan === 'basic' && (
                        <Button
                            onClick={() => handleStartCheckout('pro')}
                            disabled={isCreatingCheckout}
                            className="mt-3"
                            size="sm"
                        >
                            {isCreatingCheckout ? 'Loading...' : 'Upgrade to Pro'}
                        </Button>
                    )}
                </CardContent>
            </Card>
        );
    }

    if (isTrialActive && trialDaysRemaining > 0) {
        return (
            <Card className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950">
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                            <CardTitle className="text-blue-800 dark:text-blue-200">
                                {currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)} Plan Trial
                            </CardTitle>
                        </div>
                        <Badge variant="secondary" className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                            {trialDaysRemaining} days left
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent>
                                        <p className="text-sm text-blue-700 dark:text-blue-300">
                        You&apos;re currently on a free trial of the {currentPlan} plan. 
                        Your subscription will automatically start after the trial period ends on{' '}
                        {trialEndsAt?.toLocaleDateString('en-US', { 
                            weekday: 'long', 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric' 
                        })}.
                    </p>
                    <div className="mt-4 p-3 bg-background rounded-lg border">
                        <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium">{currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)} Plan</h4>
                            <span className="text-lg font-bold">
                                ${currentPlan === 'basic' ? '10' : '50'}
                                <span className="text-sm font-normal">/month</span>
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {currentPlan === 'basic'
                                ? 'Job board & application tracking'
                                : 'Everything in Basic + AI features'}
                        </p>
                    </div>
                    {showUpgradeOptions && currentPlan === 'basic' && (
                        <div className="mt-3">
                            <p className="text-xs text-blue-600 dark:text-blue-400 mb-2">
                                Want more features? You can upgrade to Pro anytime.
                            </p>
                            <Button
                                onClick={() => handleStartCheckout('pro')}
                                disabled={isCreatingCheckout}
                                size="sm"
                                variant="outline"
                                className="border-blue-300 text-blue-700 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-300 dark:hover:bg-blue-900"
                            >
                                {isCreatingCheckout ? 'Loading...' : 'Upgrade to Pro'}
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        );
    }

    // No active subscription and trial expired/cancelled
    return (
        <Alert className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertDescription className="text-amber-800 dark:text-amber-200">
                <div className="flex items-center justify-between w-full">
                    <div>
                        <strong>Complete your subscription setup</strong>
                        <p className="text-sm mt-1 text-amber-700 dark:text-amber-300">Choose a plan to access all features and continue using Marco.</p>
                    </div>
                    <div className="flex gap-2 ml-4">
                        <Button
                            onClick={() => handleStartCheckout('basic')}
                            disabled={isCreatingCheckout}
                            size="sm"
                            variant="outline"
                            className="border-amber-300 text-amber-700 hover:bg-amber-100 dark:border-amber-600 dark:text-amber-300 dark:hover:bg-amber-900"
                        >
                            Basic - $10/mo
                        </Button>
                        <Button
                            onClick={() => handleStartCheckout('pro')}
                            disabled={isCreatingCheckout}
                            size="sm"
                            className="bg-amber-600 hover:bg-amber-700 dark:bg-amber-700 dark:hover:bg-amber-800"
                        >
                            Pro - $50/mo
                        </Button>
                    </div>
                </div>
            </AlertDescription>
        </Alert>
    );
}