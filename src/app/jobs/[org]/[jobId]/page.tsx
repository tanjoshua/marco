import { getJob } from "@/lib/services/job-service"
import { Button } from "@/components/ui/button"
import { MarcoFooter } from "@/components/marco-footer"
import { ArrowLeft, Building2, CalendarIcon, Clock, MapPin } from "lucide-react"
import Link from "next/link"
import { ApplicationForm } from "./components/application-form"

interface JobPageProps {
    params: Promise<{ org: string; jobId: string }>
}

export default async function JobPage({ params }: JobPageProps) {
    const { org, jobId } = await params
    const job = await getJob(jobId)

    if (!job) {
        return (
            <div className="container px-4 py-8">
                <h1 className="text-2xl font-bold mb-4">Job not found</h1>
                <Button asChild>
                    <Link href="/jobs">View All Jobs</Link>
                </Button>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-background flex flex-col">
            <header className="bg-background border-b">
                <div className="max-w-4xl mx-auto px-4 py-8">
                    <Button variant="ghost" size="sm" asChild className="mb-6">
                        <Link href={`/jobs/${org}`}>
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Back to Jobs
                        </Link>
                    </Button>
                    <div className="flex items-start justify-between">
                        <div className="space-y-2">
                            <h1 className="text-3xl font-bold text-foreground">{job.title}</h1>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1">
                                    <MapPin className="w-4 h-4" />
                                    {job.organization_locations.name}
                                </div>
                                <div className="flex items-center gap-1">
                                    <Building2 className="w-4 h-4" />
                                    {job.organization_departments.name}
                                </div>
                                <div className="flex items-center gap-1">
                                    <Clock className="w-4 h-4" />
                                    {job.job_type}
                                </div>
                                {job.created_at && (
                                    <div className="flex items-center gap-1">
                                        <CalendarIcon className="w-4 h-4" />
                                        Posted {new Date(job.created_at).toLocaleDateString()}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <main className="flex-grow">
                <div className="max-w-4xl mx-auto px-4 py-8">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="space-y-6">
                            <div className="prose dark:prose-invert max-w-none">
                                <h2 className="text-xl font-semibold mb-4">Job Description</h2>
                                <p className="text-foreground mb-6">{job.description}</p>

                                <h2 className="text-xl font-semibold mb-4">How to Apply</h2>
                                <p className="text-foreground">
                                    Fill out the application form to apply for this position. Our team will review your application and get back to you if there&apos;s a match.
                                </p>
                            </div>
                        </div>

                        <div>
                            <ApplicationForm job={job} />
                        </div>
                    </div>
                </div>
            </main>

            <MarcoFooter />
        </div>
    )
}
