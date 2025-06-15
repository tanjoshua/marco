import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Application, Job, Document } from "@/lib/types/database";
import ApplicationDetailClient from "./client";

interface ApplicationDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ApplicationDetailPage({ params }: ApplicationDetailPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  // Fetch application with job data
  const { data: applicationData, error: appError } = await supabase
    .from('applications')
    .select(`
      *,
      jobs (*)
    `)
    .eq('id', id)
    .single();

  if (appError || !applicationData) {
    notFound();
  }

  // Fetch documents for this application
  const { data: documents } = await supabase
    .from('documents')
    .select('*')
    .eq('application_id', id)
    .order('created_at', { ascending: false });

  return (
    <ApplicationDetailClient
      application={applicationData}
      job={applicationData.jobs}
      documents={documents || []}
    />
  );
}
