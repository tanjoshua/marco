import { getOrganizationJobs, getOrganizationBySlug } from "@/lib/services/job-service"

import { Card, CardHeader, CardTitle } from "@/components/ui/card"
import { MarcoFooter } from "@/components/marco-footer"
import { Building2, Clock, MapPin } from "lucide-react"
import Link from "next/link"

interface JobsPageProps {
    params: Promise<{ org: string }>
}

export default async function JobsPage({ params }: JobsPageProps) {
    // Await the params object to handle it asynchronously
    const { org } = await params
    const [jobs, organization] = await Promise.all([
        getOrganizationJobs(org),
        getOrganizationBySlug(org)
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
            <header className="bg-white border-b shadow-sm">
                <div className="container px-4 py-6">
                    <div className="max-w-3xl mx-auto">
                        <h1 className="text-3xl font-bold">{organization.name}</h1>
                        <p className="text-muted-foreground">Careers</p>
                    </div>
                </div>
            </header>

            <main className="flex-grow container px-4 py-8">
                <div className="max-w-3xl mx-auto">
                    <h2 className="text-2xl font-bold mb-8">Open Positions</h2>

                    <div className="space-y-6">
                        {publishedJobs.length === 0 ? (
                            <div className="text-center py-10 text-muted-foreground">No open positions found.</div>
                        ) : (
                            publishedJobs.map((job) => (
                                <Link key={job.id} href={`/jobs/${org}/${job.id}`}>
                                    <Card className="hover:bg-accent/50 transition-colors">
                                        <CardHeader>
                                            <div className="flex items-start justify-between">
                                                <div className="space-y-2">
                                                    <CardTitle className="text-xl">{job.title}</CardTitle>
                                                    <div className="flex items-center gap-4 text-sm text-gray-600">
                                                        <div className="flex items-center gap-1">
                                                            <MapPin className="w-4 h-4" />
                                                            {job.location}
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            <Building2 className="w-4 h-4" />
                                                            {job.department}
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            <Clock className="w-4 h-4" />
                                                            {job.job_type}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </CardHeader>
                                    </Card>
                                </Link>
                            ))
                        )}

                    </div>
                </div>
            </main>

            <MarcoFooter />
        </div>
    )
}
