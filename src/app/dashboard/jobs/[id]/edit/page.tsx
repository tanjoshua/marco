import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Job } from "@/lib/types/database";
import EditJobClient from "./client";

interface EditJobPageProps {
    params: Promise<{ id: string }>;
}

export default async function EditJobPage({ params }: EditJobPageProps) {
    const { id } = await params;
    const supabase = await createClient();

    // Fetch job details
    const { data: job, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', id)
        .single();

    if (error || !job) {
        notFound();
    }

    return <EditJobClient job={job} />;
}
