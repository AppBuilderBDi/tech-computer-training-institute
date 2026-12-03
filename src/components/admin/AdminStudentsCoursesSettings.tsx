import { ChangeEvent, FormEvent, useState } from 'react';
import { Edit3, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { getPublicAssetUrl, supabase, validateUploadFile } from '../../lib/supabase';
import type {
  AuditLog,
  Course,
  InstituteSettings,
  Student,
} from '../../types/database';

/* -------------------- STUDENTS TAB -------------------- */
export function AdminStudentsTab({
  students,
  onRefresh,
  onLogAudit,
}: {
  students: Student[];
  onRefresh: () => Promise<void>;
  onLogAudit: (
    action: string,
    entityType: string,
    entityId: string | null,
    details: Record<string, unknown>
  ) => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Student | null>(null);
  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [phone, setPhone] = useState('');
  const [edu, setEdu] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      s.full_name.toLowerCase().includes(q) ||
      s.student_code.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q)
    );
  });

  const openEdit = (s: Student) => {
    setEditing(s);
    setFullName(s.full_name);
    setFatherName(s.father_name || '');
    setMotherName(s.mother_name || '');
    setPhone(s.phone || '');
    setEdu(s.educational_info || '');
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !editing) return;
    setSaving(true);
    await supabase
      .from('students')
      .update({
        full_name: fullName.trim(),
        father_name: fatherName.trim() || null,
        mother_name: motherName.trim() || null,
        phone: phone.trim() || null,
        educational_info: edu.trim() || null,
      })
      .eq('id', editing.id);

    await onLogAudit('student_updated', 'students', editing.id, {
      student_code: editing.student_code,
    });
    await onRefresh();
    setEditing(null);
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student name, code, or email..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A]"
          />
        </div>
        <span className="text-xs font-mono text-slate-500 tabular-nums">
          Total: {filtered.length}
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
              <th className="py-3 px-4 font-semibold">Student ID</th>
              <th className="py-3 px-4 font-semibold">Full Name</th>
              <th className="py-3 px-4 font-semibold">Contact</th>
              <th className="py-3 px-4 font-semibold">Education</th>
              <th className="py-3 px-4 font-semibold text-right">Edit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50/70">
                <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0B1F3A] tabular-nums">
                  {s.student_code}
                </td>
                <td className="py-3 px-4">
                  <p className="font-semibold text-[#0B1F3A]">{s.full_name}</p>
                  {s.father_name && (
                    <p className="text-xs text-slate-500">S/O {s.father_name}</p>
                  )}
                </td>
                <td className="py-3 px-4 text-xs text-slate-600">
                  <p>{s.email}</p>
                  <p className="font-mono">{s.phone || '—'}</p>
                </td>
                <td className="py-3 px-4 text-xs text-slate-600">
                  {s.educational_info || '—'}
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => openEdit(s)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-serif text-xl font-bold text-[#0B1F3A]">
                Edit Student ({editing.student_code})
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700">Father&apos;s Name</label>
                <input
                  type="text"
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700">Mother&apos;s Name</label>
                <input
                  type="text"
                  value={motherName}
                  onChange={(e) => setMotherName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700">Education</label>
                <input
                  type="text"
                  value={edu}
                  onChange={(e) => setEdu(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-300 rounded"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded cursor-pointer"
              >
                Save Student
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* -------------------- COURSES TAB -------------------- */
export function AdminCoursesTab({
  courses,
  onRefresh,
  onLogAudit,
}: {
  courses: Course[];
  onRefresh: () => Promise<void>;
  onLogAudit: (
    action: string,
    entityType: string,
    entityId: string | null,
    details: Record<string, unknown>
  ) => Promise<void>;
}) {
  const [editing, setEditing] = useState<Course | null>(null);
  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [durationEn, setDurationEn] = useState('');
  const [durationBn, setDurationBn] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descBn, setDescBn] = useState('');
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setCode('');
    setTitleEn('');
    setTitleBn('');
    setDurationEn('');
    setDurationBn('');
    setDescEn('');
    setDescBn('');
  };

  const openEdit = (c: Course) => {
    setCreating(false);
    setEditing(c);
    setCode(c.code);
    setTitleEn(c.title_en);
    setTitleBn(c.title_bn);
    setDurationEn(c.duration_en);
    setDurationBn(c.duration_bn);
    setDescEn(c.description_en);
    setDescBn(c.description_bn);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSaving(true);

    const payload = {
      code: code.trim(),
      title_en: titleEn.trim(),
      title_bn: titleBn.trim(),
      duration_en: durationEn.trim(),
      duration_bn: durationBn.trim(),
      description_en: descEn.trim(),
      description_bn: descBn.trim(),
      is_active: true,
    };

    if (creating) {
      const { data } = await supabase
        .from('courses')
        .insert(payload)
        .select('id')
        .single();
      await onLogAudit('course_created', 'courses', data?.id || null, {
        code: payload.code,
      });
    } else if (editing) {
      await supabase.from('courses').update(payload).eq('id', editing.id);
      await onLogAudit('course_updated', 'courses', editing.id, {
        code: payload.code,
      });
    }

    await onRefresh();
    setCreating(false);
    setEditing(null);
    setSaving(false);
  };

  const handleDelete = async (c: Course) => {
    if (!supabase) return;
    await supabase.from('courses').delete().eq('id', c.id);
    await onLogAudit('course_deleted', 'courses', c.id, { code: c.code });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-2xl font-bold text-[#0B1F3A]">
          Course Catalog Management
        </h2>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Course
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {courses.map((c) => (
          <div
            key={c.id}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5 flex flex-col justify-between"
          >
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#9A6F09] font-semibold">
                {c.code} · {c.duration_en}
              </p>
              <h3 className="font-semibold text-[#0B1F3A]">{c.title_en}</h3>
              <p className="text-xs text-slate-600">{c.title_bn}</p>
              <p className="text-xs text-slate-500 pt-1">{c.description_en}</p>
            </div>
            <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => openEdit(c)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(c)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-700 border border-rose-200 rounded hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {(creating || editing) && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-serif text-xl font-bold text-[#0B1F3A]">
                {creating ? 'Add New Course' : `Edit ${editing?.code}`}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setEditing(null);
                }}
                className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700">Course Code *</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-300 rounded font-mono"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700">Title (English) *</label>
                <input
                  type="text"
                  required
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700">Title (Bangla) *</label>
                <input
                  type="text"
                  required
                  value={titleBn}
                  onChange={(e) => setTitleBn(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-300 rounded"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700">
                    Duration (EN) *
                  </label>
                  <input
                    type="text"
                    required
                    value={durationEn}
                    onChange={(e) => setDurationEn(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">
                    Duration (BN) *
                  </label>
                  <input
                    type="text"
                    required
                    value={durationBn}
                    onChange={(e) => setDurationBn(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-slate-300 rounded"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700">
                  Description (English) *
                </label>
                <textarea
                  rows={2}
                  required
                  value={descEn}
                  onChange={(e) => setDescEn(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700">
                  Description (Bangla) *
                </label>
                <textarea
                  rows={2}
                  required
                  value={descBn}
                  onChange={(e) => setDescBn(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-300 rounded"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setEditing(null);
                }}
                className="px-4 py-2 text-xs text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded cursor-pointer"
              >
                Save Course
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* -------------------- INSTITUTE SETTINGS TAB -------------------- */
export function AdminSettingsTab({
  settings,
  adminUserId,
  onRefresh,
  onLogAudit,
}: {
  settings: InstituteSettings;
  adminUserId: string;
  onRefresh: () => Promise<void>;
  onLogAudit: (
    action: string,
    entityType: string,
    entityId: string | null,
    details: Record<string, unknown>
  ) => Promise<void>;
}) {
  const [nameBn, setNameBn] = useState(settings.name_bn);
  const [nameEn, setNameEn] = useState(settings.name_en);
  const [addressEn, setAddressEn] = useState(settings.address_en);
  const [addressBn, setAddressBn] = useState(settings.address_bn);
  const [phone, setPhone] = useState(settings.phone);
  const [email, setEmail] = useState(settings.email);
  const [signatoryName, setSignatoryName] = useState(
    settings.authorized_signatory_name
  );
  const [signatoryTitle, setSignatoryTitle] = useState(
    settings.authorized_signatory_title
  );
  const [certTitleEn, setCertTitleEn] = useState(settings.certificate_title_en);
  const [certTitleBn, setCertTitleBn] = useState(settings.certificate_title_bn);
  const [accentColor, setAccentColor] = useState(settings.template_accent_color);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleAssetUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    field: 'logo_path' | 'seal_path' | 'signature_path'
  ) => {
    const file = e.target.files?.[0];
    if (!file || !supabase) return;
    const check = validateUploadFile(file, { allowPdf: false });
    if (!check.valid) {
      setStatusMsg(check.error || 'Invalid image');
      return;
    }

    setSaving(true);
    const ext = file.name.split('.').pop() || 'png';
    const path = `branding/${field}-${Date.now()}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from('institute-assets')
      .upload(path, file, { contentType: file.type, upsert: true });

    if (uploadErr) {
      setStatusMsg(uploadErr.message);
      setSaving(false);
      return;
    }

    await supabase
      .from('institute_settings')
      .update({ [field]: path, updated_by: adminUserId })
      .eq('id', settings.id);

    await onLogAudit('institute_asset_updated', 'institute_settings', settings.id, {
      field,
      path,
    });
    await onRefresh();
    setSaving(false);
    setStatusMsg(`Updated ${field.replace('_path', '')} successfully.`);
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSaving(true);
    setStatusMsg(null);

    const { error } = await supabase
      .from('institute_settings')
      .update({
        name_bn: nameBn.trim(),
        name_en: nameEn.trim(),
        address_en: addressEn.trim(),
        address_bn: addressBn.trim(),
        phone: phone.trim(),
        email: email.trim(),
        authorized_signatory_name: signatoryName.trim(),
        authorized_signatory_title: signatoryTitle.trim(),
        certificate_title_en: certTitleEn.trim(),
        certificate_title_bn: certTitleBn.trim(),
        template_accent_color: accentColor,
        updated_by: adminUserId,
      })
      .eq('id', settings.id);

    if (error) {
      setStatusMsg(error.message);
    } else {
      await onLogAudit('institute_settings_updated', 'institute_settings', settings.id, {
        name_en: nameEn.trim(),
      });
      await onRefresh();
      setStatusMsg('Institute settings saved successfully.');
    }
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div className="text-xs bg-slate-100 border border-slate-300 text-[#0B1F3A] rounded p-3">
          {statusMsg}
        </div>
      )}

      {/* Branding Assets Upload */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <h2 className="font-serif text-xl font-bold text-[#0B1F3A]">
          Official Branding Assets (Logo, Seal, Authorized Signature)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(
            [
              {
                label: 'Institute Logo',
                field: 'logo_path',
                path: settings.logo_path,
              },
              {
                label: 'Official Institute Seal',
                field: 'seal_path',
                path: settings.seal_path,
              },
              {
                label: 'Authorized Signature',
                field: 'signature_path',
                path: settings.signature_path,
              },
            ] as const
          ).map((item) => {
            const url = getPublicAssetUrl(item.path);
            return (
              <div
                key={item.field}
                className="border border-slate-200 rounded-md p-4 bg-slate-50 space-y-3"
              >
                <p className="text-xs font-semibold text-[#0B1F3A]">{item.label}</p>
                <div className="h-24 bg-white border border-slate-200 rounded flex items-center justify-center p-2">
                  {url ? (
                    <img
                      src={url}
                      alt={item.label}
                      referrerPolicy="no-referrer"
                      className="max-h-20 object-contain"
                    />
                  ) : (
                    <span className="text-xs text-slate-400">Default emblem/vector</span>
                  )}
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 rounded cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload PNG/JPG
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleAssetUpload(e, item.field)}
                    className="sr-only"
                  />
                </label>
              </div>
            );
          })}
        </div>
      </div>

      {/* Institutional Details Form */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-slate-200 rounded-lg p-6 space-y-5"
      >
        <h2 className="font-serif text-xl font-bold text-[#0B1F3A]">
          Institute Identity &amp; Certificate Template Settings
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              Official Name (Bangla)
            </label>
            <input
              type="text"
              required
              value={nameBn}
              onChange={(e) => setNameBn(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              Official Name (English)
            </label>
            <input
              type="text"
              required
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Address (English)</label>
            <input
              type="text"
              required
              value={addressEn}
              onChange={(e) => setAddressEn(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Address (Bangla)</label>
            <input
              type="text"
              required
              value={addressBn}
              onChange={(e) => setAddressBn(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Phone Number</label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Official Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              Authorized Signatory Name
            </label>
            <input
              type="text"
              required
              value={signatoryName}
              onChange={(e) => setSignatoryName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              Authorized Signatory Title
            </label>
            <input
              type="text"
              required
              value={signatoryTitle}
              onChange={(e) => setSignatoryTitle(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              Certificate Title (English)
            </label>
            <input
              type="text"
              required
              value={certTitleEn}
              onChange={(e) => setCertTitleEn(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              Certificate Title (Bangla)
            </label>
            <input
              type="text"
              required
              value={certTitleBn}
              onChange={(e) => setCertTitleBn(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              Template Gold Accent Hex
            </label>
            <input
              type="text"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded font-mono"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#102A4C] rounded-md cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Institute Settings'}
        </button>
      </form>
    </div>
  );
}

/* -------------------- AUDIT LOGS TAB -------------------- */
export function AdminAuditLogsTab({ logs }: { logs: AuditLog[] }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <th className="py-3 px-4 font-semibold">Timestamp</th>
            <th className="py-3 px-4 font-semibold">Actor</th>
            <th className="py-3 px-4 font-semibold">Action</th>
            <th className="py-3 px-4 font-semibold">Entity</th>
            <th className="py-3 px-4 font-semibold">Details</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {logs.length === 0 ? (
            <tr>
              <td colSpan={5} className="py-8 text-center text-slate-500">
                No audit log entries recorded yet.
              </td>
            </tr>
          ) : (
            logs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500">
                  {new Date(log.created_at).toLocaleString()}
                </td>
                <td className="py-2.5 px-4 text-slate-800">{log.actor_email || '—'}</td>
                <td className="py-2.5 px-4 font-mono font-semibold text-[#0B1F3A]">
                  {log.action}
                </td>
                <td className="py-2.5 px-4 text-slate-600">{log.entity_type}</td>
                <td className="py-2.5 px-4 font-mono text-slate-500 max-w-xs truncate">
                  {JSON.stringify(log.details)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
