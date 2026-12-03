import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const rawPublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  '';

function isValidSupabaseUrl(url: string): boolean {
  if (!url || url.includes('your-project-id')) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidSupabaseKey(key: string): boolean {
  return (
    Boolean(key) &&
    !key.includes('your-supabase-anon') &&
    !key.includes('your-supabase-publishable') &&
    !key.includes('MY_') &&
    key.length > 20
  );
}

export const isSupabaseConfigured =
  isValidSupabaseUrl(rawUrl) && isValidSupabaseKey(rawPublishableKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawPublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export async function verifySupabaseConnection(): Promise<{
  connected: boolean;
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      connected: false,
      error:
        'Missing or invalid VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY).',
    };
  }
  const { error } = await supabase
    .from('institute_settings')
    .select('id')
    .limit(1);
  if (error) {
    return { connected: false, error: error.message };
  }
  return { connected: true, error: null };
}

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateUploadFile(
  file: File,
  options: { allowPdf?: boolean } = {}
): { valid: boolean; error?: string } {
  const allowed: readonly string[] = options.allowPdf
    ? ALLOWED_DOCUMENT_MIME_TYPES
    : ALLOWED_IMAGE_MIME_TYPES;

  if (!allowed.includes(file.type)) {
    return {
      valid: false,
      error: options.allowPdf
        ? 'Invalid file type. Allowed formats: JPG, PNG, WEBP, or PDF.'
        : 'Invalid image format. Allowed formats: JPG, PNG, or WEBP.',
    };
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      error: 'File size must be between 1 byte and 5 MB.',
    };
  }

  return { valid: true };
}

export function getPublicAssetUrl(path: string | null | undefined): string | null {
  if (!path || !supabase) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const { data } = supabase.storage.from('institute-assets').getPublicUrl(path);
  return data?.publicUrl || null;
}

export async function getSignedDocumentUrl(
  bucket: string,
  storagePath: string,
  expiresInSeconds = 300
): Promise<string | null> {
  if (!supabase || !storagePath) return null;
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(storagePath, expiresInSeconds);
  if (error) {
    console.error('Failed to generate signed URL:', error.message);
    return null;
  }
  return data?.signedUrl || null;
}
