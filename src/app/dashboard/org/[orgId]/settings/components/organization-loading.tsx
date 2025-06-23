import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Building2, MapPin, Users, Settings } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface OrganizationLoadingProps {
    activeTab: "locations" | "departments" | "stage-templates";
    tableHeader: string;
}

export default function OrganizationLoading({
    activeTab,
    tableHeader
}: OrganizationLoadingProps) {
    const Icon = activeTab === "locations" ? MapPin : Users;
    const titleWidth = activeTab === "locations" ? "w-24" : "w-32";
    const descriptionWidth = activeTab === "locations" ? "w-72" : "w-80";
    const cellSkeletonWidth = activeTab === "locations" ? "w-32" : "w-40";

    return (
        <div className="space-y-6">
            {/* Header skeleton */}
            <div className="flex items-center gap-2">
                <Building2 className="h-6 w-6" />
                <h1 className="text-2xl font-bold tracking-tight">Organization</h1>
            </div>

            {/* Organization card skeleton */}
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-48" />
                    <Skeleton className="h-4 w-64" />
                </CardHeader>
            </Card>

            {/* Tabs skeleton */}
            <Tabs value={activeTab} className="w-full">
                <TabsList>
                    <TabsTrigger value="locations" className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        Locations
                    </TabsTrigger>
                    <TabsTrigger value="departments" className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Departments
                    </TabsTrigger>
                    <TabsTrigger value="stage-templates" className="flex items-center gap-2">
                        <Settings className="h-4 w-4" />
                        Stage Templates
                    </TabsTrigger>
                </TabsList>
                <div className="mt-6">
                    {/* Content skeleton */}
                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <Icon className="h-5 w-5" />
                                <Skeleton className={`h-6 ${titleWidth}`} />
                            </div>
                            <Skeleton className={`h-4 ${descriptionWidth}`} />
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {/* Add input skeleton */}
                            <div className="flex gap-2">
                                <Skeleton className="h-9 flex-1" />
                                <Skeleton className="h-9 w-9" />
                            </div>

                            {/* Table skeleton */}
                            <div className="space-y-2">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>{tableHeader}</TableHead>
                                            <TableHead className="w-[100px]">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {Array.from({ length: 3 }).map((_, i) => (
                                            <TableRow key={i}>
                                                <TableCell>
                                                    <Skeleton className={`h-4 ${cellSkeletonWidth}`} />
                                                </TableCell>
                                                <TableCell>
                                                    <Skeleton className="h-8 w-8" />
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </Tabs>
        </div>
    );
} 