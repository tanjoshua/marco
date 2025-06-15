import { getJob } from "@/lib/services/job-service"
import { Button } from "@/components/ui/button"
import { ArrowLeft, CalendarIcon, MapPinIcon } from "lucide-react"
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
        <div className="container px-4 py-8">
            <div className="max-w-3xl mx-auto">
                <Button variant="ghost" size="sm" asChild className="mb-6">
                    <Link href={`/jobs/${org}`}>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Jobs
                    </Link>
                </Button>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                        <div className="mb-6">
                            <h1 className="text-3xl font-bold mb-2">{job.title}</h1>
                            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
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
                        </div>
                        <div className="prose dark:prose-invert max-w-none">
                            <h2 className="text-xl font-semibold mb-2">Job Description</h2>
                            <p className="mb-6">{job.description}</p>
                            <h2 className="text-xl font-semibold mb-2">Details</h2>
                            <ul className="space-y-2 mb-6">
                                <li>Type: {job.job_type}</li>
                                {job.department && <li>Department: {job.department}</li>}
                            </ul>
                            <h2 className="text-xl font-semibold mb-2">How to Apply</h2>
                            <p>
                                Fill out the application form to apply for this position. Our team will review your application and get back to you if there&apos;s a match.
                            </p>
                        </div>
                    </div>
                    <div>
                        <ApplicationForm job={job} />
                    </div>
                </div>
            </div>
        </div>
    )
}
