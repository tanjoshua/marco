'use server'

import { db } from '@/lib/db'
import { waitlist } from '@/lib/db/schema/misc'
import { revalidatePath } from 'next/cache'

export async function joinWaitlist(formData: FormData) {
  const email = formData.get('email') as string

  if (!email || !email.includes('@')) {
    return { error: 'Please enter a valid email address' }
  }

  try {
    await db
      .insert(waitlist)
      .values({ email })

    revalidatePath('/')
    return { success: true, message: 'Successfully joined the waitlist!' }
  } catch (error: unknown) {
    console.error('Database error:', error)

    // Check if it's a duplicate key error (PostgreSQL error code 23505)
    const dbError = error as { code?: string; message?: string }
    if (dbError.code === '23505' || dbError.message?.includes('duplicate key')) {
      return { 
        success: true, 
        message: "You're already on our waitlist! We'll keep you updated." 
      }
    }

    // For other errors, return generic error message
    return { error: 'Failed to join waitlist. Please try again.' }
  }
}