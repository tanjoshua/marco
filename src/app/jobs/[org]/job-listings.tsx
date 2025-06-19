"use client"

import { useState, useMemo } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"
import Link from "next/link"
import { JobWithRelations } from "@/lib/types/database"

interface JobListingsProps {
    jobs: JobWithRelations[]
    orgSlug: string
}

export function JobListings({ jobs, orgSlug }: JobListingsProps) {
    const [selectedDepartment, setSelectedDepartment] = useState<string>("all")
    const [selectedLocation, setSelectedLocation] = useState<string>("all")
    const [selectedJobType, setSelectedJobType] = useState<string>("all")

    // Get unique values for filters, filtering out null/undefined values
    const departments = useMemo(() => {
        const uniqueDepartments = Array.from(new Set(
            jobs.map(job => job.organization_departments.name).filter(Boolean)
        )).sort()
        return uniqueDepartments as string[]
    }, [jobs])

    const locations = useMemo(() => {
        const uniqueLocations = Array.from(new Set(
            jobs.map(job => job.organization_locations.name).filter(Boolean)
        )).sort()
        return uniqueLocations as string[]
    }, [jobs])

    const jobTypes = useMemo(() => {
        const uniqueJobTypes = Array.from(new Set(
            jobs.map(job => job.job_type).filter(Boolean)
        )).sort()
        return uniqueJobTypes as string[]
    }, [jobs])

    // Filter jobs based on selected filters
    const filteredJobs = useMemo(() => {
        return jobs.filter(job => {
            const matchesDepartment = selectedDepartment === "all" || job.organization_departments.name === selectedDepartment
            const matchesLocation = selectedLocation === "all" || job.organization_locations.name === selectedLocation
            const matchesJobType = selectedJobType === "all" || job.job_type === selectedJobType

            return matchesDepartment && matchesLocation && matchesJobType
        })
    }, [jobs, selectedDepartment, selectedLocation, selectedJobType])

    // Group jobs by department
    const jobsByDepartment = useMemo(() => {
        const grouped = filteredJobs.reduce((acc, job) => {
            const dept = job.organization_departments.name || 'Other'
            if (!acc[dept]) {
                acc[dept] = []
            }
            acc[dept].push(job)
            return acc
        }, {} as Record<string, JobWithRelations[]>)

        // Sort departments alphabetically
        return Object.keys(grouped).sort().reduce((acc, key) => {
            acc[key] = grouped[key]
            return acc
        }, {} as Record<string, JobWithRelations[]>)
    }, [filteredJobs])

    // Clear all filters
    const clearFilters = () => {
        setSelectedDepartment("all")
        setSelectedLocation("all")
        setSelectedJobType("all")
    }

    // Check if any filters are active
    const hasActiveFilters = selectedDepartment !== "all" || selectedLocation !== "all" || selectedJobType !== "all"

    return (
        <div>
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold">Open Positions ({filteredJobs.length})</h2>
            </div>

            {/* Filters */}
            <div className="mb-8">
                <div className="mb-3">
                    <span className="text-sm font-medium text-foreground">Filters:</span>
                </div>
                <div className="flex flex-wrap gap-4 items-center">
                    <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Department" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Department</SelectItem>
                            {departments.map(department => (
                                <SelectItem key={department} value={department}>
                                    {department}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Location" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Location</SelectItem>
                            {locations.map(location => (
                                <SelectItem key={location} value={location}>
                                    {location}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select value={selectedJobType} onValueChange={setSelectedJobType}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Employment Type" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Employment Type</SelectItem>
                            {jobTypes.map(jobType => (
                                <SelectItem key={jobType} value={jobType}>
                                    {jobType}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {hasActiveFilters && (
                        <Button
                            variant="outline"
                            onClick={clearFilters}
                            size="sm"
                            className="flex items-center gap-2"
                        >
                            <X className="w-4 h-4" />
                            Clear
                        </Button>
                    )}
                </div>
            </div>

            {/* Job listings grouped by department */}
            <div className="space-y-8">
                {Object.keys(jobsByDepartment).length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                        {hasActiveFilters ? "No positions match your filters." : "No open positions found."}
                        {hasActiveFilters && (
                            <div className="mt-2">
                                <Button variant="link" onClick={clearFilters}>
                                    Clear all filters
                                </Button>
                            </div>
                        )}
                    </div>
                ) : (
                    Object.entries(jobsByDepartment).map(([department, departmentJobs]) => (
                        <div key={department} className="space-y-4">
                            <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">
                                {department}
                            </h3>
                            <div className="space-y-3">
                                {departmentJobs.map((job) => {
                                    const details = [
                                        job.organization_departments.name,
                                        job.organization_locations.name,
                                        job.job_type
                                    ].filter(Boolean)

                                    return (
                                        <Link key={job.id} href={`/jobs/${orgSlug}/${job.id}`}>
                                            <div className="hover:bg-accent transition-all duration-200 px-4 py-3 cursor-pointer">
                                                <h4 className="text-lg font-medium text-foreground mb-1">
                                                    {job.title}
                                                </h4>
                                                <div className="text-sm text-muted-foreground mb-2">
                                                    {details.join(' • ')}
                                                </div>
                                            </div>
                                        </Link>
                                    )
                                })}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    )
} 