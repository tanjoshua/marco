"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { createCustomerPortalSession } from '@/lib/actions/organization-actions';
import { toast } from 'sonner';

interface BillingPortalButtonProps {
    organizationId: string;
}

export default function BillingPortalButton({ organizationId }: BillingPortalButtonProps) {
    const [isLoading, setIsLoading] = useState(false);

    const handleOpenPortal = async () => {
        setIsLoading(true);

        try {
            const result = await createCustomerPortalSession(organizationId);

            if (result.success && result.portalUrl) {
                // Redirect to Stripe Customer Portal
                window.location.href = result.portalUrl;
            } else {
                toast.error('Error', {
                    description: result.error || 'Failed to open billing portal'
                });
            }
        } catch (error) {
            console.error('Portal error:', error);
            toast.error('An unexpected error occurred');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Button
            onClick={handleOpenPortal}
            disabled={isLoading}
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
        >
            {isLoading ? 'Loading...' : 'Manage Billing'}
        </Button>
    );
}