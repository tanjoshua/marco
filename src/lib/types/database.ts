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
  location_id: string;
  job_type: string;
  department_id: string;
  status: 'draft' | 'published' | 'closed';
  ai_recommendation_autorun: boolean;
  ai_recommendation_system_prompt?: string | null;
  published_at?: string | null;
  created_at: string;
};

export type JobWithRelations = Job & {
  organization_locations: {
    id: string;
    name: string;
  };
  organization_departments: {
    id: string;
    name: string;
  };
};

export type Application = {
  id: string;
  job_id: string;
  organization_id: string;
  applicant_name: string;
  applicant_email: string;
  status: 'submitted' | 'under_review' | 'interview' | 'accepted' | 'rejected';
  ai_recommendation_status: 'not_started' | 'processing' | 'completed';
  created_at: string;
};

export type ApplicationRecommendation = {
  id: string;
  application_id: string;
  organization_id: string;
  formatted_application: string;
  recommendation: 'move_to_next_stage' | 'maybe' | 'no';
  recommendation_justification: string;
  user_accepted_recommendation: boolean;
  created_at: string;
  updated_at: string;
};

export type Document = {
  id: string;
  application_id: string;
  organization_id: string;
  file_name: string;
  file_path: string;
  document_type: string;
  created_at: string;
};
