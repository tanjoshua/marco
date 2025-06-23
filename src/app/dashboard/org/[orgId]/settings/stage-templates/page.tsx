import { workos } from "@/lib/workos";
import { getOrganizationStageTemplates } from "@/lib/services/stage-service";
import StageTemplatesContent from "./content";
import OrganizationTabs from "../tabs";

export default async function StageTemplatesPage({ params }: { params: Promise<{ orgId: string }> }) {
    const { orgId } = await params;

    const organization = await workos.organizations.getOrganization(orgId);
    const stageTemplates = await getOrganizationStageTemplates(orgId);

    return (
        <OrganizationTabs organization={organization} activeTab="stage-templates">
            <StageTemplatesContent organization={organization} initialStageTemplates={stageTemplates} />
        </OrganizationTabs>
    );
} 