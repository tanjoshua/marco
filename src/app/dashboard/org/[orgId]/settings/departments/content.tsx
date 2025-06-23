"use client";

import { useState } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, Plus, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Organization } from "@workos-inc/node";
import { OrganizationDepartment } from "@/lib/db/schema";
import { addDepartment, removeDepartment } from "@/lib/actions/organization-actions";

interface DepartmentsContentProps {
    organization: Organization;
    initialDepartments: OrganizationDepartment[];
}

export default function DepartmentsContent({
    organization,
    initialDepartments,
}: DepartmentsContentProps) {
    const [departments, setDepartments] = useState<OrganizationDepartment[]>(initialDepartments);
    const [newDepartment, setNewDepartment] = useState("");
    const [addingDepartment, setAddingDepartment] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const handleAddDepartment = async () => {
        if (!newDepartment.trim()) {
            toast.error("Please enter a department name");
            return;
        }

        setAddingDepartment(true);
        try {
            const result = await addDepartment(organization.id, newDepartment);

            if (result.success && result.department) {
                setDepartments(prev => [...prev, result.department]);
                setNewDepartment("");
                toast.success("Department added successfully");
            } else {
                toast.error(result.error || "Failed to add department");
            }
        } catch (error) {
            console.error("Add department error:", error);
            toast.error("Failed to add department");
        } finally {
            setAddingDepartment(false);
        }
    };

    const handleRemoveDepartment = async (id: string, name: string) => {
        setDeletingId(id);
        try {
            const result = await removeDepartment(organization.id, id);

            if (result.success) {
                setDepartments(prev => prev.filter(department => department.id !== id));
                toast.success(`Department "${name}" deleted successfully`);
            } else {
                toast.error(result.error || "Failed to delete department");
            }
        } catch (error) {
            console.error("Remove department error:", error);
            toast.error("Failed to delete department");
        } finally {
            setDeletingId(null);
        }
    };

    return (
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
                            onKeyDown={(e) => e.key === 'Enter' && handleAddDepartment()}
                            disabled={addingDepartment}
                        />
                    </div>
                    <Button
                        onClick={handleAddDepartment}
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

                {/* Departments table */}
                <div className="space-y-2">
                    {departments.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No departments added yet.</p>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Department Name</TableHead>
                                    <TableHead className="w-[100px]">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {departments.map((department) => (
                                    <TableRow key={department.id}>
                                        <TableCell className="font-medium">{department.name}</TableCell>
                                        <TableCell>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-8 w-8 p-0 hover:bg-destructive hover:text-destructive-foreground"
                                                onClick={() => handleRemoveDepartment(department.id, department.name)}
                                                disabled={deletingId === department.id}
                                            >
                                                {deletingId === department.id ? (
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