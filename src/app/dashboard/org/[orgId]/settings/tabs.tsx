"use client";

import { useRouter } from "next/navigation";
import { Building2, MapPin, Users, Settings, CreditCard } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Organization } from "@workos-inc/node";

interface OrganizationTabsProps {
    organization: Organization;
    activeTab: "locations" | "departments" | "stage-templates" | "billing";
    children: React.ReactNode;
}

export default function OrganizationTabs({ organization, activeTab, children }: OrganizationTabsProps) {
    const router = useRouter();

    const handleTabChange = (value: string) => {
        router.push(`/dashboard/org/${organization.id}/settings/${value}`);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2">
                <Building2 className="h-6 w-6" />
                <h1 className="text-2xl font-bold tracking-tight">Organization</h1>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{organization.name}</CardTitle>
                    <CardDescription>
                        Manage your organization settings and preferences.
                    </CardDescription>
                </CardHeader>
            </Card>

            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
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
                    <TabsTrigger value="billing" className="flex items-center gap-2">
                        <CreditCard className="h-4 w-4" />
                        Billing
                    </TabsTrigger>
                </TabsList>
                <div className="mt-6">
                    {children}
                </div>
            </Tabs>
        </div>
    );
} 