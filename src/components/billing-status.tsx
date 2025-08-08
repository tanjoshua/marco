"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { createCheckoutSession } from '@/lib/actions/organization-actions';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle } from 'lucide-react';

interface BillingStatusProps {
    organizationId: string;
    hasActiveSubscription?: boolean;
    currentPlan?: 'basic' | 'pro';
    showUpgradeOptions?: boolean;
}

export default function BillingStatus({
    organizationId,
    hasActiveSubscription = false,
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

    // No active subscription - user needs to choose a plan
    return (
        <Alert className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertDescription className="text-amber-800 dark:text-amber-200">
                <div className="flex items-center justify-between w-full">
                    <div>
                        <strong>Subscribe to get started</strong>
                        <p className="text-sm mt-1 text-amber-700 dark:text-amber-300">Choose a plan to access all features. Use a promo code for your first month free!</p>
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