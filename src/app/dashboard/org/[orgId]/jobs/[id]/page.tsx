import { redirect } from "next/navigation";

interface JobDetailPageProps {
  params: Promise<{ id: string, orgId: string }>;
}

export default async function JobDetailPage({ params }: JobDetailPageProps) {
  const { id, orgId } = await params;

  // Redirect to the applications page which has the tabs
  redirect(`/dashboard/org/${orgId}/jobs/${id}/applications`);
}
