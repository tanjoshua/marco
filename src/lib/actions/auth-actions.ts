"use server"

import { signOut } from "@workos-inc/authkit-nextjs"

export const logout = async () => {
    await signOut({ returnTo: '/' });
}