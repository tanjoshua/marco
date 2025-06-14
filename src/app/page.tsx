"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from "@/components/theme-toggle"
import Link from "next/link"
import { Target, Clock, Users, Shield, Zap, CheckCircle, ArrowRight, BarChart3, Rocket, Search } from "lucide-react"

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between px-4 max-w-7xl mx-auto">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary dark:bg-primary-foreground rounded-lg flex items-center justify-center">
                <Target className="h-5 w-5 text-primary-foreground dark:text-primary" />
              </div>
              <span className="font-bold text-xl">Marco Recruit</span>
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
                href="#demo"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                Demo
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Button variant="ghost" asChild className="hidden sm:flex">
              <Link href="/login">Sign In</Link>
            </Button>
            <Button asChild className="bg-primary hover:bg-primary/90 dark:bg-primary-foreground dark:hover:bg-primary-foreground/90 dark:text-primary">
              <Link href="#demo">Get Early Access</Link>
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
              Now in Early Access
            </Badge>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight mb-6">
              AI-Powered
              <span className="block">Recruitment Platform</span>
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
              Marco Recruit uses AI to screen candidates, analyze applications, and streamline your hiring process.
              Built for modern teams who want to hire more efficiently.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Button
                size="lg"
                className="text-lg px-8 py-6 bg-primary hover:bg-primary/90 dark:bg-primary-foreground dark:hover:bg-primary-foreground/90 dark:text-primary"
                asChild
              >
                <Link href="#demo">
                  Get Early Access
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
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
                <Target className="h-4 w-4" />
                AI-Powered
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-gray-50 dark:bg-gray-900/20">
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
                <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center mb-4">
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
                <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center mb-4">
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
                <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center mb-4">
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
                <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center mb-4">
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
                <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center mb-4">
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
                <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center mb-4">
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
              <div className="w-16 h-16 bg-primary dark:bg-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-primary-foreground dark:text-primary">1</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Create Job Posting</h3>
              <p className="text-muted-foreground">
                Set up your job posting with requirements and let candidates apply through our platform.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-primary dark:bg-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-primary-foreground dark:text-primary">2</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">AI Screens Applications</h3>
              <p className="text-muted-foreground">
                Our AI automatically analyzes resumes and ranks candidates based on your job requirements.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-primary dark:bg-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-primary-foreground dark:text-primary">3</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Review & Hire</h3>
              <p className="text-muted-foreground">
                Review AI recommendations, collaborate with your team, and make informed hiring decisions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 bg-gray-50 dark:bg-gray-900/20">
        <div className="container px-4 max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Early Access Pricing</h2>
            <p className="text-xl text-muted-foreground">
              Special pricing for early adopters. No long-term contracts required.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <Card className="border-2">
              <CardHeader className="text-center pb-8">
                <CardTitle className="text-2xl">Starter</CardTitle>
                <CardDescription>Perfect for trying out AI screening</CardDescription>
                <div className="mt-4">
                  <span className="text-4xl font-bold">Free</span>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    20 AI screenings/month
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Basic candidate matching
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Simple job posting
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Email support
                  </li>
                </ul>
                <Button className="w-full mt-8" variant="outline">
                  Get Started Free
                </Button>
              </CardContent>
            </Card>

            <Card className="border-2 border-primary dark:border-primary-foreground relative">
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                <Badge className="bg-primary dark:bg-primary-foreground dark:text-black">Most Popular</Badge>
              </div>
              <CardHeader className="text-center pb-8">
                <CardTitle className="text-2xl">Professional</CardTitle>
                <CardDescription>For growing teams</CardDescription>
                <div className="mt-4">
                  <span className="text-4xl font-bold">$99</span>
                  <span className="text-muted-foreground">/month</span>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    200 AI screenings/month
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Advanced candidate matching
                  </li>
                  <li className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    Team collaboration (coming soon)
                  </li>
                  <li className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    Custom workflows (coming soon)
                  </li>
                  <li className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    Analytics dashboard (coming soon)
                  </li>
                </ul>
                <Button className="w-full mt-8 bg-primary hover:bg-primary/90 dark:bg-primary-foreground dark:hover:bg-primary-foreground/90 dark:text-primary">
                  Get Early Access
                </Button>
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
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Custom integrations
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Dedicated account manager
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    SLA guarantees
                  </li>
                </ul>
                <Button className="w-full mt-8" variant="outline">
                  Contact Us
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section id="demo" className="py-20 bg-primary dark:bg-primary-foreground">
        <div className="container px-4 max-w-7xl mx-auto">
          <div className="text-center text-primary-foreground dark:text-primary">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Ready to Get Started?</h2>
            <p className="text-xl mb-8 opacity-90 max-w-2xl mx-auto">
              Join our early access program and help shape the future of AI-powered recruitment.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90 text-lg px-8 py-6"
              >
                Get Early Access
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </div>
            <p className="text-sm mt-4 opacity-75">No credit card required • Cancel anytime • Setup in minutes</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t">
        <div className="container px-4 max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary dark:bg-primary-foreground rounded-lg flex items-center justify-center">
                <Target className="h-5 w-5 text-primary-foreground dark:text-primary" />
              </div>
              <span className="font-bold text-xl">Marco Recruit</span>
            </div>

            <p className="text-sm text-muted-foreground">&copy; 2024 Marco Recruit. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
