"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function joinWaitlist(formData: FormData) {
    const email = formData.get("email") as string

    if (!email || !email.includes("@")) {
        return { error: "Please enter a valid email address" }
    }

    try {
        const supabase = await createClient()

        const { error } = await supabase
            .from("waitlist")
            .insert([{ email }])
            .select()

        if (error) {
            console.error("Supabase error:", error)
            
            // Check if it's a duplicate key error
            // PostgreSQL error code 23505 is for unique constraint violation
            if (error.code === "23505" || error.message?.includes("duplicate key")) {
                return { success: true, message: "You're already on our waitlist! We'll keep you updated." }
            }
            
            // For other errors, return generic error message
            return { error: "Failed to join waitlist. Please try again." }
        }

        revalidatePath("/")
        return { success: true, message: "Successfully joined the waitlist!" }
    } catch (error) {
        console.error("Unexpected error:", error)
        return { error: "Something went wrong. Please try again." }
    }
} 