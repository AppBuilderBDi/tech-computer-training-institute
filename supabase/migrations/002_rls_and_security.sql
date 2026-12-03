-- 002_rls_and_security.sql
-- Row Level Security, server-side role verification, auto-student provisioning, and safe public verification RPC.

-- Helper function: checks verified admin or super_admin role in user_roles
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('admin', 'super_admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- Helper function: checks super_admin role
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'super_admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- Automatically provision profile, student record, and default 'student' role on auth.users signup.
-- Never accepts client-supplied admin roles.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_full_name TEXT;
  v_phone TEXT;
  v_student_code TEXT;
BEGIN
  v_full_name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(NEW.email, '@', 1));
  v_phone := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'phone'), '');
  v_student_code := 'TT-' || to_char(now(), 'YYYY') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 6));

  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (NEW.id, v_full_name, NEW.email, v_phone)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student')
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.students (user_id, student_code, full_name, phone, email)
  VALUES (NEW.id, v_student_code, v_full_name, v_phone, NEW.email)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enable RLS on all 9 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institute_settings ENABLE ROW LEVEL SECURITY;

-- 1. profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 2. user_roles policies (read own role; only super_admin can mutate roles)
CREATE POLICY "Users can read own role or admin reads all" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Only super_admin can insert roles" ON public.user_roles
  FOR INSERT WITH CHECK (public.is_super_admin());

CREATE POLICY "Only super_admin can update roles" ON public.user_roles
  FOR UPDATE USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- 3. students policies
CREATE POLICY "Students view own record and admins view all" ON public.students
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Students update own record" ON public.students
  FOR UPDATE USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Students insert own record" ON public.students
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 4. courses policies
CREATE POLICY "Public can view active courses and admins view all" ON public.courses
  FOR SELECT USING (is_active = true OR public.is_admin());

CREATE POLICY "Only admins can insert courses" ON public.courses
  FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "Only admins can update courses" ON public.courses
  FOR UPDATE USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Only admins can delete courses" ON public.courses
  FOR DELETE USING (public.is_admin());

-- 5. applications policies
CREATE POLICY "Students view own applications and admins view all" ON public.applications
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Students can submit pending applications" ON public.applications
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND status = 'pending'
    AND consent_accepted = true
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );

CREATE POLICY "Only admins can update applications" ON public.applications
  FOR UPDATE USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 6. documents policies
CREATE POLICY "Students view own documents and admins view all" ON public.documents
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Students upload own documents" ON public.documents
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Only admins can delete documents" ON public.documents
  FOR DELETE USING (public.is_admin());

-- 7. certificates policies
-- Public cannot SELECT * from certificates directly; public uses verify_certificate_public() RPC.
CREATE POLICY "Students view own certificates and admins view all" ON public.certificates
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = certificates.student_id AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "Only admins can issue certificates" ON public.certificates
  FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "Only admins can update or revoke certificates" ON public.certificates
  FOR UPDATE USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 8. audit_logs policies (append-only for admins)
CREATE POLICY "Only admins can view audit logs" ON public.audit_logs
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Only admins can insert audit logs" ON public.audit_logs
  FOR INSERT WITH CHECK (public.is_admin() AND auth.uid() = actor_id);

-- 9. institute_settings policies
CREATE POLICY "Public can read institute settings" ON public.institute_settings
  FOR SELECT USING (true);

CREATE POLICY "Only admins can update institute settings" ON public.institute_settings
  FOR UPDATE USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Only admins can insert institute settings" ON public.institute_settings
  FOR INSERT WITH CHECK (public.is_admin());

-- Public Verification RPC:
-- Safely looks up a certificate by certificate_id OR verification_token.
-- Never returns NID numbers, NID image paths, addresses, phone numbers, or email addresses.
CREATE OR REPLACE FUNCTION public.verify_certificate_public(p_query TEXT)
RETURNS TABLE (
  certificate_id TEXT,
  verification_token TEXT,
  student_name TEXT,
  father_name TEXT,
  mother_name TEXT,
  course_name TEXT,
  course_duration TEXT,
  grade_result TEXT,
  issue_date DATE,
  status TEXT,
  revoked_at TIMESTAMPTZ,
  revoked_reason TEXT,
  photo_approved_public BOOLEAN,
  public_photo_path TEXT,
  institute_name_bn TEXT,
  institute_name_en TEXT,
  institute_address_en TEXT,
  institute_address_bn TEXT,
  institute_phone TEXT,
  institute_email TEXT,
  institute_logo_path TEXT,
  institute_seal_path TEXT,
  institute_signature_path TEXT,
  authorized_signatory_name TEXT,
  authorized_signatory_title TEXT,
  certificate_title_en TEXT,
  certificate_title_bn TEXT,
  template_accent_color TEXT
) AS $$
DECLARE
  v_clean_query TEXT;
BEGIN
  v_clean_query := NULLIF(TRIM(p_query), '');
  IF v_clean_query IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    c.certificate_id,
    c.verification_token,
    c.student_name,
    c.father_name,
    c.mother_name,
    c.course_name,
    c.course_duration,
    c.grade_result,
    c.issue_date,
    c.status,
    c.revoked_at,
    c.revoked_reason,
    c.photo_approved_public,
    CASE WHEN c.photo_approved_public THEN c.public_photo_path ELSE NULL END AS public_photo_path,
    i.name_bn,
    i.name_en,
    i.address_en,
    i.address_bn,
    i.phone,
    i.email,
    i.logo_path,
    i.seal_path,
    i.signature_path,
    i.authorized_signatory_name,
    i.authorized_signatory_title,
    i.certificate_title_en,
    i.certificate_title_bn,
    i.template_accent_color
  FROM public.certificates c
  CROSS JOIN LATERAL (
    SELECT * FROM public.institute_settings ORDER BY created_at ASC LIMIT 1
  ) i
  WHERE c.verification_token = v_clean_query
     OR upper(c.certificate_id) = upper(v_clean_query)
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

GRANT EXECUTE ON FUNCTION public.verify_certificate_public(TEXT) TO anon, authenticated;
