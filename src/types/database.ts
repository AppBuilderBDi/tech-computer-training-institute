export type Language = 'en' | 'bn';

export type UserRole = 'student' | 'admin' | 'super_admin';

export type ApplicationStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'certificate_issued';

export type DocumentType =
  | 'student_photo'
  | 'nid_front'
  | 'nid_back'
  | 'academic_certificate'
  | 'other';

export type NidAvailability = 'available' | 'not_available' | 'birth_certificate';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  preferred_language: Language;
  created_at: string;
  updated_at: string;
}

export interface Student {
  id: string;
  user_id: string;
  student_code: string;
  full_name: string;
  father_name: string | null;
  mother_name: string | null;
  date_of_birth: string | null;
  gender: string | null;
  birthplace: string | null;
  present_address: string | null;
  permanent_address: string | null;
  phone: string | null;
  email: string;
  educational_info: string | null;
  photo_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  code: string;
  title_en: string;
  title_bn: string;
  duration_en: string;
  duration_bn: string;
  description_en: string;
  description_bn: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  application_number: string;
  student_id: string;
  user_id: string;
  course_id: string | null;
  course_name_snapshot: string;
  course_duration_snapshot: string;
  full_name: string;
  father_name: string;
  mother_name: string;
  date_of_birth: string;
  gender: string | null;
  birthplace: string;
  present_address: string;
  permanent_address: string;
  educational_info: string;
  nid_availability: NidAvailability;
  nid_number_private: string | null;
  consent_accepted: boolean;
  consent_accepted_at: string;
  status: ApplicationStatus;
  admin_notes: string | null;
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudentDocument {
  id: string;
  application_id: string;
  user_id: string;
  document_type: DocumentType;
  storage_bucket: string;
  storage_path: string;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  created_at: string;
  updated_at: string;
}

export interface Certificate {
  id: string;
  certificate_id: string;
  verification_token: string;
  application_id: string;
  student_id: string;
  course_id: string | null;
  student_name: string;
  father_name: string;
  mother_name: string;
  course_name: string;
  course_duration: string;
  grade_result: string;
  issue_date: string;
  photo_approved_public: boolean;
  public_photo_path: string | null;
  status: 'valid' | 'revoked';
  revoked_at: string | null;
  revoked_reason: string | null;
  revoked_by: string | null;
  issued_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface InstituteSettings {
  id: string;
  name_bn: string;
  name_en: string;
  address_en: string;
  address_bn: string;
  phone: string;
  email: string;
  website: string;
  logo_path: string | null;
  seal_path: string | null;
  signature_path: string | null;
  authorized_signatory_name: string;
  authorized_signatory_title: string;
  certificate_title_en: string;
  certificate_title_bn: string;
  template_accent_color: string;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicVerificationRecord {
  certificate_id: string;
  verification_token: string;
  student_name: string;
  father_name: string;
  mother_name: string;
  course_name: string;
  course_duration: string;
  grade_result: string;
  issue_date: string;
  status: 'valid' | 'revoked';
  revoked_at: string | null;
  revoked_reason: string | null;
  photo_approved_public: boolean;
  public_photo_path: string | null;
  institute_name_bn: string;
  institute_name_en: string;
  institute_address_en: string;
  institute_address_bn: string;
  institute_phone: string;
  institute_email: string;
  institute_logo_path: string | null;
  institute_seal_path: string | null;
  institute_signature_path: string | null;
  authorized_signatory_name: string;
  authorized_signatory_title: string;
  certificate_title_en: string;
  certificate_title_bn: string;
  template_accent_color: string;
}
