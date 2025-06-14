"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2 } from "lucide-react";

export default function OrganizationPage() {
    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2">
                <Building2 className="h-6 w-6" />
                <h1 className="text-2xl font-bold tracking-tight">Organization</h1>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Organization Management</CardTitle>
                    <CardDescription>
                        Manage your organization settings and team members.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">
                        Organization page content coming soon...
                    </p>
                </CardContent>
            </Card>
        </div>
    );
} 