import { createClient } from "@/lib/supabase/server";

export interface UserData {
    email: string;
    organizationName: string | null;
    userId: string;
}

export async function getUserData(): Promise<UserData | null> {
    try {
        const supabase = await createClient();
        const { data: { user }, error } = await supabase.auth.getUser();

        if (error || !user) {
            return null;
        }

        // Get user's organization information
        const { data: userOrgData } = await supabase
            .from('users_organizations')
            .select(`
                organization_id,
                organizations (
                    name
                )
            `)
            .eq('user_id', user.id)
            .single();

        return {
            email: user.email || 'Unknown',
            organizationName: userOrgData?.organizations ? (userOrgData.organizations as unknown as { name: string }).name : null,
            userId: user.id
        };
    } catch (error) {
        console.error("Error fetching user data:", error);
        return null;
    }
}

export async function getCurrentUser() {
    try {
        const supabase = await createClient();
        const { data: { user }, error } = await supabase.auth.getUser();

        if (error || !user) {
            return null;
        }

        return user;
    } catch (error) {
        console.error("Error fetching current user:", error);
        return null;
    }
}

export async function getUserOrganization() {
    try {
        const supabase = await createClient();
        const { data: { user }, error } = await supabase.auth.getUser();

        if (error || !user) {
            return null;
        }

        // Get user's organization from the join table
        const { data: userOrgData } = await supabase
            .from('users_organizations')
            .select(`
                organization_id,
                organizations (
                    id,
                    name,
                    slug,
                    created_at
                )
            `)
            .eq('user_id', user.id)
            .single();

        return userOrgData?.organizations ? userOrgData.organizations as unknown : null;
    } catch (error) {
        console.error("Error fetching user organization:", error);
        return null;
    }
} 