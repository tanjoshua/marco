"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Job } from "@/lib/types/database"

interface ApplicationFormProps {
    job: Job
}

type FormData = {
    applicant_name: string
    applicant_email: string
}

export function ApplicationForm({ job }: ApplicationFormProps) {
    const router = useRouter()
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [formData, setFormData] = useState<FormData>({
        applicant_name: "",
        applicant_email: "",
    })

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target
        setFormData((prev) => ({ ...prev, [name]: value }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSubmitting(true)
        try {
            const response = await fetch("/api/submit-application", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...formData,
                    job_id: job.id,
                }),
            })
            if (response.ok) {
                router.push("/application-success")
            } else {
                throw new Error("Failed to submit application")
            }
        } catch (error) {
            console.error("Error submitting application:", error)
            alert("There was an error submitting your application. Please try again.")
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
                <CardContent className="space-y-4">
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
