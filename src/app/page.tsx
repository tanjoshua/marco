"use client"

import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from "@/components/theme-toggle"
import Link from "next/link"
import { Rabbit, Clock, Users, Shield, Zap, BarChart3, Rocket, Search, Target } from "lucide-react"
import { WaitlistForm } from "@/components/waitlist-form"
import { Toaster } from "sonner"
import { InteractiveHoverButton } from "@/components/magicui/interactive-hover-button"
import { AuroraText } from "@/components/magicui/aurora-text"

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between px-4 max-w-7xl mx-auto">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Rabbit className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="font-bold text-xl">Marco</span>
            </Link>
            <nav className="hidden md:flex gap-8">
              <Link
                href="#features"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                Features
              </Link>
              <Link
                href="#pricing"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                Pricing
              </Link>
              <Link
                href="#waitlist"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                Waitlist
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Button variant="ghost" asChild className="hidden sm:flex">
              <Link href="/login">Sign In</Link>
            </Button>
            <Button asChild>
              <Link href="#waitlist">Join Waitlist</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 sm:py-32">
        <div className="container px-4 max-w-7xl mx-auto">
          <div className="text-center max-w-4xl mx-auto">
            <Badge variant="outline" className="mb-6 px-4 py-2">
              <Rocket className="h-4 w-4 mr-2" />
              Coming Soon
            </Badge>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight mb-6">
              <AuroraText>AI-Powered</AuroraText>
              <span className="block">Recruitment Platform</span>
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
              Marco uses AI to screen candidates, analyze applications, and streamline your hiring process.
              Built for modern teams who want to hire more efficiently.
            </p>
            <div className="mb-12">
              <InteractiveHoverButton>
                <Link href="#waitlist">Join Waitlist</Link>
              </InteractiveHoverButton>
            </div>

            {/* Trust Indicators */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-8 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Secure & Private
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Quick Setup
              </div>
              <div className="flex items-center gap-2">
                <Rabbit className="h-4 w-4" />
                AI-Powered
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-accent/50">
        <div className="container px-4 max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Core Features</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Everything you need to manage your recruitment process in one place.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="border shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-accent rounded-lg flex items-center justify-center mb-4">
                  <Search className="h-6 w-6" />
                </div>
                <CardTitle>AI Resume Screening</CardTitle>
                <CardDescription>
                  Automatically analyze and score resumes based on job requirements. Save hours of manual review.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-accent rounded-lg flex items-center justify-center mb-4">
                  <Target className="h-6 w-6" />
                </div>
                <CardTitle>Candidate Matching</CardTitle>
                <CardDescription>
                  Match candidates to job requirements using AI analysis of skills, experience, and qualifications.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-accent rounded-lg flex items-center justify-center mb-4">
                  <Zap className="h-6 w-6" />
                </div>
                <CardTitle>Automated Workflows</CardTitle>
                <CardDescription>
                  Set up custom hiring stages and let the system guide candidates through your process automatically.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-accent rounded-lg flex items-center justify-center mb-4">
                  <BarChart3 className="h-6 w-6" />
                </div>
                <CardTitle>Hiring Analytics</CardTitle>
                <CardDescription>
                  Track your hiring pipeline with detailed analytics and insights into your recruitment process.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-accent rounded-lg flex items-center justify-center mb-4">
                  <Users className="h-6 w-6" />
                </div>
                <CardTitle>Team Collaboration</CardTitle>
                <CardDescription>
                  Collaborate with your team on candidate evaluation with comments, ratings, and shared feedback.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-accent rounded-lg flex items-center justify-center mb-4">
                  <Shield className="h-6 w-6" />
                </div>
                <CardTitle>Data Security</CardTitle>
                <CardDescription>
                  Your candidate data is encrypted and secure. We take privacy and data protection seriously.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20">
        <div className="container px-4 max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-xl text-muted-foreground">Simple steps to get started with AI-powered recruitment</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-primary-foreground">1</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Create Job Posting</h3>
              <p className="text-muted-foreground">
                Set up your job posting with requirements and let candidates apply through our platform.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-primary-foreground">2</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">AI Screens Applications</h3>
              <p className="text-muted-foreground">
                Our AI automatically analyzes resumes and ranks candidates based on your job requirements.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-primary-foreground">3</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Review & Hire</h3>
              <p className="text-muted-foreground">
                Review AI recommendations, collaborate with your team, and make informed hiring decisions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section - Coming Soon */}
      <section id="pricing" className="py-20 bg-accent/50">
        <div className="container px-4 max-w-7xl mx-auto">
          <div className="text-center">
            <Badge variant="outline" className="mb-6 px-4 py-2">
              <Clock className="h-4 w-4 mr-2" />
              Coming Soon
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Pricing</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              We&apos;re working on simple, transparent pricing plans that will be announced soon.
              Join our waitlist to be the first to know when the plans are available.
            </p>
          </div>
        </div>
      </section>

      {/* Commented out detailed pricing cards for now */}
      {/* 
      <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
        <Card className="border-2">
          <CardHeader className="text-center pb-8">
            <CardTitle className="text-2xl">Starter</CardTitle>
            <CardDescription>Perfect for trying out AI screening</CardDescription>
            <div className="mt-4">
              <span className="text-4xl font-bold">$20</span>
              <span className="text-muted-foreground">/month</span>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                100 AI screenings/month
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Job Board
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 border-primary/20 relative">
          <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
            <Badge className="bg-primary text-primary-foreground">Most Popular</Badge>
          </div>
          <CardHeader className="text-center pb-8">
            <CardTitle className="text-2xl">Professional</CardTitle>
            <CardDescription>For growing teams</CardDescription>
            <div className="mt-4">
              <span className="text-4xl font-bold">$199</span>
              <span className="text-muted-foreground">/month</span>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Everything in Starter
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                2000 AI screenings/month
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Email support
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2">
          <CardHeader className="text-center pb-8">
            <CardTitle className="text-2xl">Enterprise</CardTitle>
            <CardDescription>For large organizations</CardDescription>
            <div className="mt-4">
              <span className="text-4xl font-bold">Custom</span>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Unlimited AI screenings
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Priority support
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
      */}

      {/* CTA Section */}
      <section id="waitlist" className="py-20 ">
        <div className="container px-4 max-w-7xl mx-auto">
          <div className="text-center">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Join the Waitlist</h2>
            <p className="text-xl mb-8 text-muted-foreground max-w-2xl mx-auto">
              Be the first to know when Marco launches and get exclusive early access.
            </p>
            <WaitlistForm />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t bg-accent/50">
        <div className="container px-4 max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Rabbit className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="font-bold text-xl">Marco </span>
            </div>

            <p className="text-sm text-muted-foreground">&copy; 2024 Marco. All rights reserved.</p>
          </div>
        </div>
      </footer>
      <Toaster />
    </div>
  )
}
