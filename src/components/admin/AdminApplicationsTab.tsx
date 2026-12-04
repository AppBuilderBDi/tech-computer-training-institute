import { useState } from 'react';
import { Award, Check, Eye, FileText, Search, X } from 'lucide-react';
import { getSignedDocumentUrl, supabase } from '../../lib/supabase';
import {
  generateCertificateId,
  generateSecureVerificationToken,
} from '../../lib/certificateUtils';
import type {
  Application,
  ApplicationStatus,
  StudentDocument,
} from '../../types/database';
import { useLanguage } from '../../contexts/LanguageContext';

interface AdminApplicationsTabProps {
  applications: Application[];
  docsByApp: Record<string, StudentDocument[]>;
  adminUserId: string;
  adminEmail: string;
  onRefresh: () => Promise<void>;
  onLogAudit: (
    action: string,
    entityType: string,
    entityId: string | null,
    details: Record<string, unknown>
  ) => Promise<void>;
}

export function AdminApplicationsTab({
  applications,
  docsByApp,
  adminUserId,
  onRefresh,
  onLogAudit,
}: AdminApplicationsTabProps) {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>('all');
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [signedPreviews, setSignedPreviews] = useState<Record<string, string>>({});
  const [adminNotes, setAdminNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [gradeInput, setGradeInput] = useState('A+ (Distinction)');
  const [courseDurationInput, setCourseDurationInput] = useState('');
  const [issueDateInput, setIssueDateInput] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [approvePublicPhoto, setApprovePublicPhoto] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const courseDurationPresets = [
    '3 Months',
    '6 Months',
    '1 Year',
    '45 Days',
    '120 Hours',
    '6 Months (360 Hours)',
  ];

  const filtered = applications.filter((a) => {
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      a.full_name.toLowerCase().includes(q) ||
      a.application_number.toLowerCase().includes(q) ||
      a.course_name_snapshot.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const openInspector = async (app: Application) => {
    setSelectedApp(app);
    setAdminNotes(app.admin_notes || '');
    setRejectionReason(app.rejection_reason || '');
    setCourseDurationInput(app.course_duration_snapshot || '');
    setFeedback(null);
    setApprovePublicPhoto(false);

    const appDocs = docsByApp[app.id] || [];
    const urls: Record<string, string> = {};
    for (const doc of appDocs) {
      const signed = await getSignedDocumentUrl(
        doc.storage_bucket,
        doc.storage_path,
        300
      );
      if (signed) urls[doc.id] = signed;
    }
    setSignedPreviews(urls);
  };

  const updateApplicationStatus = async (nextStatus: ApplicationStatus) => {
    if (!supabase || !selectedApp) return;
    if (nextStatus === 'rejected' && !rejectionReason.trim()) {
      setFeedback('Please enter a rejection reason before rejecting.');
      return;
    }

    setBusy(true);
    setFeedback(null);

    const { error } = await supabase
      .from('applications')
      .update({
        status: nextStatus,
        admin_notes: adminNotes.trim() || null,
        rejection_reason:
          nextStatus === 'rejected' ? rejectionReason.trim() : null,
        reviewed_by: adminUserId,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', selectedApp.id);

    if (error) {
      setFeedback(error.message);
      setBusy(false);
      return;
    }

    await onLogAudit(`application_${nextStatus}`, 'applications', selectedApp.id, {
      application_number: selectedApp.application_number,
      next_status: nextStatus,
    });

    await onRefresh();
    setSelectedApp((prev) =>
      prev
        ? {
            ...prev,
            status: nextStatus,
            admin_notes: adminNotes.trim() || null,
            rejection_reason:
              nextStatus === 'rejected' ? rejectionReason.trim() : null,
          }
        : null
    );
    setBusy(false);
    setFeedback(`Application status updated to ${nextStatus}.`);
  };

  const issueCertificateForApplication = async () => {
    if (!supabase || !selectedApp) return;
    if (selectedApp.status !== 'approved') {
      setFeedback('Application must be approved before issuing a certificate.');
      return;
    }

    const resolvedDuration =
      courseDurationInput.trim() || selectedApp.course_duration_snapshot.trim();
    if (!resolvedDuration) {
      setFeedback('Please enter a valid Course Duration before issuing the certificate.');
      return;
    }

    setBusy(true);
    setFeedback(null);

    try {
      const certificateId = generateCertificateId();
      const verificationToken = generateSecureVerificationToken(24);
      let publicPhotoPath: string | null = null;

      // If admin explicitly approves student photo for public display, copy ONLY the portrait (never NID)
      if (approvePublicPhoto) {
        const appDocs = docsByApp[selectedApp.id] || [];
        const photoDoc = appDocs.find((d) => d.document_type === 'student_photo');
        if (photoDoc && signedPreviews[photoDoc.id]) {
          const resp = await fetch(signedPreviews[photoDoc.id]);
          const blob = await resp.blob();
          const ext = photoDoc.mime_type === 'image/png' ? 'png' : 'jpg';
          const destPath = `public-portraits/${certificateId}.${ext}`;
          const { error: copyErr } = await supabase.storage
            .from('institute-assets')
            .upload(destPath, blob, {
              contentType: photoDoc.mime_type,
              upsert: true,
            });
          if (!copyErr) {
            publicPhotoPath = destPath;
          }
        }
      }

      const { data: certRow, error: certErr } = await supabase
        .from('certificates')
        .insert({
          certificate_id: certificateId,
          verification_token: verificationToken,
          application_id: selectedApp.id,
          student_id: selectedApp.student_id,
          course_id: selectedApp.course_id,
          student_name: selectedApp.full_name,
          father_name: selectedApp.father_name,
          mother_name: selectedApp.mother_name,
          course_name: selectedApp.course_name_snapshot,
          course_duration: resolvedDuration,
          grade_result: gradeInput.trim() || 'Completed',
          issue_date: issueDateInput,
          photo_approved_public: Boolean(approvePublicPhoto && publicPhotoPath),
          public_photo_path: publicPhotoPath,
          status: 'valid',
          issued_by: adminUserId,
        })
        .select('id, certificate_id')
        .single();

      if (certErr) throw certErr;

      await supabase
        .from('applications')
        .update({ status: 'certificate_issued' })
        .eq('id', selectedApp.id);

      await onLogAudit('certificate_issued', 'certificates', certRow.id, {
        certificate_id: certificateId,
        application_number: selectedApp.application_number,
        course_duration: resolvedDuration,
        photo_approved_public: Boolean(approvePublicPhoto && publicPhotoPath),
      });

      await onRefresh();
      setSelectedApp((prev) =>
        prev ? { ...prev, status: 'certificate_issued' } : null
      );
      setFeedback(`Certificate ${certificateId} issued successfully.`);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Failed to issue certificate.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Status Filter */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by applicant name, reference, or course..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-md">
          {(
            [
              'all',
              'pending',
              'under_review',
              'approved',
              'rejected',
              'certificate_issued',
            ] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white text-[#0B1F3A] shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              {st === 'all' ? t.common.filterAll : t.statuses[st]}
            </button>
          ))}
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
              <th className="py-3 px-4 font-semibold">Reference</th>
              <th className="py-3 px-4 font-semibold">Applicant</th>
              <th className="py-3 px-4 font-semibold">Course</th>
              <th className="py-3 px-4 font-semibold">NID Status</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-500 text-sm">
                  No applications match your filter criteria.
                </td>
              </tr>
            ) : (
              filtered.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0B1F3A] tabular-nums">
                    {app.application_number}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-[#0B1F3A]">{app.full_name}</p>
                    <p className="text-xs text-slate-500">S/O {app.father_name}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700">
                    {app.course_name_snapshot}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 capitalize">
                    {app.nid_availability.replace('_', ' ')}
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold">
                    <span
                      className={
                        app.status === 'certificate_issued' ||
                        app.status === 'approved'
                          ? 'text-emerald-700'
                          : app.status === 'rejected'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                      }
                    >
                      {t.statuses[app.status]}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openInspector(app)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] border border-slate-300 hover:bg-slate-100 rounded cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Application Detail & Document Review Drawer/Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="font-mono text-xs text-[#9A6F09] font-semibold">
                  {selectedApp.application_number} · {t.statuses[selectedApp.status]}
                </p>
                <h2 className="font-serif text-2xl font-bold text-[#0B1F3A]">
                  {selectedApp.full_name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="p-2 rounded border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {feedback && (
              <div className="text-xs bg-slate-100 border border-slate-300 text-[#0B1F3A] rounded p-3">
                {feedback}
              </div>
            )}

            {/* Applicant Identity Details */}
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs bg-slate-50 border border-slate-200 rounded-md p-4">
              <div>
                <dt className="text-slate-500">Father&apos;s Name</dt>
                <dd className="font-semibold text-[#0B1F3A] mt-0.5">
                  {selectedApp.father_name}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Mother&apos;s Name</dt>
                <dd className="font-semibold text-[#0B1F3A] mt-0.5">
                  {selectedApp.mother_name}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Date of Birth / Gender</dt>
                <dd className="font-semibold text-[#0B1F3A] mt-0.5 tabular-nums">
                  {selectedApp.date_of_birth} {selectedApp.gender ? `· ${selectedApp.gender}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Birthplace</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {selectedApp.birthplace}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Education</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {selectedApp.educational_info}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Private NID Reference</dt>
                <dd className="font-mono font-medium text-slate-900 mt-0.5">
                  {selectedApp.nid_number_private || 'Not provided'} (
                  {selectedApp.nid_availability})
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Applied Course</dt>
                <dd className="font-semibold text-[#0B1F3A] mt-0.5">
                  {selectedApp.course_name_snapshot}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Course Duration (Applied)</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {selectedApp.course_duration_snapshot}
                </dd>
              </div>
              <div className="sm:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
                <div>
                  <dt className="text-slate-500">Present Address</dt>
                  <dd className="text-slate-800 mt-0.5">{selectedApp.present_address}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Permanent Address</dt>
                  <dd className="text-slate-800 mt-0.5">
                    {selectedApp.permanent_address}
                  </dd>
                </div>
              </div>
            </dl>

            {/* Private Documents Signed URL Viewer */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#0B1F3A]">
                Private Identity &amp; Academic Documents (Time-Limited Signed URLs)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {(docsByApp[selectedApp.id] || []).map((doc) => {
                  const signed = signedPreviews[doc.id];
                  const isImage = doc.mime_type.startsWith('image/');
                  return (
                    <div
                      key={doc.id}
                      className="border border-slate-200 rounded-md p-3 bg-slate-50 space-y-2"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0B1F3A]">
                        {doc.document_type.replace('_', ' ')}
                      </p>
                      {signed ? (
                        isImage ? (
                          <a
                            href={signed}
                            target="_blank"
                            rel="noreferrer"
                            className="block aspect-video bg-white border border-slate-200 rounded overflow-hidden"
                          >
                            <img
                              src={signed}
                              alt={doc.document_type}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </a>
                        ) : (
                          <a
                            href={signed}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-2 p-3 bg-white border border-slate-200 rounded text-xs text-[#0B1F3A] hover:underline"
                          >
                            <FileText className="w-4 h-4" />
                            Open Document
                          </a>
                        )
                      ) : (
                        <p className="text-xs text-slate-400">Generating signed URL...</p>
                      )}
                      <p className="text-[11px] text-slate-500 truncate">
                        {doc.original_filename}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Admin Notes & Review Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Internal Admin Notes (Private)
                </label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Rejection Reason (Required if rejecting)
                </label>
                <textarea
                  rows={2}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busy || selectedApp.status === 'certificate_issued'}
                onClick={() => updateApplicationStatus('under_review')}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-md cursor-pointer disabled:opacity-50"
              >
                Mark Under Review
              </button>
              <button
                type="button"
                disabled={busy || selectedApp.status === 'certificate_issued'}
                onClick={() => updateApplicationStatus('approved')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-md cursor-pointer disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                Approve Application
              </button>
              <button
                type="button"
                disabled={busy || selectedApp.status === 'certificate_issued'}
                onClick={() => updateApplicationStatus('rejected')}
                className="px-4 py-2 text-xs font-semibold bg-rose-700 hover:bg-rose-800 text-white rounded-md cursor-pointer disabled:opacity-50"
              >
                Reject Application
              </button>
            </div>

            {/* Issue Certificate Section (Enabled when approved) */}
            {selectedApp.status === 'approved' && (
              <div className="bg-slate-50 border border-[#B8860B]/40 rounded-lg p-5 space-y-4">
                <h4 className="text-sm font-bold text-[#0B1F3A] flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#B8860B]" />
                  Issue Official Certificate
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label
                      htmlFor="issue-course-duration"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Course Duration *
                    </label>
                    <input
                      id="issue-course-duration"
                      type="text"
                      required
                      list="issue-course-duration-options"
                      value={courseDurationInput}
                      onChange={(e) => setCourseDurationInput(e.target.value)}
                      placeholder="e.g. 6 Months (360 Hours) or ৬ মাস"
                      className="w-full px-3 py-2 text-base sm:text-xs text-slate-900 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#0B1F3A]"
                    />
                    <datalist id="issue-course-duration-options">
                      {courseDurationPresets.map((preset) => (
                        <option key={preset} value={preset} />
                      ))}
                    </datalist>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {courseDurationPresets.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setCourseDurationInput(preset)}
                          className="px-2 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Grade / Result
                    </label>
                    <input
                      type="text"
                      value={gradeInput}
                      onChange={(e) => setGradeInput(e.target.value)}
                      className="w-full px-3 py-2 text-base sm:text-xs text-slate-900 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#0B1F3A]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Issue Date
                    </label>
                    <input
                      type="date"
                      value={issueDateInput}
                      onChange={(e) => setIssueDateInput(e.target.value)}
                      className="w-full px-3 py-2 text-base sm:text-xs text-slate-900 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#0B1F3A]"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={approvePublicPhoto}
                    onChange={(e) => setApprovePublicPhoto(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Approve student portrait photo for public verification display (NID stays strictly private)
                </label>
                <button
                  type="button"
                  disabled={busy}
                  onClick={issueCertificateForApplication}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#102A4C] rounded-md cursor-pointer disabled:opacity-50"
                >
                  Generate Certificate ID, QR Token &amp; Issue
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
