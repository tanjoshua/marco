import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OrganizationLocation } from "@/lib/types/database";
import LocationsContent from "./content";
import OrganizationTabs from "../tabs";

export default async function LocationsPage() {
    const supabase = await createClient();

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
        redirect("/login");
    }

    // Get user's organization
    const { data: userOrgData } = await supabase
        .from('users_organizations')
        .select('organization_id')
        .eq('user_id', user.id)
        .single();

    if (!userOrgData?.organization_id) {
        redirect("/dashboard/settings");
    }

    // Get organization details
    const { data: orgData, error: orgError } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', userOrgData.organization_id)
        .single();

    if (orgError || !orgData) {
        redirect("/dashboard/settings");
    }

    // Fetch locations
    const { data: locations, error: locationsError } = await supabase
        .from('organization_locations')
        .select('*')
        .eq('organization_id', orgData.id)
        .order('name');

    if (locationsError) {
        console.error("Error fetching locations:", locationsError);
    }

    return (
        <OrganizationTabs organization={orgData} activeTab="locations">
            <LocationsContent
                organization={orgData}
                initialLocations={locations || []}
            />
        </OrganizationTabs>
    );
} 