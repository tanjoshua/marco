"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { FileUpload } from "@/components/file-upload"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { submitApplication } from "@/lib/actions/application-actions"
import { JobWithRelations } from "@/lib/services/job-service"

interface ApplicationFormProps {
    job: JobWithRelations
}

type FormData = {
    applicant_name: string
    applicant_email: string
}

export function ApplicationForm({ job }: ApplicationFormProps) {
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [fileError, setFileError] = useState<string | null>(null)
    const [formData, setFormData] = useState<FormData>({
        applicant_name: "",
        applicant_email: "",
    })

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target
        setFormData((prev) => ({ ...prev, [name]: value }))
    }

    const validateFile = (file: File): string | null => {
        const allowedTypes = [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'text/plain',
            'text/markdown',
            'text/x-markdown'
        ];
        const maxSize = 5 * 1024 * 1024; // 5MB

        if (!allowedTypes.includes(file.type)) {
            return 'Invalid file type. Please upload PDF, DOC, DOCX, TXT, or Markdown files only.';
        }

        if (file.size > maxSize) {
            return 'File too large. Maximum size is 5MB.';
        }

        return null;
    }

    const handleFileSelect = (file: File) => {
        const validationError = validateFile(file);
        if (validationError) {
            setFileError(validationError);
            setSelectedFile(null);
            return;
        }

        setFileError(null);
        setSelectedFile(file);
    }

    const handleFileRemove = () => {
        setSelectedFile(null);
        setFileError(null);
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSubmitting(true)

        try {
            // Create FormData object
            const form = new FormData()
            form.append('job_id', job.id)
            form.append('applicant_name', formData.applicant_name)
            form.append('applicant_email', formData.applicant_email)

            // Add file directly to FormData if selected
            if (selectedFile) {
                form.append('resume_file', selectedFile)
                form.append('document_type', 'resume')
            }

            const result = await submitApplication(form)

            if (result.success) {
                toast.success("Application submitted successfully!", {
                    description: "We'll get back to you soon!"
                })
                // Reset form instead of redirecting
                setFormData({ applicant_name: "", applicant_email: "" })
                setSelectedFile(null)
                setFileError(null)
            } else {
                throw new Error(result.error || "Failed to submit application")
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "An error occurred"
            toast.error("Submission failed", {
                description: errorMessage
            })
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Card className="w-full max-w-2xl">
            <CardHeader>
                <CardTitle>Apply for {job.title}</CardTitle>
                <CardDescription>Fill out the form below to apply for this position at our company.</CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit} id="application-form">
                <CardContent className="space-y-6">
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="applicant_name">Full Name</Label>
                            <Input
                                id="applicant_name"
                                name="applicant_name"
                                placeholder="John Doe"
                                required
                                value={formData.applicant_name}
                                onChange={handleChange}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="applicant_email">Email</Label>
                            <Input
                                id="applicant_email"
                                name="applicant_email"
                                type="email"
                                placeholder="john.doe@example.com"
                                required
                                value={formData.applicant_email}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                        <FileUpload
                            label="Resume"
                            description="Upload your resume (PDF, DOC, DOCX, TXT, or Markdown format, max 5MB)"
                            onFileSelect={handleFileSelect}
                            onFileRemove={handleFileRemove}
                            selectedFile={selectedFile}
                            error={fileError}
                            disabled={isSubmitting}
                        />
                    </div>
                </CardContent>
            </form>

            <CardFooter>
                <Button type="submit" form="application-form" disabled={isSubmitting}>
                    {isSubmitting ? "Submitting..." : "Submit Application"}
                </Button>
            </CardFooter>
        </Card>
    )
}
