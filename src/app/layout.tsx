import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "next-themes"
import { Toaster } from "@/components/ui/sonner"
import { AuthKitProvider } from '@workos-inc/authkit-nextjs/components';

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Marco - AI-Powered Recruitment Platform",
  description:
    "Hire top talent 75% faster with AI-powered screening, analytics, and automated workflows.",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <AuthKitProvider>
            {children}
          </AuthKitProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
