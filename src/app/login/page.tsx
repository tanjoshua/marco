import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import LoginForm from './login-form';

export default async function LoginPage() {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    // If user is already authenticated, redirect to dashboard
    if (user) {
        redirect('/dashboard');
    }

    // If not authenticated, show the login form
    return <LoginForm />;
}
