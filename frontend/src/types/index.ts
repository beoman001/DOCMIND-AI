export type Role = 'student' | 'teacher';

export type StudentStatus =
  | 'INVITED'
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'REVISIONS_REQUESTED'
  | 'APPROVED'
  | 'ETLAB_EXPORTED';

export type DocumentStatus =
  | 'NOT_UPLOADED'
  | 'UPLOADED'
  | 'PROCESSING'
  | 'NEEDS_REUPLOAD'
  | 'VALID'
  | 'EXTRACTED'
  | 'VERIFIED';

export interface UserSession {
  token: string;
  role: Role;
  userId: string;
  name: string;
}

export interface ChecklistItem {
  document_type: string;
  display_name: string;
  required: boolean;
  applicable_condition?: string;
  status: DocumentStatus;
  document_id?: string;
  quality_message?: string;
  updated_at?: string;
}

export interface StudentProfileOverview {
  id: string;
  name: string;
  phone_number: string;
  status: StudentStatus;
  batch_name: string;
  profile_completion_percentage: number;
  documents_uploaded_count: number;
  total_required_documents_count: number;
  fields_filled_count: number;
  total_fields_count: number;
  fields_verified_count: number;
  revision_reason?: string;
  checklist: ChecklistItem[];
}

export interface ProfileField {
  id: string;
  field_name: string;
  display_name: string;
  category: string;
  data_type: string;
  value?: string;
  confidence_score: number;
  source_document_type?: string;
  is_verified: boolean;
  edited_by_student: boolean;
  edited_by_teacher: boolean;
  has_validation_conflict: boolean;
  validation_error_message?: string;
  editable_by_student: boolean;
}

export interface BatchItem {
  id: string;
  name: string;
  academic_year: string;
  student_count: number;
  created_at: string;
}

export interface StudentItem {
  id: string;
  batch_id: string;
  batch_name: string;
  name: string;
  phone_number: string;
  status: StudentStatus;
  completed_fields_count: number;
  total_fields_count: number;
  completion_percentage: number;
  created_at: string;
}

export interface DashboardStats {
  total_students: number;
  completed: number;
  needs_review: number;
  revisions_requested: number;
  approved: number;
  export_ready: number;
}

export interface DocumentReviewItem {
  id: string;
  document_type: string;
  original_filename: string;
  mime_type?: string;
  quality_status?: string;
  quality_message?: string;
  status: string;
  signed_url: string;
  version: number;
  uploaded_at: string;
}

export interface AuditLogItem {
  id: string;
  actor: string;
  actor_role: string;
  student_id?: string;
  batch_id?: string;
  action: string;
  field?: string;
  old_value?: string;
  new_value?: string;
  source_document_id?: string;
  reason?: string;
  timestamp: string;
}
