"use client"

import { useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { joinWaitlist } from "@/lib/actions/waitlist-actions"
import { toast } from "sonner"

export function WaitlistForm() {
    const [email, setEmail] = useState("")
    const [isPending, startTransition] = useTransition()

    async function handleSubmit(formData: FormData) {
        startTransition(async () => {
            const result = await joinWaitlist(formData)

            if (result?.error) {
                toast.error(result.error)
            } else if (result?.success) {
                toast.success(result.message)
                setEmail("")
            }
        })
    }

    return (
        <form action={handleSubmit} className="flex flex-col sm:flex-row gap-4 justify-center max-w-md mx-auto">
            <Input
                type="email"
                name="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="flex-1 px-4 py-3 text-foreground bg-background"
                disabled={isPending}
            />
            <Button
                type="submit"
                size="lg"
                disabled={isPending}
                className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90 px-8 py-3"
            >
                {isPending ? "Joining..." : "Join Waitlist"}
            </Button>
        </form>
    )
} 