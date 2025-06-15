import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function JobsLoading() {
    return (
        <div className="space-y-6">
            {/* Header with title and action button */}
            <div className="flex justify-between items-center">
                <div className="space-y-2">
                    <h1 className="text-2xl font-bold tracking-tight">Job Listings</h1>
                    <p className="text-gray-500">
                        Manage your organization&apos;s job openings
                    </p>
                </div>
                <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    New Job
                </Button>
            </div>

            {/* Jobs table */}
            <Card>
                <CardHeader>
                    <CardTitle>All Jobs</CardTitle>
                    <CardDescription>
                        <Skeleton className="h-4 w-48" /> {/* Organization name and job count */}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Title</TableHead>
                                <TableHead>Location</TableHead>
                                <TableHead>Job Type</TableHead>
                                <TableHead>Department</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Created</TableHead>
                                <TableHead>Published</TableHead>
                                <TableHead className="w-[80px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell>
                                        <Skeleton className="h-4 w-32" /> {/* Job title */}
                                    </TableCell>
                                    <TableCell>
                                        <Skeleton className="h-4 w-24" /> {/* Location */}
                                    </TableCell>
                                    <TableCell>
                                        <Skeleton className="h-4 w-20" /> {/* Job type */}
                                    </TableCell>
                                    <TableCell>
                                        <Skeleton className="h-4 w-24" /> {/* Department */}
                                    </TableCell>
                                    <TableCell>
                                        <Skeleton className="h-6 w-20 rounded-full" /> {/* Status badge */}
                                    </TableCell>
                                    <TableCell>
                                        <Skeleton className="h-4 w-28" /> {/* Created date */}
                                    </TableCell>
                                    <TableCell>
                                        <Skeleton className="h-4 w-28" /> {/* Published date */}
                                    </TableCell>
                                    <TableCell>
                                        <Skeleton className="h-8 w-8 rounded" /> {/* Actions dropdown */}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
} 