import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  Search,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useInstitute } from '../contexts/InstituteContext';
import { getPublicAssetUrl, isSupabaseConfigured, supabase } from '../lib/supabase';
import type { PublicVerificationRecord } from '../types/database';
import { SupabaseConfigBanner } from '../components/SupabaseConfigBanner';
import { ScaledCertificateFrame } from '../components/ScaledCertificateFrame';

export function VerifyPage() {
  const { token } = useParams<{ token?: string }>();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { settings } = useInstitute();

  const [queryInput, setQueryInput] = useState(token ? decodeURIComponent(token) : '');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [record, setRecord] = useState<PublicVerificationRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  const performVerification = useCallback(async (lookupValue: string) => {
    const cleaned = lookupValue.trim();
    if (!cleaned) return;

    if (!supabase || !isSupabaseConfigured) {
      setError(
        lang === 'bn'
          ? 'Supabase কনফিগার করা না থাকায় অনলাইন যাচাই সম্পন্ন করা যাচ্ছে না।'
          : 'Supabase is not configured. Live verification cannot run without a connected database.'
      );
      setSearched(true);
      setRecord(null);
      return;
    }

    setLoading(true);
    setError(null);
    setSearched(true);

    try {
      const { data, error: rpcError } = await supabase.rpc(
        'verify_certificate_public',
        { p_query: cleaned }
      );

      if (rpcError) {
        setError(rpcError.message);
        setRecord(null);
      } else if (Array.isArray(data) && data.length > 0) {
        setRecord(data[0] as PublicVerificationRecord);
      } else {
        setRecord(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification request failed');
      setRecord(null);
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    if (token) {
      const decoded = decodeURIComponent(token);
      setQueryInput(decoded);
      performVerification(decoded);
    }
  }, [token, performVerification]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = queryInput.trim();
    if (!cleaned) return;
    navigate(`/verify/${encodeURIComponent(cleaned)}`);
    performVerification(cleaned);
  };

  const publicPhotoUrl =
    record?.photo_approved_public && record.public_photo_path
      ? getPublicAssetUrl(record.public_photo_path)
      : null;

  return (
    <div className="min-h-[calc(100vh-14rem)] bg-slate-50 py-10 sm:py-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {!isSupabaseConfigured && <SupabaseConfigBanner />}

        {/* Header & Search Bar */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#9A6F09]">
              {lang === 'bn' ? settings.name_bn : settings.name_en}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#0B1F3A]">
              {t.verify.title}
            </h1>
            <p className="text-sm text-slate-600">{t.verify.subtitle}</p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder={t.verify.inputPlaceholder}
                className="w-full pl-10 pr-4 py-3 text-sm bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:bg-white focus:border-[#0B1F3A]"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !queryInput.trim()}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#102A4C] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {loading ? t.common.loading : t.verify.verifyBtn}
            </button>
          </form>

          <div className="flex items-start gap-2.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md p-3.5">
            <Lock className="w-4 h-4 text-[#0B1F3A] shrink-0 mt-0.5" />
            <span>{t.verify.privacyNotice}</span>
          </div>
        </div>

        {/* Error Output */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded-lg p-5 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold">Verification Lookup Error</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="bg-white border border-slate-200 rounded-lg p-12 text-center text-sm text-slate-600">
            {t.common.loading}
          </div>
        )}

        {/* Not Found Result */}
        {!loading && searched && !error && !record && isSupabaseConfigured && (
          <div className="bg-white border border-rose-200 rounded-lg p-8 text-center space-y-3">
            <XCircle className="w-10 h-10 text-rose-600 mx-auto" />
            <h2 className="font-serif text-2xl font-bold text-[#0B1F3A]">
              {t.verify.statusNotFound}
            </h2>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              {t.verify.notFoundHint}
            </p>
          </div>
        )}

        {/* Verified or Revoked Record */}
        {!loading && record && (
          <div className="space-y-6">
            {/* Status Banner */}
            <div
              className={`rounded-lg border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                record.status === 'valid'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-rose-50 border-rose-300 text-rose-950'
              }`}
            >
              <div className="flex items-start gap-3.5">
                {record.status === 'valid' ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-6 h-6 text-rose-700 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <h2 className="text-lg font-bold">
                    {record.status === 'valid'
                      ? t.verify.statusValid
                      : t.verify.statusRevoked}
                  </h2>
                  {record.status === 'revoked' && (
                    <p className="text-xs text-rose-900">
                      {t.verify.revokedNotice}
                      {record.revoked_reason ? ` (${record.revoked_reason})` : ''}
                    </p>
                  )}
                  <p className="text-xs opacity-80">
                    {record.institute_name_bn} · {record.institute_name_en}
                  </p>
                </div>
              </div>
              <div className="font-mono text-sm font-semibold tabular-nums">
                {record.certificate_id}
              </div>
            </div>

            {/* Approved Public Details Card */}
            <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              {publicPhotoUrl && (
                <div className="md:col-span-3 flex flex-col items-center">
                  <img
                    src={publicPhotoUrl}
                    alt={record.student_name}
                    referrerPolicy="no-referrer"
                    className="w-36 h-44 object-cover rounded-md border border-slate-300"
                  />
                  <span className="text-[11px] text-slate-500 mt-2">
                    Approved Graduate Photo
                  </span>
                </div>
              )}

              <dl
                className={`${
                  publicPhotoUrl ? 'md:col-span-9' : 'md:col-span-12'
                } grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 text-sm`}
              >
                <div className="border-b border-slate-100 pb-3">
                  <dt className="text-xs text-slate-500">Student Name</dt>
                  <dd className="font-semibold text-[#0B1F3A] mt-0.5">
                    {record.student_name}
                  </dd>
                </div>
                <div className="border-b border-slate-100 pb-3">
                  <dt className="text-xs text-slate-500">Certificate ID</dt>
                  <dd className="font-mono font-semibold text-[#0B1F3A] tabular-nums mt-0.5">
                    {record.certificate_id}
                  </dd>
                </div>
                <div className="border-b border-slate-100 pb-3">
                  <dt className="text-xs text-slate-500">Father&apos;s Name</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {record.father_name}
                  </dd>
                </div>
                <div className="border-b border-slate-100 pb-3">
                  <dt className="text-xs text-slate-500">Mother&apos;s Name</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {record.mother_name}
                  </dd>
                </div>
                <div className="border-b border-slate-100 pb-3">
                  <dt className="text-xs text-slate-500">Course Name</dt>
                  <dd className="font-semibold text-[#0B1F3A] mt-0.5">
                    {record.course_name}
                  </dd>
                </div>
                <div className="border-b border-slate-100 pb-3">
                  <dt className="text-xs text-slate-500">Course Duration &amp; Result</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {record.course_duration} ·{' '}
                    <span className="text-[#9A6F09] font-semibold">
                      {record.grade_result}
                    </span>
                  </dd>
                </div>
                <div className="border-b border-slate-100 pb-3">
                  <dt className="text-xs text-slate-500">Date of Issue</dt>
                  <dd className="font-mono text-slate-900 tabular-nums mt-0.5">
                    {record.issue_date}
                  </dd>
                </div>
                <div className="border-b border-slate-100 pb-3">
                  <dt className="text-xs text-slate-500">Issuing Institute</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {record.institute_name_en}
                    <span className="block text-xs text-slate-500 mt-0.5">
                      {record.institute_address_en} · {record.institute_phone}
                    </span>
                  </dd>
                </div>
              </dl>
            </div>

            {/* Public Certificate Preview & PDF Download */}
            <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
              <ScaledCertificateFrame
                downloadLabel={t.verify.downloadPublicPdf}
                data={{
                  certificateId: record.certificate_id,
                  verificationToken: record.verification_token,
                  studentName: record.student_name,
                  fatherName: record.father_name,
                  motherName: record.mother_name,
                  courseName: record.course_name,
                  courseDuration: record.course_duration,
                  gradeResult: record.grade_result,
                  issueDate: record.issue_date,
                  status: record.status,
                  instituteNameEn: record.institute_name_en,
                  instituteNameBn: record.institute_name_bn,
                  instituteAddress:
                    lang === 'bn'
                      ? record.institute_address_bn
                      : record.institute_address_en,
                  certificateTitleEn: record.certificate_title_en,
                  certificateTitleBn: record.certificate_title_bn,
                  logoUrl: getPublicAssetUrl(record.institute_logo_path),
                  sealUrl: getPublicAssetUrl(record.institute_seal_path),
                  signatureUrl: getPublicAssetUrl(record.institute_signature_path),
                  authorizedSignatoryName: record.authorized_signatory_name,
                  authorizedSignatoryTitle: record.authorized_signatory_title,
                  publicPhotoUrl,
                  accentColor: record.template_accent_color,
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
