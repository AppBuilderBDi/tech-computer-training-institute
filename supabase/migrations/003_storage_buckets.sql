-- 003_storage_buckets.sql
-- Private storage bucket for student identity documents and restricted institute assets bucket.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'student-documents',
  'student-documents',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'institute-assets',
  'institute-assets',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];

-- Policies for private 'student-documents' bucket
-- Path convention: {user_id}/{application_id}/{filename}
CREATE POLICY "Students upload own private documents"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'student-documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Students view own private documents"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'student-documents'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.is_admin()
  )
);

CREATE POLICY "Admins delete private documents"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'student-documents'
  AND public.is_admin()
);

-- Policies for 'institute-assets' bucket (logo, seal, signature, and admin-approved public certificate portraits)
CREATE POLICY "Public read institute assets"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'institute-assets');

CREATE POLICY "Only admins manage institute assets"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'institute-assets' AND public.is_admin());

CREATE POLICY "Only admins update institute assets"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'institute-assets' AND public.is_admin())
WITH CHECK (bucket_id = 'institute-assets' AND public.is_admin());

CREATE POLICY "Only admins delete institute assets"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'institute-assets' AND public.is_admin());
