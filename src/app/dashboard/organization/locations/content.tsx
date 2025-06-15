"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Organization, OrganizationLocation } from "@/lib/types/database";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MapPin, Plus, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface LocationsContentProps {
    organization: Organization;
    initialLocations: OrganizationLocation[];
}

export default function LocationsContent({
    organization,
    initialLocations,
}: LocationsContentProps) {
    const [locations, setLocations] = useState<OrganizationLocation[]>(initialLocations);
    const [newLocation, setNewLocation] = useState("");
    const [addingLocation, setAddingLocation] = useState(false);

    const addLocation = async () => {
        if (!newLocation.trim()) return;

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
        } catch (error: unknown) {
            console.error("Error adding location:", error);
            if (error && typeof error === 'object' && 'code' in error && error.code === '23505') {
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

    return (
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

                {/* Locations table */}
                <div className="space-y-2">
                    {locations.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No locations added yet.</p>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Location Name</TableHead>
                                    <TableHead className="w-[100px]">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {locations.map((location) => (
                                    <TableRow key={location.id}>
                                        <TableCell className="font-medium">{location.name}</TableCell>
                                        <TableCell>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-8 w-8 p-0 hover:bg-destructive hover:text-destructive-foreground"
                                                onClick={() => removeLocation(location.id, location.name)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </div>
            </CardContent>
        </Card>
    );
} 