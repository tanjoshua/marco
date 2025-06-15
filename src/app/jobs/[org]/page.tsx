import { getOrganizationJobs } from "@/lib/services/job-service"

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CalendarIcon, MapPinIcon } from "lucide-react"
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
                                <Card key={job.id}>
                                    <CardHeader>
                                        <CardTitle>{job.title}</CardTitle>
                                        <CardDescription>{job.location || 'Remote'}</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-4">
                                            {job.location && (
                                                <div className="flex items-center">
                                                    <MapPinIcon className="h-4 w-4 mr-1" />
                                                    <span>{job.location}</span>
                                                </div>
                                            )}
                                            {job.created_at && (
                                                <div className="flex items-center">
                                                    <CalendarIcon className="h-4 w-4 mr-1" />
                                                    <span>Posted {new Date(job.created_at).toLocaleDateString()}</span>
                                                </div>
                                            )}
                                        </div>
                                        <p className="mb-4">{job.description}</p>
                                        <div>
                                            <h4 className="text-sm font-semibold mb-2">Type: <span className="font-normal">{job.job_type}</span></h4>
                                            {job.department && <div className="text-sm mb-2">Department: {job.department}</div>}
                                        </div>
                                    </CardContent>
                                    <CardFooter>
                                        <Button asChild>
                                            <Link href={`/jobs/${org}/${job.id}`}>View and Apply</Link>
                                        </Button>
                                    </CardFooter>
                                </Card>
                            ))
                        )}

                    </div>
                </div>
            </main>
        </div>
    )
}
