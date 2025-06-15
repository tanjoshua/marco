export type Organization = {
  id: string;
  name: string;
  created_at: string;
  slug: string;
};

export type UsersOrganization = {
  id: string;
  user_id: string;
  organization_id: string;
  created_at: string;
};

export type OrganizationLocation = {
  id: string;
  organization_id: string;
  name: string;
  created_at: string;
};

export type OrganizationDepartment = {
  id: string;
  organization_id: string;
  name: string;
  created_at: string;
};

export type Job = {
  id: string;
  organization_id: string;
  title: string;
  description: string;
  location?: string | null;
  job_type: string;
  department?: string | null;
  status: 'draft' | 'published' | 'closed';
  published_at?: string | null;
  created_at: string;
};

export type Application = {
  id: string;
  job_id: string;
  applicant_name: string;
  applicant_email: string;
  status: 'submitted' | 'under_review' | 'interview' | 'accepted' | 'rejected';
  created_at: string;
};

export type Document = {
  id: string;
  application_id: string;
  file_name: string;
  file_path: string;
  document_type: string;
  created_at: string;
};
