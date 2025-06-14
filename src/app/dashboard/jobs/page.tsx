import { getJobsData } from "@/lib/services/job-service";
import { JobsClient } from "./jobs-client";
import { redirect } from "next/navigation";

export default async function JobsPage() {
    const { jobs, organization } = await getJobsData();

    // If no session, redirect to login (this should be handled by middleware but as backup)
    if (!jobs && !organization) {
        redirect("/login");
    }

    return <JobsClient initialJobs={jobs} organization={organization} />;
}
