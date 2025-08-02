"use client";

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';

export default function CheckoutStatusHandler() {
    const searchParams = useSearchParams();

    useEffect(() => {
        const setup = searchParams?.get('setup');
        const plan = searchParams?.get('plan');

        if (setup === 'success') {
            toast.success('Subscription activated!', {
                description: 'Welcome to Marco! Your subscription is now active.',
            });
        } else if (setup === 'cancelled') {
            toast.info('Payment cancelled', {
                description: plan
                    ? `No worries! You can complete your ${plan} plan setup anytime below.`
                    : 'No worries! You can complete your subscription setup anytime.',
            });
        }
    }, [searchParams]);

    return null; // This component only handles side effects
}