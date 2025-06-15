import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OrganizationDepartment } from "@/lib/types/database";
import DepartmentsContent from "./content";
import OrganizationTabs from "../tabs";

export default async function DepartmentsPage() {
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

    // Fetch departments
    const { data: departments, error: departmentsError } = await supabase
        .from('organization_departments')
        .select('*')
        .eq('organization_id', orgData.id)
        .order('name');

    if (departmentsError) {
        console.error("Error fetching departments:", departmentsError);
    }

    return (
        <OrganizationTabs organization={orgData} activeTab="departments">
            <DepartmentsContent
                organization={orgData}
                initialDepartments={departments || []}
            />
        </OrganizationTabs>
    );
} 