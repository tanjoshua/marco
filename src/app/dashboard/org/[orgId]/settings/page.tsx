import { redirect } from "next/navigation";

export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
    const { orgId } = await params;
    // Redirect to locations tab by default
    redirect(`/dashboard/org/${orgId}/settings/locations`);
} 