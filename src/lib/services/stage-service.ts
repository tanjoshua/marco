import { createClient } from "@/lib/supabase/server";

export interface JobStage {
  name: string;
  description: string;
  order: number;
}

export interface StageTemplate {
  id: string;
  name: string;
  description: string | null;
  stages: JobStage[];
  is_system_default: boolean | null;
}

export async function getStageTemplates(): Promise<StageTemplate[]> {
  const supabase = await createClient();
  
  const { data: templatesData, error } = await supabase
    .from('stage_templates')
    .select('*')
    .order('is_system_default', { ascending: false });

  if (error) {
    console.error("Error fetching stage templates:", error);
    return [];
  }

  const formattedTemplates: StageTemplate[] = (templatesData || []).map((template: {
    id: string;
    name: string;
    description: string | null;
    stages: unknown;
    is_system_default: boolean | null;
  }) => ({
    id: template.id,
    name: template.name,
    description: template.description,
    stages: Array.isArray(template.stages) ? template.stages as JobStage[] : [],
    is_system_default: template.is_system_default
  }));

  return formattedTemplates;
} 