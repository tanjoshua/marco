"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Organization, OrganizationDepartment } from "@/lib/types/database";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, Plus, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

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

    const addDepartment = async () => {
        if (!newDepartment.trim()) return;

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
        } catch (error: unknown) {
            console.error("Error adding department:", error);
            if (error && typeof error === 'object' && 'code' in error && error.code === '23505') {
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
                                                onClick={() => removeDepartment(department.id, department.name)}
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