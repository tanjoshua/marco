'use server'

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

// Server Action using FormData
export async function submitApplication(formData: FormData) {
    try {
        const supabase = await createClient();

        // Extract form data
        const job_id = formData.get('job_id') as string;
        const applicant_name = formData.get('applicant_name') as string;
        const applicant_email = formData.get('applicant_email') as string;
        const resumeFile = formData.get('resume_file') as File | null;
        const documentType = formData.get('document_type') as string;

        // Validate required fields
        if (!job_id || !applicant_name || !applicant_email) {
            return {
                success: false,
                error: 'Missing required fields'
            };
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(applicant_email)) {
            return {
                success: false,
                error: 'Invalid email format'
            };
        }

        // Check if job exists and is published, and get organization slug
        const { data: job, error: jobError } = await supabase
            .from('jobs')
            .select(`
                id, 
                status,
                organization_id,
                organizations(slug)
            `)
            .eq('id', job_id)
            .single();

        if (jobError || !job) {
            return {
                success: false,
                error: 'Job not found'
            };
        }

        if (job.status !== 'published') {
            return {
                success: false,
                error: 'Job is not accepting applications'
            };
        }

        // Check for duplicate application
        const { data: existingApp } = await supabase
            .from('applications')
            .select('id')
            .eq('job_id', job_id)
            .eq('applicant_email', applicant_email)
            .single();

        if (existingApp) {
            return {
                success: false,
                error: 'You have already applied for this position'
            };
        }

        // Try to upload document first (if provided) - fail early if this doesn't work
        let uploadedFileUrl = null;
        if (resumeFile && resumeFile.size > 0) {
            try {
                // Generate unique filename
                const timestamp = Date.now();
                const fileExtension = resumeFile.name.split('.').pop();
                const fileName = `${documentType}_${timestamp}.${fileExtension}`;
                const orgSlug = (job.organizations as unknown as { slug: string } | null)?.slug;
                const filePath = `${orgSlug}/jobs/${job_id}/applications/${timestamp}/${fileName}`;

                // Upload file to Supabase storage
                const { data: uploadData, error: uploadError } = await supabase.storage
                    .from('documents')
                    .upload(filePath, resumeFile, {
                        cacheControl: '3600',
                        upsert: false
                    });

                if (uploadError) {
                    console.error('File upload error:', uploadError);
                    return {
                        success: false,
                        error: 'Failed to upload document. Please try again.'
                    };
                }

                // Store the bucket path instead of the full URL
                uploadedFileUrl = uploadData.path;
            } catch (error) {
                console.error('Error uploading document:', error);
                return {
                    success: false,
                    error: 'Failed to upload document. Please try again.'
                };
            }
        }

        // Create application (only after successful file upload if file was provided)
        const { data: application, error: appError } = await supabase
            .from('applications')
            .insert([{
                job_id,
                organization_id: job.organization_id,
                applicant_name,
                applicant_email,
                status: 'submitted'
            }])
            .select()
            .single();

        if (appError || !application) {
            console.error('Application creation error:', appError);
            return {
                success: false,
                error: 'Failed to create application'
            };
        }

        // If we uploaded a document, create the document record
        if (uploadedFileUrl) {
            const { error: docError } = await supabase
                .from('documents')
                .insert({
                    application_id: application.id,
                    organization_id: job.organization_id,
                    file_name: resumeFile!.name,
                    file_path: uploadedFileUrl,
                    document_type: documentType
                });

            if (docError) {
                console.error('Document creation error:', docError);
                // Don't fail the application if document linking fails
            }
        }

        // Revalidate any cached data
        revalidatePath('/dashboard/jobs');
        revalidatePath(`/dashboard/jobs/${job_id}`);

        return {
            success: true,
            application: {
                id: application.id,
                job_id: application.job_id,
                applicant_name: application.applicant_name,
                applicant_email: application.applicant_email,
                status: application.status,
                created_at: application.created_at
            }
        };

    } catch (error) {
        console.error('Application submission error:', error);
        return {
            success: false,
            error: 'Internal server error'
        };
    }
} 