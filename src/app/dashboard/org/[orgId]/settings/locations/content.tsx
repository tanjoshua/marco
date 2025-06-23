"use client";

import { useState } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MapPin, Plus, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Organization } from "@workos-inc/node";
import { OrganizationLocation } from "@/lib/db/schema";
import { addLocation, removeLocation } from "@/lib/actions/organization-actions";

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
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const handleAddLocation = async () => {
        if (!newLocation.trim()) {
            toast.error("Please enter a location name");
            return;
        }

        setAddingLocation(true);
        try {
            const result = await addLocation(organization.id, newLocation);

            if (result.success && result.location) {
                setLocations(prev => [...prev, result.location]);
                setNewLocation("");
                toast.success("Location added successfully");
            } else {
                toast.error(result.error || "Failed to add location");
            }
        } catch (error) {
            console.error("Add location error:", error);
            toast.error("Failed to add location");
        } finally {
            setAddingLocation(false);
        }
    };

    const handleRemoveLocation = async (id: string, name: string) => {
        setDeletingId(id);
        try {
            const result = await removeLocation(organization.id, id);

            if (result.success) {
                setLocations(prev => prev.filter(location => location.id !== id));
                toast.success(`Location "${name}" deleted successfully`);
            } else {
                toast.error(result.error || "Failed to delete location");
            }
        } catch (error) {
            console.error("Remove location error:", error);
            toast.error("Failed to delete location");
        } finally {
            setDeletingId(null);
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
                            onKeyDown={(e) => e.key === 'Enter' && handleAddLocation()}
                            disabled={addingLocation}
                        />
                    </div>
                    <Button
                        onClick={handleAddLocation}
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
                                                onClick={() => handleRemoveLocation(location.id, location.name)}
                                                disabled={deletingId === location.id}
                                            >
                                                {deletingId === location.id ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : (
                                                    <Trash2 className="h-4 w-4" />
                                                )}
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