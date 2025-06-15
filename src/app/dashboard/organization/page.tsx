"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Organization, OrganizationLocation, OrganizationDepartment } from "@/lib/types/database";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Building2, MapPin, Users, Plus, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function OrganizationPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [organization, setOrganization] = useState<Organization | null>(null);
    const [locations, setLocations] = useState<OrganizationLocation[]>([]);
    const [departments, setDepartments] = useState<OrganizationDepartment[]>([]);

    // Form states
    const [newLocation, setNewLocation] = useState("");
    const [newDepartment, setNewDepartment] = useState("");
    const [addingLocation, setAddingLocation] = useState(false);
    const [addingDepartment, setAddingDepartment] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const supabase = createClient();

            // Get current user
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                router.push("/login");
                return;
            }

            // Get user's organization
            const { data: userOrgData } = await supabase
                .from('users_organizations')
                .select('organization_id')
                .eq('user_id', session.user.id)
                .single();

            if (!userOrgData?.organization_id) {
                router.push("/dashboard/settings");
                return;
            }

            // Get organization details
            const { data: orgData } = await supabase
                .from('organizations')
                .select('*')
                .eq('id', userOrgData.organization_id)
                .single();

            if (orgData) {
                setOrganization(orgData);

                // Fetch locations and departments
                const [locationsResult, departmentsResult] = await Promise.all([
                    supabase
                        .from('organization_locations')
                        .select('*')
                        .eq('organization_id', orgData.id)
                        .order('name'),
                    supabase
                        .from('organization_departments')
                        .select('*')
                        .eq('organization_id', orgData.id)
                        .order('name')
                ]);

                if (locationsResult.data) setLocations(locationsResult.data);
                if (departmentsResult.data) setDepartments(departmentsResult.data);
            }
        } catch (error) {
            console.error("Error fetching data:", error);
            toast.error("Error", {
                description: "Failed to load organization data.",
            });
        } finally {
            setLoading(false);
        }
    };

    const addLocation = async () => {
        if (!organization || !newLocation.trim()) return;

        try {
            setAddingLocation(true);
            const supabase = createClient();

            const { data, error } = await supabase
                .from('organization_locations')
                .insert([{
                    organization_id: organization.id,
                    name: newLocation.trim()
                }])
                .select()
                .single();

            if (error) throw error;

            setLocations(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
            setNewLocation("");
            toast("Location Added", {
                description: `"${data.name}" has been added to your locations.`,
            });
        } catch (error: any) {
            console.error("Error adding location:", error);
            if (error.code === '23505') {
                toast.error("Error", {
                    description: "This location already exists.",
                });
            } else {
                toast.error("Error", {
                    description: "Failed to add location.",
                });
            }
        } finally {
            setAddingLocation(false);
        }
    };

    const removeLocation = async (id: string, name: string) => {
        if (!organization) return;

        try {
            const supabase = createClient();
            const { error } = await supabase
                .from('organization_locations')
                .delete()
                .eq('id', id);

            if (error) throw error;

            setLocations(prev => prev.filter(loc => loc.id !== id));
            toast("Location Removed", {
                description: `"${name}" has been removed.`,
            });
        } catch (error) {
            console.error("Error removing location:", error);
            toast.error("Error", {
                description: "Failed to remove location.",
            });
        }
    };

    const addDepartment = async () => {
        if (!organization || !newDepartment.trim()) return;

        try {
            setAddingDepartment(true);
            const supabase = createClient();

            const { data, error } = await supabase
                .from('organization_departments')
                .insert([{
                    organization_id: organization.id,
                    name: newDepartment.trim()
                }])
                .select()
                .single();

            if (error) throw error;

            setDepartments(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
            setNewDepartment("");
            toast("Department Added", {
                description: `"${data.name}" has been added to your departments.`,
            });
        } catch (error: any) {
            console.error("Error adding department:", error);
            if (error.code === '23505') {
                toast.error("Error", {
                    description: "This department already exists.",
                });
            } else {
                toast.error("Error", {
                    description: "Failed to add department.",
                });
            }
        } finally {
            setAddingDepartment(false);
        }
    };

    const removeDepartment = async (id: string, name: string) => {
        if (!organization) return;

        try {
            const supabase = createClient();
            const { error } = await supabase
                .from('organization_departments')
                .delete()
                .eq('id', id);

            if (error) throw error;

            setDepartments(prev => prev.filter(dept => dept.id !== id));
            toast("Department Removed", {
                description: `"${name}" has been removed.`,
            });
        } catch (error) {
            console.error("Error removing department:", error);
            toast.error("Error", {
                description: "Failed to remove department.",
            });
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="h-6 w-6 animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2">
                <Building2 className="h-6 w-6" />
                <h1 className="text-2xl font-bold tracking-tight">Organization</h1>
            </div>

            {organization && (
                <Card>
                    <CardHeader>
                        <CardTitle>{organization.name}</CardTitle>
                        <CardDescription>
                            Manage your organization settings and preferences.
                        </CardDescription>
                    </CardHeader>
                </Card>
            )}

            {/* Locations Management */}
            <Card>
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <MapPin className="h-5 w-5" />
                        <CardTitle>Locations</CardTitle>
                    </div>
                    <CardDescription>
                        Manage locations that can be assigned to job postings.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Add new location */}
                    <div className="flex gap-2">
                        <div className="flex-1">
                            <Label htmlFor="new-location" className="sr-only">New Location</Label>
                            <Input
                                id="new-location"
                                placeholder="Enter location (e.g., New York, NY or Remote)"
                                value={newLocation}
                                onChange={(e) => setNewLocation(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && addLocation()}
                            />
                        </div>
                        <Button
                            onClick={addLocation}
                            disabled={!newLocation.trim() || addingLocation}
                            size="sm"
                        >
                            {addingLocation ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Plus className="h-4 w-4" />
                            )}
                        </Button>
                    </div>

                    {/* Locations list */}
                    <div className="space-y-2">
                        {locations.length === 0 ? (
                            <p className="text-muted-foreground text-sm">No locations added yet.</p>
                        ) : (
                            <div className="flex flex-wrap gap-2">
                                {locations.map((location) => (
                                    <Badge key={location.id} variant="secondary" className="flex items-center gap-1">
                                        {location.name}
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                                            onClick={() => removeLocation(location.id, location.name)}
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </Badge>
                                ))}
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Departments Management */}
            <Card>
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        <CardTitle>Departments</CardTitle>
                    </div>
                    <CardDescription>
                        Manage departments that can be assigned to job postings.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Add new department */}
                    <div className="flex gap-2">
                        <div className="flex-1">
                            <Label htmlFor="new-department" className="sr-only">New Department</Label>
                            <Input
                                id="new-department"
                                placeholder="Enter department (e.g., Engineering, Marketing, Sales)"
                                value={newDepartment}
                                onChange={(e) => setNewDepartment(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && addDepartment()}
                            />
                        </div>
                        <Button
                            onClick={addDepartment}
                            disabled={!newDepartment.trim() || addingDepartment}
                            size="sm"
                        >
                            {addingDepartment ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Plus className="h-4 w-4" />
                            )}
                        </Button>
                    </div>

                    {/* Departments list */}
                    <div className="space-y-2">
                        {departments.length === 0 ? (
                            <p className="text-muted-foreground text-sm">No departments added yet.</p>
                        ) : (
                            <div className="flex flex-wrap gap-2">
                                {departments.map((department) => (
                                    <Badge key={department.id} variant="secondary" className="flex items-center gap-1">
                                        {department.name}
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                                            onClick={() => removeDepartment(department.id, department.name)}
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </Badge>
                                ))}
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
} 