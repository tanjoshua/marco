import { getOrganizationJobs } from "@/lib/services/job-service"
import { MarcoFooter } from "@/components/marco-footer"
import { JobListings } from "./job-listings"
import { workos } from "@/lib/workos"

interface JobsPageProps {
    params: Promise<{ orgId: string }>
}

export default async function JobsPage({ params }: JobsPageProps) {
    // Await the params object to handle it asynchronously
    const { orgId } = await params
    const [jobs, organization] = await Promise.all([
        getOrganizationJobs(orgId),
        workos.organizations.getOrganization(orgId)
    ]);
    const publishedJobs = jobs.filter(job => job.status === 'published')

    if (!organization) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-2xl font-bold mb-2">Organization not found</h1>
                    <p className="text-muted-foreground">The organization you&apos;re looking for doesn&apos;t exist.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background flex flex-col">
            <header className="bg-background border-b shadow-sm">
                <div className="container px-4 py-6">
                    <div className="max-w-3xl mx-auto">
                        <h1 className="text-3xl font-bold">{organization.name}</h1>
                        <p className="text-muted-foreground">Careers</p>
                    </div>
                </div>
            </header>

            <main className="flex-grow container px-4 py-8">
                <div className="max-w-3xl mx-auto">
                    <JobListings jobs={publishedJobs} orgId={orgId} />
                </div>
            </main>

            <MarcoFooter />
        </div>
    )
}
