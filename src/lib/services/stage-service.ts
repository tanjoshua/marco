import { db } from '@/lib/db'
import { organizationStageTemplates } from '@/lib/db/schema/misc'
import { eq, desc } from 'drizzle-orm'

export interface JobStage {
  name: string;
  description: string;
  order: number;
  aiRecommendationAutorun?: boolean;
  aiRecommendationSystemPrompt?: string;
}

export interface StageTemplate {
  id: string;
  organizationId: string;
  name: string;
  description: string | null;
  stages: JobStage[];
  isSystemDefault: boolean | null;
  createdAt: Date | null;
}

export async function getOrganizationStageTemplates(organizationId: string): Promise<StageTemplate[]> {
  try {
    const templatesData = await db
      .select()
      .from(organizationStageTemplates)
      .where(eq(organizationStageTemplates.organizationId, organizationId))
      .orderBy(desc(organizationStageTemplates.isSystemDefault), desc(organizationStageTemplates.createdAt))

    const formattedTemplates: StageTemplate[] = templatesData.map((template) => ({
      id: template.id,
      organizationId: template.organizationId,
      name: template.name,
      description: template.description,
      stages: Array.isArray(template.stages) ? template.stages as JobStage[] : [],
      isSystemDefault: template.isSystemDefault,
      createdAt: template.createdAt
    }));

    return formattedTemplates;
  } catch (error) {
    console.error("Error fetching stage templates:", error);
    return [];
  }
}

export async function createStageTemplate(
  organizationId: string,
  name: string, 
  description: string | null, 
  stages: JobStage[], 
  isSystemDefault: boolean = false
): Promise<StageTemplate | null> {
  try {
    const [newTemplate] = await db
      .insert(organizationStageTemplates)
      .values({
        organizationId,
        name,
        description,
        stages: stages,
        isSystemDefault,
      })
      .returning()

    if (!newTemplate) {
      return null;
    }

    return {
      id: newTemplate.id,
      organizationId: newTemplate.organizationId,
      name: newTemplate.name,
      description: newTemplate.description,
      stages: Array.isArray(newTemplate.stages) ? newTemplate.stages as JobStage[] : [],
      isSystemDefault: newTemplate.isSystemDefault,
      createdAt: newTemplate.createdAt
    };
  } catch (error) {
    console.error("Error creating stage template:", error);
    return null;
  }
}

export async function getStageTemplateById(id: string): Promise<StageTemplate | null> {
  try {
    const [template] = await db
      .select()
      .from(organizationStageTemplates)
      .where(eq(organizationStageTemplates.id, id))
      .limit(1)

    if (!template) {
      return null;
    }

    return {
      id: template.id,
      organizationId: template.organizationId,
      name: template.name,
      description: template.description,
      stages: Array.isArray(template.stages) ? template.stages as JobStage[] : [],
      isSystemDefault: template.isSystemDefault,
      createdAt: template.createdAt
    };
  } catch (error) {
    console.error("Error fetching stage template:", error);
    return null;
  }
} 