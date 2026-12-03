import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  ExternalLink,
  FileText,
  LogOut,
  Plus,
  User,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useInstitute } from '../contexts/InstituteContext';
import {
  getPublicAssetUrl,
  getSignedDocumentUrl,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';
import type { Application, Certificate, StudentDocument } from '../types/database';
import { SupabaseConfigBanner } from '../components/SupabaseConfigBanner';
import { ScaledCertificateFrame } from '../components/ScaledCertificateFrame';

export function StudentDashboardPage() {
  const {
    user,
    student,
    profile,
    isAdmin,
    loading: authLoading,
    signOut,
    refreshUserData,
  } = useAuth();
  const { lang, t } = useLanguage();
  const { settings } = useInstitute();

  const [tab, setTab] = useState<'applications' | 'certificates' | 'profile'>(
    'applications'
  );
  const [applications, setApplications] = useState<Application[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [docsByApp, setDocsByApp] = useState<Record<string, StudentDocument[]>>({});
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  // Editable profile fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [presentAddress, setPresentAddress] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [educationalInfo, setEducationalInfo] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);

  useEffect(() => {
    setFullName(student?.full_name || profile?.full_name || '');
    setPhone(student?.phone || profile?.phone || '');
    setPresentAddress(student?.present_address || '');
    setPermanentAddress(student?.permanent_address || '');
    setEducationalInfo(student?.educational_info || '');
  }, [student, profile]);

  const loadStudentPortalData = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured || !user) return;
    setLoadingData(true);
    try {
      const [appsRes, docsRes, certsRes] = await Promise.all([
        supabase
          .from('applications')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('documents')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true }),
        student?.id
          ? supabase
              .from('certificates')
              .select('*')
              .eq('student_id', student.id)
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [], error: null }),
      ]);

      if (appsRes.data) setApplications(appsRes.data as Application[]);
      if (docsRes.data) {
        const grouped: Record<string, StudentDocument[]> = {};
        for (const doc of docsRes.data as StudentDocument[]) {
          if (!grouped[doc.application_id]) grouped[doc.application_id] = [];
          grouped[doc.application_id].push(doc);
        }
        setDocsByApp(grouped);
      }
      if (certsRes.data) {
        const list = certsRes.data as Certificate[];
        setCertificates(list);
        if (list.length > 0) setSelectedCert((prev) => prev || list[0]);
      }
    } finally {
      setLoadingData(false);
    }
  }, [user, student?.id]);

  useEffect(() => {
    loadStudentPortalData();
  }, [loadStudentPortalData]);

  const handleOpenPrivateDoc = async (doc: StudentDocument) => {
    const signed = await getSignedDocumentUrl(doc.storage_bucket, doc.storage_path, 120);
    if (signed) {
      window.open(signed, '_blank', 'noopener,noreferrer');
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    setProfileSaving(true);
    setProfileMessage(null);

    await Promise.all([
      supabase
        .from('profiles')
        .update({ full_name: fullName.trim(), phone: phone.trim() })
        .eq('id', user.id),
      supabase
        .from('students')
        .update({
          full_name: fullName.trim(),
          phone: phone.trim(),
          present_address: presentAddress.trim(),
          permanent_address: permanentAddress.trim(),
          educational_info: educationalInfo.trim(),
        })
        .eq('user_id', user.id),
    ]);

    await refreshUserData();
    setProfileSaving(false);
    setProfileMessage(
      lang === 'bn' ? 'প্রোফাইল সফলভাবে হালনাগাদ হয়েছে।' : 'Profile updated successfully.'
    );
  };

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-600">
        {t.common.loading}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[calc(100vh-14rem)] bg-slate-50 py-14 px-4">
        <div className="max-w-lg mx-auto space-y-6">
          {!isSupabaseConfigured && <SupabaseConfigBanner />}
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-4">
            <h1 className="font-serif text-3xl font-bold text-[#0B1F3A]">
              {t.student.dashboardTitle}
            </h1>
            <p className="text-sm text-slate-600">
              {lang === 'bn'
                ? 'আপনার ড্যাশবোর্ড এবং সনদপত্র দেখতে অনুগ্রহ করে লগইন করুন।'
                : 'Please sign in to view your applications and issued certificates.'}
            </p>
            <Link
              to="/login"
              className="inline-flex px-6 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] rounded-md"
            >
              {t.nav.login}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-14rem)] bg-slate-50 py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {!isSupabaseConfigured && <SupabaseConfigBanner />}

        {/* Top Dashboard Header */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#9A6F09]">
              {lang === 'bn' ? settings.name_bn : settings.name_en}
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
              {profile?.full_name || student?.full_name || user.email}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-medium text-[#0B1F3A]">
                {t.student.studentCode}: {student?.student_code || '—'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{user.email}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isAdmin && (
              <Link
                to="/admin"
                className="px-4 py-2 text-xs font-semibold border border-[#0B1F3A] text-[#0B1F3A] hover:bg-slate-50 rounded-md whitespace-nowrap"
              >
                {t.nav.adminPanel}
              </Link>
            )}
            <Link
              to="/apply"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#102A4C] rounded-md whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {t.student.applyBtn}
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              {t.nav.logout}
            </button>
          </div>
        </div>

        {/* Segmented Navigation Tabs */}
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('applications')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'applications'
                ? 'bg-white text-[#0B1F3A] shadow-xs'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            {t.student.applicationsTab} ({applications.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('certificates')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'certificates'
                ? 'bg-white text-[#0B1F3A] shadow-xs'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            {t.student.certificatesTab} ({certificates.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'profile'
                ? 'bg-white text-[#0B1F3A] shadow-xs'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            {t.student.profileTab}
          </button>
        </div>

        {/* Tab 1: Applications */}
        {tab === 'applications' && (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            {loadingData ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {t.common.loading}
              </div>
            ) : applications.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-slate-600">{t.student.noApplications}</p>
                <Link
                  to="/apply"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md"
                >
                  <Plus className="w-4 h-4" />
                  {t.student.applyBtn}
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {applications.map((app) => {
                  const statusLabel = t.statuses[app.status];
                  const appDocs = docsByApp[app.id] || [];
                  return (
                    <div key={app.id} className="p-6 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                              {app.application_number}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {new Date(app.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          <h2 className="text-base font-semibold text-[#0B1F3A]">
                            {app.course_name_snapshot}
                          </h2>
                          <p className="text-xs text-slate-600">
                            {app.course_duration_snapshot}
                          </p>
                        </div>

                        <span
                          className={`inline-flex items-center text-xs font-semibold px-3 py-1 rounded border w-fit ${
                            app.status === 'certificate_issued' ||
                            app.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : app.status === 'rejected'
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </div>

                      {app.status === 'rejected' && app.rejection_reason && (
                        <div className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded p-3">
                          <strong>Reason:</strong> {app.rejection_reason}
                        </div>
                      )}

                      {appDocs.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="text-xs text-slate-500">
                            Uploaded files:
                          </span>
                          {appDocs.map((doc) => (
                            <button
                              key={doc.id}
                              type="button"
                              onClick={() => handleOpenPrivateDoc(doc)}
                              className="inline-flex items-center gap-1 text-xs text-[#0B1F3A] underline hover:text-[#9A6F09] cursor-pointer"
                            >
                              {doc.document_type.replace('_', ' ')}
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Issued Certificates */}
        {tab === 'certificates' && (
          <div className="space-y-6">
            {certificates.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-600">
                {t.student.noCertificates}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {certificates.map((cert) => (
                    <div
                      key={cert.id}
                      onClick={() => setSelectedCert(cert)}
                      className={`bg-white border rounded-lg p-5 cursor-pointer transition-colors space-y-2 ${
                        selectedCert?.id === cert.id
                          ? 'border-[#0B1F3A]'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                          {cert.certificate_id}
                        </span>
                        <span
                          className={`font-semibold ${
                            cert.status === 'valid'
                              ? 'text-emerald-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {t.statuses[cert.status]}
                        </span>
                      </div>
                      <p className="font-semibold text-sm text-[#0B1F3A]">
                        {cert.course_name}
                      </p>
                      <p className="text-xs text-slate-600">
                        {cert.course_duration} · {cert.grade_result}
                      </p>
                      <div className="pt-2 flex items-center justify-between text-xs">
                        <span className="text-slate-500 tabular-nums">
                          {cert.issue_date}
                        </span>
                        <Link
                          to={`/verify/${encodeURIComponent(cert.verification_token)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-[#9A6F09] font-semibold hover:underline"
                        >
                          {t.student.viewPublicVerify}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>

                {selectedCert && (
                  <div className="bg-white border border-slate-200 rounded-lg p-6">
                    <ScaledCertificateFrame
                      data={{
                        certificateId: selectedCert.certificate_id,
                        verificationToken: selectedCert.verification_token,
                        studentName: selectedCert.student_name,
                        fatherName: selectedCert.father_name,
                        motherName: selectedCert.mother_name,
                        courseName: selectedCert.course_name,
                        courseDuration: selectedCert.course_duration,
                        gradeResult: selectedCert.grade_result,
                        issueDate: selectedCert.issue_date,
                        status: selectedCert.status,
                        instituteNameEn: settings.name_en,
                        instituteNameBn: settings.name_bn,
                        instituteAddress:
                          lang === 'bn' ? settings.address_bn : settings.address_en,
                        certificateTitleEn: settings.certificate_title_en,
                        certificateTitleBn: settings.certificate_title_bn,
                        logoUrl: getPublicAssetUrl(settings.logo_path),
                        sealUrl: getPublicAssetUrl(settings.seal_path),
                        signatureUrl: getPublicAssetUrl(settings.signature_path),
                        authorizedSignatoryName: settings.authorized_signatory_name,
                        authorizedSignatoryTitle: settings.authorized_signatory_title,
                        publicPhotoUrl:
                          selectedCert.photo_approved_public &&
                          selectedCert.public_photo_path
                            ? getPublicAssetUrl(selectedCert.public_photo_path)
                            : null,
                        accentColor: settings.template_accent_color,
                      }}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Tab 3: Profile */}
        {tab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 max-w-2xl space-y-5"
          >
            <h2 className="font-serif text-2xl font-bold text-[#0B1F3A]">
              {t.student.profileTab}
            </h2>

            {profileMessage && (
              <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded p-3">
                {profileMessage}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  {t.auth.fullName}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  {t.auth.phone}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  {t.applicationForm.educationalInfo}
                </label>
                <input
                  type="text"
                  value={educationalInfo}
                  onChange={(e) => setEducationalInfo(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  {t.applicationForm.presentAddress}
                </label>
                <textarea
                  rows={2}
                  value={presentAddress}
                  onChange={(e) => setPresentAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  {t.applicationForm.permanentAddress}
                </label>
                <textarea
                  rows={2}
                  value={permanentAddress}
                  onChange={(e) => setPermanentAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#102A4C] rounded-md cursor-pointer"
            >
              {profileSaving ? t.common.loading : t.student.saveProfile}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
