import { getOrganizationJobs } from "@/lib/services/job-service"

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge, Building2, CalendarIcon, Clock, MapPin, MapPinIcon } from "lucide-react"
import Link from "next/link"

interface JobsPageProps {
    params: Promise<{ org: string }>
}

export default async function JobsPage({ params }: JobsPageProps) {
    // Await the params object to handle it asynchronously
    const { org } = await params
    const jobs = await getOrganizationJobs(org)
    const publishedJobs = jobs.filter(job => job.status === 'published')

    return (
        <div className="min-h-screen bg-background">
            <main className="container px-4 py-8">
                <div className="max-w-3xl mx-auto">
                    <h1 className="text-3xl font-bold mb-2">Open Positions</h1>
                    <p className="text-muted-foreground mb-8">Find your next career opportunity with us</p>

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
        </div>
    )
}
