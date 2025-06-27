import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@workos-inc/authkit-nextjs'
import { workos } from '@/lib/workos'
import { db } from '@/lib/db'
import { documents, applications } from '@/lib/db/schema/applications'
import { eq } from 'drizzle-orm'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    // Get the current user from WorkOS
    const userInfo = await withAuth({ ensureSignedIn: true })
    if (!userInfo || !userInfo.user) {
      return new NextResponse('Unauthorized', { status: 401 })
    }

    const user = userInfo.user

    // Get document details and verify access
    const documentResult = await db
      .select({
        id: documents.id,
        fileName: documents.fileName,
        filePath: documents.filePath,
        documentType: documents.documentType,
        organizationId: documents.organizationId,
      })
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1)

    if (documentResult.length === 0) {
      console.error('Document not found for ID:', id)
      return new NextResponse('Document not found', { status: 404 })
    }

    const document = documentResult[0]

    // Get organization ID from user's active organization
    const organizationId = userInfo.organizationId
    if (!organizationId) {
      return new NextResponse('No organization access', { status: 403 })
    }

    // Verify user has access to this organization
    if (document.organizationId !== organizationId) {
      console.error('User does not have access to organization')
      return new NextResponse('Access denied', { status: 403 })
    }

    console.log('Document found:', document.fileName)
    console.log('User authenticated:', user.email)

    // Since we're using Vercel Blob, the filePath is already a URL
    // We can redirect to the blob URL directly
    return NextResponse.redirect(document.filePath)

  } catch (error) {
    console.error('Error serving document:', error)
    return new NextResponse('Internal Server Error', { status: 500 })
  }
} 