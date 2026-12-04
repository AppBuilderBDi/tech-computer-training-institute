import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Eye, Search, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { getPublicAssetUrl, supabase } from '../../lib/supabase';
import type { Certificate, InstituteSettings } from '../../types/database';
import { useLanguage } from '../../contexts/LanguageContext';
import { ScaledCertificateFrame } from '../ScaledCertificateFrame';

const COURSE_DURATION_PRESETS = [
  '3 Months',
  '6 Months',
  '1 Year',
  '45 Days',
  '120 Hours',
  '6 Months (360 Hours)',
];

interface AdminCertificatesTabProps {
  certificates: Certificate[];
  settings: InstituteSettings;
  adminUserId: string;
  onRefresh: () => Promise<void>;
  onLogAudit: (
    action: string,
    entityType: string,
    entityId: string | null,
    details: Record<string, unknown>
  ) => Promise<void>;
}

export function AdminCertificatesTab({
  certificates,
  settings,
  adminUserId,
  onRefresh,
  onLogAudit,
}: AdminCertificatesTabProps) {
  const { lang, t } = useLanguage();
  const [search, setSearch] = useState('');
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);
  const [editingCert, setEditingCert] = useState<Certificate | null>(null);
  const [editStudentName, setEditStudentName] = useState('');
  const [editCourseName, setEditCourseName] = useState('');
  const [editDuration, setEditDuration] = useState('');
  const [editGrade, setEditGrade] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPreviewCert((prev) => {
      if (!prev) return null;
      return certificates.find((c) => c.id === prev.id) || prev;
    });
  }, [certificates]);

  const filtered = certificates.filter((c) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      c.certificate_id.toLowerCase().includes(q) ||
      c.student_name.toLowerCase().includes(q) ||
      c.course_name.toLowerCase().includes(q)
    );
  });

  const openEdit = (cert: Certificate) => {
    setEditingCert(cert);
    setEditStudentName(cert.student_name ?? '');
    setEditCourseName(cert.course_name ?? '');
    setEditDuration(cert.course_duration ?? '');
    setEditGrade(cert.grade_result ?? '');
    setEditError(null);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !editingCert) return;

    const trimmedStudent = editStudentName.trim();
    const trimmedCourse = editCourseName.trim();
    const trimmedDuration = editDuration.trim();
    const trimmedGrade = editGrade.trim();

    if (!trimmedStudent || !trimmedCourse || !trimmedDuration || !trimmedGrade) {
      setEditError('All certificate fields including Course Duration are required.');
      return;
    }

    setBusy(true);
    setEditError(null);
    try {
      const { data: updatedCert, error } = await supabase
        .from('certificates')
        .update({
          student_name: trimmedStudent,
          course_name: trimmedCourse,
          course_duration: trimmedDuration,
          grade_result: trimmedGrade,
        })
        .eq('id', editingCert.id)
        .select('*')
        .single();

      if (error) {
        setEditError(error.message);
        return;
      }

      if (updatedCert && previewCert?.id === editingCert.id) {
        setPreviewCert(updatedCert as Certificate);
      }

      await onLogAudit('certificate_edited', 'certificates', editingCert.id, {
        certificate_id: editingCert.certificate_id,
        course_duration: trimmedDuration,
      });
      await onRefresh();
      setEditingCert(null);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Failed to update certificate.'
      );
    } finally {
      setBusy(false);
    }
  };

  const toggleRevoke = async (cert: Certificate) => {
    if (!supabase) return;
    const nextStatus = cert.status === 'valid' ? 'revoked' : 'valid';
    setBusy(true);
    await supabase
      .from('certificates')
      .update({
        status: nextStatus,
        revoked_at: nextStatus === 'revoked' ? new Date().toISOString() : null,
        revoked_reason:
          nextStatus === 'revoked'
            ? revokeReason.trim() || 'Revoked by institute registrar'
            : null,
        revoked_by: nextStatus === 'revoked' ? adminUserId : null,
      })
      .eq('id', cert.id);

    await onLogAudit(`certificate_${nextStatus}`, 'certificates', cert.id, {
      certificate_id: cert.certificate_id,
      reason: nextStatus === 'revoked' ? revokeReason.trim() : null,
    });

    setRevokeReason('');
    await onRefresh();
    if (previewCert?.id === cert.id) {
      setPreviewCert({ ...cert, status: nextStatus });
    }
    setBusy(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Certificate ID, student name, or course..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A]"
          />
        </div>
        <div className="text-xs text-slate-500 font-mono tabular-nums">
          Total Certificates: {filtered.length}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
              <th className="py-3 px-4 font-semibold">Certificate ID</th>
              <th className="py-3 px-4 font-semibold">Student</th>
              <th className="py-3 px-4 font-semibold">Course &amp; Grade</th>
              <th className="py-3 px-4 font-semibold">Issue Date</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-500 text-sm">
                  No certificates issued yet.
                </td>
              </tr>
            ) : (
              filtered.map((cert) => (
                <tr key={cert.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0B1F3A] tabular-nums">
                    {cert.certificate_id}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-[#0B1F3A]">{cert.student_name}</p>
                    <p className="text-xs text-slate-500">S/O {cert.father_name}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700">
                    <p className="font-medium">{cert.course_name}</p>
                    <p className="text-slate-500">
                      {cert.course_duration} · {cert.grade_result}
                    </p>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600">
                    {cert.issue_date}
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold">
                    <span
                      className={
                        cert.status === 'valid' ? 'text-emerald-700' : 'text-rose-700'
                      }
                    >
                      {t.statuses[cert.status]}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewCert(cert)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        PDF / QR
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(cert)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <Link
                        to={`/verify/${encodeURIComponent(cert.verification_token)}`}
                        className="px-2.5 py-1.5 text-xs font-semibold text-[#9A6F09] hover:underline"
                      >
                        Verify URL
                      </Link>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Certificate Preview & Revocation Panel */}
      {previewCert && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <p className="font-mono text-xs font-semibold text-[#9A6F09]">
                {previewCert.certificate_id} · Token: {previewCert.verification_token}
              </p>
              <h3 className="font-serif text-2xl font-bold text-[#0B1F3A]">
                {previewCert.student_name}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {previewCert.status === 'valid' && (
                <input
                  type="text"
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  placeholder="Revocation reason..."
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded"
                />
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => toggleRevoke(previewCert)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded cursor-pointer text-white ${
                  previewCert.status === 'valid'
                    ? 'bg-rose-700 hover:bg-rose-800'
                    : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                {previewCert.status === 'valid' ? (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Revoke Certificate
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Reinstate Certificate
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setPreviewCert(null)}
                className="p-2 border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <ScaledCertificateFrame
            data={{
              certificateId: previewCert.certificate_id,
              verificationToken: previewCert.verification_token,
              studentName: previewCert.student_name,
              fatherName: previewCert.father_name,
              motherName: previewCert.mother_name,
              courseName: previewCert.course_name,
              courseDuration: previewCert.course_duration,
              gradeResult: previewCert.grade_result,
              issueDate: previewCert.issue_date,
              status: previewCert.status,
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
                previewCert.photo_approved_public && previewCert.public_photo_path
                  ? getPublicAssetUrl(previewCert.public_photo_path)
                  : null,
              accentColor: settings.template_accent_color,
            }}
          />
        </div>
      )}

      {/* Edit Permitted Certificate Fields Modal */}
      {editingCert && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-serif text-xl font-bold text-[#0B1F3A]">
                Edit Certificate ({editingCert.certificate_id})
              </h3>
              <button
                type="button"
                onClick={() => setEditingCert(null)}
                className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {editError && (
              <div className="text-xs bg-rose-50 border border-rose-200 text-rose-800 rounded p-2.5">
                {editError}
              </div>
            )}
            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Student Name</label>
                <input
                  type="text"
                  required
                  value={editStudentName}
                  onChange={(e) => setEditStudentName(e.target.value)}
                  className="w-full px-3 py-2 text-base sm:text-xs text-slate-900 bg-white border border-slate-300 rounded focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Course Name</label>
                <input
                  type="text"
                  required
                  value={editCourseName}
                  onChange={(e) => setEditCourseName(e.target.value)}
                  className="w-full px-3 py-2 text-base sm:text-xs text-slate-900 bg-white border border-slate-300 rounded focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-certificate-duration"
                  className="font-semibold text-slate-700"
                >
                  Course Duration
                </label>
                <input
                  id="edit-certificate-duration"
                  type="text"
                  required
                  list="edit-course-duration-options"
                  value={editDuration}
                  onChange={(e) => setEditDuration(e.target.value)}
                  placeholder="e.g. 6 Months (360 Hours) or ৬ মাস"
                  className="w-full px-3 py-2 text-base sm:text-xs text-slate-900 bg-white border border-slate-300 rounded focus:outline-none focus:border-[#0B1F3A]"
                />
                <datalist id="edit-course-duration-options">
                  {COURSE_DURATION_PRESETS.map((preset) => (
                    <option key={preset} value={preset} />
                  ))}
                </datalist>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {COURSE_DURATION_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setEditDuration(preset)}
                      className="px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Grade / Result</label>
                <input
                  type="text"
                  required
                  value={editGrade}
                  onChange={(e) => setEditGrade(e.target.value)}
                  className="w-full px-3 py-2 text-base sm:text-xs text-slate-900 bg-white border border-slate-300 rounded focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCert(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded cursor-pointer disabled:opacity-60"
              >
                {t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
