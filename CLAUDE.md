# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- `npm run dev` - Start development server with Turbopack (preferred for fast builds)
- `npm run build` - Production build
- `npm run lint` - Run ESLint
- `npm start` - Start production server

## Project Architecture

**Marco** is an AI-powered recruitment platform built as a B2B SaaS application using Next.js 15 with App Router.

### Tech Stack
- **Framework**: Next.js 15.3.3 with App Router, React 19, TypeScript (strict mode)
- **UI**: shadcn/ui components, Radix UI primitives, Tailwind CSS v4
- **Backend**: Supabase (PostgreSQL with real-time features and authentication)
- **Forms**: React Hook Form with Zod validation
- **Icons**: Lucide React
- **Animations**: Motion library and custom Aurora/Magic UI components
- **Package Manager**: PNPM

### Key Architecture Patterns

**Server-Side First**: Fetch data on the server whenever possible. Separate server and client components appropriately with explicit client components marked with "use client".

**Authentication Flow**: 
- Middleware-based auth using Supabase SSR with session management
- Server (`@/lib/supabase/server`) and client (`@/lib/supabase/client`) Supabase clients
- Protected dashboard routes with user context via `getUserData()` service

**File Structure Conventions**:
- `content.tsx` - Main page content components
- `loading.tsx` - Loading states and skeletons
- `client.tsx` - Client-side interactive components
- Server actions in dedicated `@/lib/actions/` directory

### Database Schema (Supabase)

**Core Entities**:
- `organizations` - Company/organization data with multi-tenant support
- `users_organizations` - Many-to-many user-organization relationships
- `jobs` - Job postings with AI recommendation configuration
- `applications` - Candidate applications with AI screening status
- `application_recommendations` - AI analysis results and recommendations
- `documents` - File attachments (resumes, cover letters)

**AI Integration**: The platform includes built-in AI recommendation systems for application screening with configurable prompts per job posting and auto-run capabilities.

### Directory Structure

```
/src/app/                     # Next.js App Router pages
├── api/documents/[id]/       # Document handling endpoints
├── dashboard/                # Protected admin area
│   ├── applications/[id]/    # Application management
│   ├── jobs/                 # Job posting management
│   ├── organization/         # Org settings (departments, locations)
│   └── settings/             # User/org settings
├── jobs/[org]/              # Public job listings by organization
└── login/                   # Authentication pages

/src/components/             # Reusable UI components
├── ui/                     # shadcn/ui base components
└── magicui/               # Custom animated components

/src/lib/                   # Business logic and utilities
├── actions/               # Server actions for forms
├── services/              # Business logic (auth, jobs)
├── supabase/             # Database client configuration
└── types/                # TypeScript definitions
```

### UI Guidelines

- **Always use shadcn/ui for user interfaces** - established component library with consistent design
- Use sonner for toasts (Toast is deprecated)
- Maintain clean and professional aesthetic
- Provide loading states for both server and client loading using proper skeleton components
- Use absolute imports with `@/` path mapping

### Development Notes

- Project is not in production yet so database migrations can be done without concern for data loss
- Use Supabase MCP for database schema changes
- Include appropriate RLS policies when creating new tables
- TypeScript strict mode is enabled - maintain type safety
- Turbopack is configured for fast development builds