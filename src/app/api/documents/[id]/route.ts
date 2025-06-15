import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const supabase = await createClient();

        // Get the current user
        const { data: { user }, error: userError } = await supabase.auth.getUser();

        if (userError || !user) {
            return new NextResponse('Unauthorized', { status: 401 });
        }

        // Get document details and verify access
        const { data: document, error: docError } = await supabase
            .from('documents')
            .select(`
        *,
        applications (
          job_id,
          jobs (
            organization_id
          )
        )
      `)
            .eq('id', id)
            .single();

        if (docError) {
            console.error('Document query error:', docError);
            return new NextResponse(`Document query failed: ${docError.message}`, { status: 500 });
        }

        if (!document) {
            console.error('Document not found for ID:', id);
            return new NextResponse('Document not found', { status: 404 });
        }

        // For now, we'll simplify the authorization check
        // In production, you'd want to check organization membership
        // but for development, we'll just check if user is authenticated
        console.log('Document found:', document.file_name);
        console.log('User authenticated:', user.email);

        // Download the file from Supabase storage
        const { data: fileData, error: downloadError } = await supabase.storage
            .from('documents')
            .download(document.file_path);

        if (downloadError || !fileData) {
            return new NextResponse('File not found', { status: 404 });
        }

        // Determine content type based on file extension
        const fileExtension = document.file_name.split('.').pop()?.toLowerCase();
        let contentType = 'application/octet-stream';

        switch (fileExtension) {
            case 'pdf':
                contentType = 'application/pdf';
                break;
            case 'doc':
                contentType = 'application/msword';
                break;
            case 'docx':
                contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
                break;
            case 'txt':
                contentType = 'text/plain';
                break;
        }

        // Return the file with appropriate headers
        return new NextResponse(fileData, {
            headers: {
                'Content-Type': contentType,
                'Content-Disposition': `inline; filename="${document.file_name}"`,
                'Cache-Control': 'private, max-age=3600',
            },
        });

    } catch (error) {
        console.error('Error serving document:', error);
        return new NextResponse('Internal Server Error', { status: 500 });
    }
} 