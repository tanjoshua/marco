# Migration Guide: Supabase to WorkOS + Drizzle + Neon + Vercel Blob

This guide outlines the migration from Supabase to WorkOS authentication, Drizzle ORM with Neon PostgreSQL, and Vercel Blob storage.

## Migration Overview

### What Was Changed

1. **Authentication**: Supabase Auth → WorkOS AuthKit
2. **User/Org Management**: Local database tables → WorkOS APIs
3. **Database ORM**: Supabase Client → Drizzle ORM
4. **Database**: Supabase PostgreSQL → Neon PostgreSQL
5. **File Storage**: Supabase Storage → Vercel Blob
6. **Server Actions**: Converted API routes to server actions where appropriate

### File Structure Changes

#### New Files Created
- `src/lib/db/index.ts` - Drizzle database connection
- `src/lib/db/schema.ts` - Database schema (no users/orgs tables - using WorkOS)
- `src/lib/db/migrate.ts` - Migration runner
- `src/lib/services/workos-auth-service.ts` - WorkOS authentication service
- `src/lib/services/blob-storage-service.ts` - Vercel Blob storage service
- `src/lib/services/job-service-drizzle.ts` - Job service using Drizzle + WorkOS
- `src/lib/actions/*-drizzle.ts` - Updated server actions using Drizzle + WorkOS
- `drizzle.config.ts` - Drizzle configuration

#### Modified Files
- `src/app/dashboard/layout.tsx` - Updated to use WorkOS auth service
- `src/components/app-sidebar.tsx` - Updated for new auth data structure
- `src/middleware.ts` - Already using WorkOS middleware
- `package.json` - Added Drizzle and Neon dependencies

### Environment Variables

Your `.env.local` should contain:

```env
# WorkOS (already configured)
WORKOS_CLIENT_ID=your_client_id
WORKOS_API_KEY=your_api_key
WORKOS_COOKIE_PASSWORD=your_cookie_password
NEXT_PUBLIC_WORKOS_REDIRECT_URI=http://localhost:3000/callback

# Neon Database (already configured)
DATABASE_URL=your_neon_database_url

# Vercel Blob Storage (add these)
BLOB_READ_WRITE_TOKEN=your_vercel_blob_token

# Legacy Supabase (can be removed after migration)
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

**Note**: You'll need to set up Vercel Blob storage and get the `BLOB_READ_WRITE_TOKEN` from your Vercel dashboard.

## Migration Steps

### 1. Generate and Run Database Migrations

```bash
# Generate migration files
pnpm db:generate

# Run migrations to create tables
pnpm db:migrate

# Or push schema directly (for development)
pnpm db:push
```

### 2. Database Schema Changes

**Important**: The new schema removes local user and organization tables:

**Removed Tables**:
- `organizations` (now managed by WorkOS)
- `users_organizations` (now managed by WorkOS)

**Updated Tables**:
All `organization_id` fields now store WorkOS organization IDs (text) instead of UUIDs.

**Data Migration Steps**:
1. Export existing data from Supabase
2. Map local organization IDs to WorkOS organization IDs
3. Update all foreign key references
4. Import data into Neon database

### 3. Update Component Imports

Replace old service imports throughout your codebase:

```typescript
// OLD
import { getUserData } from "@/lib/services/auth-service"
import { createJob } from "@/lib/services/job-service"

// NEW
import { getUserData } from "@/lib/services/workos-auth-service"
import { createJob } from "@/lib/services/job-service-drizzle"
```

### 4. Update Server Actions

Replace old action imports:

```typescript
// OLD
import { submitApplication } from "@/lib/actions/application-actions"

// NEW
import { submitApplication } from "@/lib/actions/application-actions-drizzle"
```

### 5. Set Up Vercel Blob Storage

File upload has been migrated to Vercel Blob storage:

1. **Enable Vercel Blob**: Go to your Vercel dashboard → Storage → Create Blob store
2. **Get Token**: Copy the `BLOB_READ_WRITE_TOKEN` to your `.env.local`
3. **File Upload**: Already implemented in `src/lib/services/blob-storage-service.ts`

The migration includes:
- File type validation (PDF, DOC, DOCX, TXT)
- File size validation (5MB limit)
- Organized file paths by organization/job
- Public access URLs for document downloads

Example usage:
```typescript
import { uploadFile } from '@/lib/services/blob-storage-service'

const result = await uploadFile(file, organizationId, jobId, 'resume')
// Returns: { url, pathname, downloadUrl }
```

## Testing the Migration

### 1. Authentication Flow
- Test login/logout with WorkOS
- Verify user data retrieval
- Check organization access

### 2. Database Operations
- Test job creation/updating
- Test application submission
- Verify stage management

### 3. File Operations
- Test document upload (once implemented)
- Test document retrieval

## Rollback Plan

If issues occur during migration:

1. Revert to previous commit
2. Update environment variables back to Supabase
3. Restore original service imports

## Performance Considerations

1. **Database Queries**: Drizzle queries are more explicit - review for optimization
2. **Connection Pooling**: Neon provides built-in connection pooling
3. **Caching**: Consider implementing Redis for frequently accessed data

## Security Notes

1. **Row Level Security**: Implement authorization checks in server actions
2. **Organization Access**: Verify user belongs to organization before data access
3. **File Security**: Implement proper access controls for file uploads/downloads

## Next Steps

1. Implement file upload functionality
2. Add database indexes for performance
3. Set up monitoring and logging
4. Consider implementing database backup strategy
5. Remove old Supabase dependencies after thorough testing

## Troubleshooting

### Common Issues

1. **Database Connection Errors**: Check DATABASE_URL format
2. **Authentication Issues**: Verify WorkOS configuration
3. **Migration Errors**: Ensure proper schema definition

### Debug Commands

```bash
# Check database connection
pnpm db:studio

# View generated SQL
pnpm db:generate --verbose

# Reset database (development only)
pnpm db:push --force
```