"use server"

import { signOut } from "@workos-inc/authkit-nextjs"

export const logout = async () => {
    await signOut({ 
        returnTo: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000' 
    });
}