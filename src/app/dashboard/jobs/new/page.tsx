import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getStageTemplates } from "@/lib/services/stage-service";
import NewJobClient from "./client";

export default async function NewJobPage() {
  const supabase = await createClient();

  // Get current user
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login");
  }

  // Get user's organization from the join table
  const { data: userOrgData } = await supabase
    .from('users_organizations')
    .select('organization_id')
    .eq('user_id', user.id)
    .single();

  if (!userOrgData?.organization_id) {
    // User doesn't have an organization yet
    redirect("/dashboard/settings");
  }

  // Get organization details and other data in parallel
  const [orgResult, locationsResult, departmentsResult, templates] = await Promise.all([
    supabase
      .from('organizations')
      .select('*')
      .eq('id', userOrgData.organization_id)
      .single(),
    supabase
      .from('organization_locations')
      .select('*')
      .eq('organization_id', userOrgData.organization_id)
      .order('name'),
    supabase
      .from('organization_departments')
      .select('*')
      .eq('organization_id', userOrgData.organization_id)
      .order('name'),
    getStageTemplates()
  ]);

  if (orgResult.error || !orgResult.data) {
    redirect("/dashboard/settings");
  }

  return (
    <NewJobClient
      organization={orgResult.data}
      locations={locationsResult.data || []}
      departments={departmentsResult.data || []}
      templates={templates}
    />
  );
}
