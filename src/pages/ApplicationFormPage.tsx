import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, FileText, Lock, ShieldCheck, Upload } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useInstitute } from '../contexts/InstituteContext';
import { isSupabaseConfigured, supabase, validateUploadFile } from '../lib/supabase';
import { generateApplicationNumber } from '../lib/certificateUtils';
import type { DocumentType, NidAvailability } from '../types/database';
import { SupabaseConfigBanner } from '../components/SupabaseConfigBanner';

export function ApplicationFormPage() {
  const { user, student, profile, loading: authLoading, refreshUserData } = useAuth();
  const { lang, t } = useLanguage();
  const { courses, settings } = useInstitute();
  const [searchParams] = useSearchParams();

  const preselectedCourse = searchParams.get('course') || '';

  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [birthplace, setBirthplace] = useState('');
  const [presentAddress, setPresentAddress] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [sameAsPresent, setSameAsPresent] = useState(false);
  const [courseId, setCourseId] = useState(preselectedCourse);
  const [educationalInfo, setEducationalInfo] = useState('');
  const [nidAvailability, setNidAvailability] = useState<NidAvailability>('available');
  const [nidNumberPrivate, setNidNumberPrivate] = useState('');

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [nidFrontFile, setNidFrontFile] = useState<File | null>(null);
  const [nidBackFile, setNidBackFile] = useState<File | null>(null);
  const [otherDocFile, setOtherDocFile] = useState<File | null>(null);

  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    if (student || profile) {
      setFullName((prev) => prev || student?.full_name || profile?.full_name || '');
      setFatherName((prev) => prev || student?.father_name || '');
      setMotherName((prev) => prev || student?.mother_name || '');
      setDob((prev) => prev || student?.date_of_birth || '');
      setGender((prev) => prev || student?.gender || '');
      setBirthplace((prev) => prev || student?.birthplace || '');
      setPresentAddress((prev) => prev || student?.present_address || '');
      setPermanentAddress((prev) => prev || student?.permanent_address || '');
      setEducationalInfo((prev) => prev || student?.educational_info || '');
    }
  }, [student, profile]);

  useEffect(() => {
    if (sameAsPresent) {
      setPermanentAddress(presentAddress);
    }
  }, [sameAsPresent, presentAddress]);

  useEffect(() => {
    if (!courseId && courses.length > 0) {
      setCourseId(preselectedCourse || courses[0].id);
    }
  }, [courses, courseId, preselectedCourse]);

  const selectedCourse = courses.find((c) => c.id === courseId) || courses[0];

  const handleFileChange = (
    e: ChangeEvent<HTMLInputElement>,
    setter: (f: File | null) => void,
    allowPdf = false
  ) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setter(null);
      return;
    }
    const check = validateUploadFile(file, { allowPdf });
    if (!check.valid) {
      setError(check.error || 'Invalid file.');
      e.target.value = '';
      setter(null);
      return;
    }
    setError(null);
    setter(file);
  };

  const uploadSingleDocument = async (
    uid: string,
    applicationId: string,
    docType: DocumentType,
    file: File
  ) => {
    if (!supabase) throw new Error('Supabase client is unavailable.');

    const cleanExt = (file.name.split('.').pop() || 'bin').replace(/[^a-zA-Z0-9]/g, '');
    const path = `${uid}/${applicationId}/${docType}-${Date.now()}.${cleanExt}`;

    const { error: uploadError } = await supabase.storage
      .from('student-documents')
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      throw new Error(`Upload failed (${file.name}): ${uploadError.message}`);
    }

    const { error: docRowError } = await supabase.from('documents').insert({
      application_id: applicationId,
      user_id: uid,
      document_type: docType,
      storage_bucket: 'student-documents',
      storage_path: path,
      original_filename: file.name,
      mime_type: file.type,
      file_size_bytes: file.size,
    });

    if (docRowError) {
      throw new Error(`Document metadata failed (${file.name}): ${docRowError.message}`);
    }

    return path;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supabase || !isSupabaseConfigured) {
      setError('Supabase must be configured before submitting certificate applications.');
      return;
    }
    if (!user) {
      setError('Please sign in first to submit an application.');
      return;
    }
    if (!consentAccepted) {
      setError('You must accept the privacy and verification consent statement.');
      return;
    }
    if (!photoFile) {
      setError('Student portrait photo is required.');
      return;
    }
    if (nidAvailability === 'available' && (!nidFrontFile || !nidBackFile)) {
      setError('Both NID Front and NID Back images are required when NID is available.');
      return;
    }
    if (nidAvailability === 'birth_certificate' && !otherDocFile && !nidFrontFile) {
      setError('Please upload your Birth Registration document image or PDF.');
      return;
    }
    if (!selectedCourse) {
      setError('Please select a valid course.');
      return;
    }

    setSubmitting(true);

    try {
      // Ensure student record exists
      let currentStudentId = student?.id;
      if (!currentStudentId) {
        const { data: existingStudent } = await supabase
          .from('students')
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle();

        if (existingStudent?.id) {
          currentStudentId = existingStudent.id;
        } else {
          const fallbackCode = `TT-${new Date().getFullYear()}-${Math.floor(
            100000 + Math.random() * 900000
          )}`;
          const { data: createdStudent, error: createStudentErr } = await supabase
            .from('students')
            .insert({
              user_id: user.id,
              student_code: fallbackCode,
              full_name: fullName.trim(),
              email: user.email || '',
              phone: profile?.phone || null,
            })
            .select('id')
            .single();
          if (createStudentErr) throw createStudentErr;
          currentStudentId = createdStudent.id;
        }
      }

      // Update student baseline profile
      await supabase
        .from('students')
        .update({
          full_name: fullName.trim(),
          father_name: fatherName.trim(),
          mother_name: motherName.trim(),
          date_of_birth: dob,
          gender: gender || null,
          birthplace: birthplace.trim(),
          present_address: presentAddress.trim(),
          permanent_address: permanentAddress.trim(),
          educational_info: educationalInfo.trim(),
        })
        .eq('id', currentStudentId);

      const appNumber = generateApplicationNumber();

      // Insert application
      const { data: appRow, error: appErr } = await supabase
        .from('applications')
        .insert({
          application_number: appNumber,
          student_id: currentStudentId,
          user_id: user.id,
          course_id: selectedCourse.id.startsWith('catalog-') ? null : selectedCourse.id,
          course_name_snapshot:
            lang === 'bn' ? selectedCourse.title_bn : selectedCourse.title_en,
          course_duration_snapshot:
            lang === 'bn' ? selectedCourse.duration_bn : selectedCourse.duration_en,
          full_name: fullName.trim(),
          father_name: fatherName.trim(),
          mother_name: motherName.trim(),
          date_of_birth: dob,
          gender: gender || null,
          birthplace: birthplace.trim(),
          present_address: presentAddress.trim(),
          permanent_address: permanentAddress.trim(),
          educational_info: educationalInfo.trim(),
          nid_availability: nidAvailability,
          nid_number_private: nidNumberPrivate.trim() || null,
          consent_accepted: true,
          consent_accepted_at: new Date().toISOString(),
          status: 'pending',
        })
        .select('id, application_number')
        .single();

      if (appErr) throw appErr;

      // Upload private documents
      const photoPath = await uploadSingleDocument(
        user.id,
        appRow.id,
        'student_photo',
        photoFile
      );

      await supabase
        .from('students')
        .update({ photo_path: photoPath })
        .eq('id', currentStudentId);

      if (nidFrontFile) {
        await uploadSingleDocument(user.id, appRow.id, 'nid_front', nidFrontFile);
      }
      if (nidBackFile) {
        await uploadSingleDocument(user.id, appRow.id, 'nid_back', nidBackFile);
      }
      if (otherDocFile) {
        await uploadSingleDocument(
          user.id,
          appRow.id,
          'academic_certificate',
          otherDocFile
        );
      }

      await refreshUserData();
      setSubmittedRef(appRow.application_number);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Application submission failed. Please review your inputs and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-600">
        {t.common.loading}
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-14rem)] bg-slate-50 py-10 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {!isSupabaseConfigured && <SupabaseConfigBanner />}

        {!user ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-4">
            <Lock className="w-8 h-8 text-[#0B1F3A] mx-auto" />
            <h1 className="font-serif text-3xl font-bold text-[#0B1F3A]">
              {t.applicationForm.title}
            </h1>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              {lang === 'bn'
                ? 'সনদপত্রের আবেদন জমা দিতে এবং আপনার প্রাইভেট ডকুমেন্ট আপলোড করতে অনুগ্রহ করে শিক্ষার্থী অ্যাকাউন্টে লগইন বা নিবন্ধন করুন।'
                : 'Please sign in or register a student account to submit a certificate application and securely upload your identity documents.'}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <Link
                to="/login"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#102A4C] rounded-md"
              >
                {t.nav.login}
              </Link>
              <Link
                to="/register"
                className="px-5 py-2.5 text-sm font-semibold text-[#0B1F3A] border border-slate-300 bg-white hover:bg-slate-50 rounded-md"
              >
                {t.nav.register}
              </Link>
            </div>
          </div>
        ) : submittedRef ? (
          <div className="bg-white border border-emerald-300 rounded-lg p-8 text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
            <h1 className="font-serif text-3xl font-bold text-[#0B1F3A]">
              {t.applicationForm.successMsg}
            </h1>
            <p className="font-mono text-2xl font-bold text-[#9A6F09] tabular-nums">
              {submittedRef}
            </p>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              {lang === 'bn'
                ? 'আপনার আবেদন ও ডকুমেন্ট অ্যাডমিন যাচাইয়ের জন্য অপেক্ষমাণ রয়েছে। আপনি ড্যাশবোর্ড থেকে সর্বশেষ অবস্থা দেখতে পারবেন।'
                : 'Your application and private documents are now queued for manual registrar verification. Track status updates in your Student Portal.'}
            </p>
            <div className="pt-2">
              <Link
                to="/dashboard"
                className="inline-flex items-center px-6 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#102A4C] rounded-md"
              >
                {t.nav.studentPortal}
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-slate-200 rounded-lg p-6 sm:p-10 space-y-8"
          >
            <div className="border-b border-slate-200 pb-6 space-y-1.5">
              <p className="text-xs font-semibold text-[#9A6F09]">
                {lang === 'bn' ? settings.name_bn : settings.name_en}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#0B1F3A]">
                {t.applicationForm.title}
              </h1>
              <p className="text-sm text-slate-600">{t.applicationForm.subtitle}</p>
            </div>

            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded-md p-4 text-sm">
                {error}
              </div>
            )}

            {/* Section 1: Personal Info */}
            <fieldset className="space-y-4">
              <legend className="text-base font-semibold text-[#0B1F3A] pb-2 border-b border-slate-100 w-full">
                {t.applicationForm.personalSection}
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.applicationForm.fullName} *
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
                    {t.applicationForm.fatherName} *
                  </label>
                  <input
                    type="text"
                    required
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.applicationForm.motherName} *
                  </label>
                  <input
                    type="text"
                    required
                    value={motherName}
                    onChange={(e) => setMotherName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.applicationForm.dob} *
                  </label>
                  <input
                    type="date"
                    required
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.applicationForm.gender}
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#0B1F3A]"
                  >
                    <option value="">-- Select --</option>
                    <option value="male">Male / পুরুষ</option>
                    <option value="female">Female / নারী</option>
                    <option value="other">Other / অন্যান্য</option>
                  </select>
                </div>
              </div>
            </fieldset>

            {/* Section 2: Address */}
            <fieldset className="space-y-4">
              <legend className="text-base font-semibold text-[#0B1F3A] pb-2 border-b border-slate-100 w-full">
                {t.applicationForm.addressSection}
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.applicationForm.birthplace} *
                  </label>
                  <input
                    type="text"
                    required
                    value={birthplace}
                    onChange={(e) => setBirthplace(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.applicationForm.presentAddress} *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={presentAddress}
                    onChange={(e) => setPresentAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A]"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      {t.applicationForm.permanentAddress} *
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sameAsPresent}
                        onChange={(e) => setSameAsPresent(e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      {t.applicationForm.sameAsPresent}
                    </label>
                  </div>
                  <textarea
                    required
                    rows={3}
                    value={permanentAddress}
                    onChange={(e) => setPermanentAddress(e.target.value)}
                    disabled={sameAsPresent}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A] disabled:bg-slate-50"
                  />
                </div>
              </div>
            </fieldset>

            {/* Section 3: Course & Educational Info */}
            <fieldset className="space-y-4">
              <legend className="text-base font-semibold text-[#0B1F3A] pb-2 border-b border-slate-100 w-full">
                {t.applicationForm.courseSection}
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.applicationForm.courseSelect} *
                  </label>
                  <select
                    required
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#0B1F3A]"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {lang === 'bn' ? c.title_bn : c.title_en}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.applicationForm.courseDuration}
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={
                      selectedCourse
                        ? lang === 'bn'
                          ? selectedCourse.duration_bn
                          : selectedCourse.duration_en
                        : ''
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-md bg-slate-50 text-slate-700"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.applicationForm.educationalInfo} *
                  </label>
                  <input
                    type="text"
                    required
                    value={educationalInfo}
                    onChange={(e) => setEducationalInfo(e.target.value)}
                    placeholder="e.g. HSC (Science) - 2024, Dhaka Board"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A]"
                  />
                </div>
              </div>
            </fieldset>

            {/* Section 4: NID & Private Document Uploads */}
            <fieldset className="space-y-4">
              <legend className="text-base font-semibold text-[#0B1F3A] pb-2 border-b border-slate-100 w-full flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#9A6F09]" />
                {t.applicationForm.documentsSection}
              </legend>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.applicationForm.nidAvailability} *
                  </label>
                  <select
                    value={nidAvailability}
                    onChange={(e) =>
                      setNidAvailability(e.target.value as NidAvailability)
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#0B1F3A]"
                  >
                    <option value="available">{t.applicationForm.nidAvailable}</option>
                    <option value="birth_certificate">
                      {t.applicationForm.nidBirthCert}
                    </option>
                    <option value="not_available">
                      {t.applicationForm.nidNotAvailable}
                    </option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.applicationForm.nidNumberOptional}
                  </label>
                  <input
                    type="text"
                    value={nidNumberPrivate}
                    onChange={(e) => setNidNumberPrivate(e.target.value)}
                    disabled={nidAvailability === 'not_available'}
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-[#0B1F3A] disabled:bg-slate-100"
                  />
                </div>

                {/* Student Photo */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.applicationForm.photoUpload} *
                  </label>
                  <label className="flex items-center gap-2.5 px-3.5 py-2.5 border border-dashed border-slate-300 rounded-md bg-slate-50 hover:bg-slate-100 cursor-pointer text-xs text-slate-700">
                    <Upload className="w-4 h-4 text-[#0B1F3A] shrink-0" />
                    <span className="truncate">
                      {photoFile ? photoFile.name : 'Choose student portrait image...'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      required
                      onChange={(e) => handleFileChange(e, setPhotoFile, false)}
                      className="sr-only"
                    />
                  </label>
                </div>

                {/* Other Document */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.applicationForm.otherDocUpload}
                  </label>
                  <label className="flex items-center gap-2.5 px-3.5 py-2.5 border border-dashed border-slate-300 rounded-md bg-slate-50 hover:bg-slate-100 cursor-pointer text-xs text-slate-700">
                    <FileText className="w-4 h-4 text-[#0B1F3A] shrink-0" />
                    <span className="truncate">
                      {otherDocFile ? otherDocFile.name : 'Choose academic / birth doc...'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={(e) => handleFileChange(e, setOtherDocFile, true)}
                      className="sr-only"
                    />
                  </label>
                </div>

                {/* NID Front */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.applicationForm.nidFrontUpload}{' '}
                    {nidAvailability === 'available' ? '*' : ''}
                  </label>
                  <label className="flex items-center gap-2.5 px-3.5 py-2.5 border border-dashed border-slate-300 rounded-md bg-slate-50 hover:bg-slate-100 cursor-pointer text-xs text-slate-700">
                    <Upload className="w-4 h-4 text-[#0B1F3A] shrink-0" />
                    <span className="truncate">
                      {nidFrontFile ? nidFrontFile.name : 'Choose NID front image...'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      required={nidAvailability === 'available'}
                      onChange={(e) => handleFileChange(e, setNidFrontFile, false)}
                      className="sr-only"
                    />
                  </label>
                </div>

                {/* NID Back */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.applicationForm.nidBackUpload}{' '}
                    {nidAvailability === 'available' ? '*' : ''}
                  </label>
                  <label className="flex items-center gap-2.5 px-3.5 py-2.5 border border-dashed border-slate-300 rounded-md bg-slate-50 hover:bg-slate-100 cursor-pointer text-xs text-slate-700">
                    <Upload className="w-4 h-4 text-[#0B1F3A] shrink-0" />
                    <span className="truncate">
                      {nidBackFile ? nidBackFile.name : 'Choose NID back image...'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      required={nidAvailability === 'available'}
                      onChange={(e) => handleFileChange(e, setNidBackFile, false)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            </fieldset>

            {/* Consent Checkbox */}
            <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
              <label className="flex items-start gap-3 cursor-pointer text-xs text-slate-700 leading-relaxed">
                <input
                  type="checkbox"
                  required
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-1 rounded border-slate-300 shrink-0"
                />
                <span>{t.applicationForm.consentLabel}</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-4 pt-2">
              <Link
                to="/dashboard"
                className="px-5 py-2.5 text-sm font-medium text-slate-600 hover:text-[#0B1F3A]"
              >
                {t.common.cancel}
              </Link>
              <button
                type="submit"
                disabled={!isSupabaseConfigured || submitting}
                className="px-7 py-3 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#102A4C] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
              >
                {submitting
                  ? t.applicationForm.submitting
                  : t.applicationForm.submitBtn}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
