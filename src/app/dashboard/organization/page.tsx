import { redirect } from "next/navigation";

export default async function OrganizationPage() {
    // Redirect to locations tab by default
    redirect("/dashboard/organization/locations");
} 