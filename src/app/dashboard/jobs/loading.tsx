import { Skeleton } from "@/components/ui/skeleton";

export default function JobsLoading() {
    return (
        <div className="space-y-6">
            {/* Header with title and action button */}
            <div className="flex items-center justify-between">
                <div className="space-y-2">
                    <Skeleton className="h-8 w-32" /> {/* "Jobs" title */}
                    <Skeleton className="h-4 w-64" /> {/* subtitle */}
                </div>
                <Skeleton className="h-10 w-32" /> {/* "Create Job" button */}
            </div>

            {/* Jobs grid/list */}
            <div className="grid gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="rounded-lg border p-6 space-y-4">
                        <div className="flex items-start justify-between">
                            <div className="space-y-2 flex-1">
                                <Skeleton className="h-6 w-3/4" /> {/* Job title */}
                                <Skeleton className="h-4 w-1/2" /> {/* Company */}
                                <div className="flex gap-2">
                                    <Skeleton className="h-6 w-20" /> {/* Badge */}
                                    <Skeleton className="h-6 w-16" /> {/* Badge */}
                                </div>
                            </div>
                            <Skeleton className="h-8 w-8 rounded-full" /> {/* Actions */}
                        </div>
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-4/5" />
                        </div>
                        <div className="flex justify-between items-center pt-2">
                            <Skeleton className="h-4 w-24" /> {/* Date */}
                            <Skeleton className="h-4 w-32" /> {/* Applications count */}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
} 