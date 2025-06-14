import { createClient } from "@/lib/supabase/server";
import { Organization, Profile } from "@/lib/types/database";

export async function getOrganization(organizationId: string): Promise<Organization | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('organizations')
    .select('*')
    .eq('id', organizationId)
    .single();
  
  if (error || !data) {
    console.error("Error fetching organization:", error);
    return null;
  }
  
  return data as Organization;
}

export async function getUserProfile(userId: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  
  if (error || !data) {
    console.error("Error fetching user profile:", error);
    return null;
  }
  
  return data as Profile;
}

export async function updateUserOrganization(userId: string, organizationId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase
    .from('profiles')
    .update({ organization_id: organizationId })
    .eq('id', userId);
  
  if (error) {
    console.error("Error updating user organization:", error);
    return false;
  }
  
  return true;
}

export async function createOrganization(name: string, description?: string, websiteUrl?: string): Promise<Organization | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('organizations')
    .insert([{ 
      name, 
      description, 
      website_url: websiteUrl 
    }])
    .select()
    .single();
  
  if (error || !data) {
    console.error("Error creating organization:", error);
    return null;
  }
  
  return data as Organization;
}

export async function getUserOrganization(userId: string): Promise<Organization | null> {
  const supabase = await createClient();
  
  // First get the user profile to find the organization_id
  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .select('organization_id')
    .eq('id', userId)
    .single();
  
  if (profileError || !profileData || !profileData.organization_id) {
    console.error("Error fetching user profile or no organization linked:", profileError);
    return null;
  }
  
  // Then get the organization details
  const { data: orgData, error: orgError } = await supabase
    .from('organizations')
    .select('*')
    .eq('id', profileData.organization_id)
    .single();
  
  if (orgError || !orgData) {
    console.error("Error fetching organization:", orgError);
    return null;
  }
  
  return orgData as Organization;
}
