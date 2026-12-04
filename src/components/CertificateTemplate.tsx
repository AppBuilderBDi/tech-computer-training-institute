import { useEffect, useState } from 'react';
import { buildVerificationUrl, generateQrDataUrl } from '../lib/certificateUtils';
import { OFFICIAL_INSTITUTE_NAME_BN, OFFICIAL_INSTITUTE_NAME_EN } from '../lib/i18n';
import defaultEmblemUrl from '../assets/images/institute_emblem_1796302521612.jpg';

export interface CertificateRenderData {
  certificateId: string;
  verificationToken: string;
  studentName: string;
  fatherName: string;
  motherName: string;
  courseName: string;
  courseDuration: string;
  gradeResult: string;
  issueDate: string;
  status: 'valid' | 'revoked';
  instituteNameEn?: string;
  instituteNameBn?: string;
  instituteAddress?: string;
  certificateTitleEn?: string;
  certificateTitleBn?: string;
  logoUrl?: string | null;
  sealUrl?: string | null;
  signatureUrl?: string | null;
  authorizedSignatoryName?: string;
  authorizedSignatoryTitle?: string;
  publicPhotoUrl?: string | null;
  accentColor?: string;
}

interface CertificateTemplateProps {
  data: CertificateRenderData;
  id?: string;
}

/**
 * Exact A4 Landscape (1122px x 794px at 96dpi, 297mm x 210mm print ratio)
 * Official Certificate Design for TECH COMPUTER TRAINING INSTITUTE.
 */
export function CertificateTemplate({ data, id }: CertificateTemplateProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const verifyUrl = buildVerificationUrl(data.verificationToken);
  const accent = data.accentColor || '#B8860B';

  useEffect(() => {
    let active = true;
    generateQrDataUrl(verifyUrl)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [verifyUrl]);

  const logoSrc = data.logoUrl || defaultEmblemUrl;

  const studentNameLen = data.studentName.trim().length;
  const studentNameFontSize =
    studentNameLen <= 28
      ? '38px'
      : studentNameLen <= 36
      ? '33px'
      : studentNameLen <= 46
      ? '28px'
      : studentNameLen <= 58
      ? '24px'
      : '20px';

  const courseNameLen = data.courseName.trim().length;
  const courseNameFontSize =
    courseNameLen <= 42
      ? '26px'
      : courseNameLen <= 58
      ? '22px'
      : '19px';

  const formattedDate = (() => {
    try {
      return new Date(data.issueDate).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return data.issueDate;
    }
  })();

  return (
    <div
      id={id}
      data-certificate-root="true"
      data-qr-ready={qrDataUrl ? 'true' : 'false'}
      className="relative bg-white text-[#0B1F3A] select-none overflow-hidden"
      style={{
        width: '1122px',
        height: '794px',
        boxSizing: 'border-box',
      }}
    >
      {/* Outer Navy Architectural Border */}
      <div
        className="absolute inset-[18px] border-[6px] border-[#0B1F3A]"
        style={{ pointerEvents: 'none' }}
      />
      {/* Inner Gold Double Frame */}
      <div
        className="absolute inset-[30px] border-[2px]"
        style={{ borderColor: accent, pointerEvents: 'none' }}
      />
      <div
        className="absolute inset-[36px] border border-[#0B1F3A]/20"
        style={{ pointerEvents: 'none' }}
      />

      {/* Corner Ornaments */}
      {[
        'top-[24px] left-[24px] border-t-4 border-l-4',
        'top-[24px] right-[24px] border-t-4 border-r-4',
        'bottom-[24px] left-[24px] border-b-4 border-l-4',
        'bottom-[24px] right-[24px] border-b-4 border-r-4',
      ].map((pos, idx) => (
        <div
          key={idx}
          className={`absolute w-7 h-7 ${pos}`}
          style={{ borderColor: accent }}
        />
      ))}

      {/* Revoked Overlay if certificate is revoked */}
      {data.status === 'revoked' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/65 pointer-events-none">
          <div className="border-4 border-rose-700 px-10 py-4 rotate-[-14deg] bg-white/95 shadow-sm">
            <p className="text-4xl font-bold tracking-[0.25em] text-rose-700 uppercase text-center">
              REVOKED / বাতিলকৃত
            </p>
          </div>
        </div>
      )}

      {/* Certificate Main Content */}
      <div className="relative z-10 h-full px-[68px] py-[52px] flex flex-col justify-between box-border">
        {/* Header: Logo, Official Bangla & English Name, Optional Approved Student Photo */}
        <div className="shrink-0 flex items-start justify-between gap-6 border-b border-slate-200 pb-5">
          <div className="w-24 h-24 shrink-0 flex items-center justify-center">
            <img
              src={logoSrc}
              alt="Institute Emblem"
              crossOrigin="anonymous"
              referrerPolicy="no-referrer"
              className="w-22 h-22 object-contain rounded border border-[#0B1F3A]/15 bg-[#0B1F3A]"
            />
          </div>

          <div className="flex-1 min-w-0 text-center space-y-1">
            <p className="text-lg font-bold text-[#0B1F3A] leading-snug">
              {data.instituteNameBn || OFFICIAL_INSTITUTE_NAME_BN}
            </p>
            <h1 className="font-serif text-[26px] font-bold tracking-[0.06em] text-[#0B1F3A] uppercase leading-tight">
              {data.instituteNameEn || OFFICIAL_INSTITUTE_NAME_EN}
            </h1>
            <p className="text-xs text-slate-600">
              {data.instituteAddress ||
                'Academic Bhaban, Technical Training Zone, Dhaka, Bangladesh'}
            </p>
          </div>

          <div className="w-24 h-28 shrink-0 flex items-center justify-end">
            {data.publicPhotoUrl ? (
              <img
                src={data.publicPhotoUrl}
                alt={data.studentName}
                crossOrigin="anonymous"
                referrerPolicy="no-referrer"
                className="w-22 h-26 object-cover rounded border-2 border-[#0B1F3A]"
              />
            ) : (
              <div className="w-22 h-26 border border-dashed border-slate-200 rounded flex flex-col items-center justify-center text-[10px] text-slate-400 text-center px-1">
                <span>Credential</span>
                <span className="font-mono font-semibold text-[#0B1F3A]">
                  {data.certificateId.split('-')[1] || '2026'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Certificate Title & Citation Body */}
        <div className="text-center space-y-4 my-auto py-3">
          <div>
            <p className="text-sm font-semibold text-[#9A6F09]">
              {data.certificateTitleBn || 'সমাপনী প্রশিক্ষণ সনদপত্র'}
            </p>
            <h2
              className="font-serif text-[42px] font-bold tracking-wide leading-none mt-1"
              style={{ color: '#0B1F3A' }}
            >
              {data.certificateTitleEn || 'Certificate of Completion'}
            </h2>
          </div>

          <p className="text-sm text-slate-600 tracking-wide">
            This is to certify that
          </p>

          <div className="space-y-1">
            <p
              className={`font-serif font-bold text-[#0B1F3A] leading-tight border-b-2 border-[#B8860B]/50 inline-block pb-1 max-w-full ${
                studentNameLen <= 28 ? 'px-10' : 'px-6'
              } ${studentNameLen <= 68 ? 'whitespace-nowrap' : ''}`}
              style={{ fontSize: studentNameFontSize }}
            >
              {data.studentName}
            </p>
            <p className="text-sm text-slate-700 pt-1">
              Son / Daughter of{' '}
              <span className="font-semibold text-[#0B1F3A]">{data.fatherName}</span>{' '}
              &amp;{' '}
              <span className="font-semibold text-[#0B1F3A]">{data.motherName}</span>
            </p>
          </div>

          <p className="text-[15px] text-slate-700 max-w-3xl mx-auto leading-relaxed">
            has successfully completed the prescribed curriculum and practical examination for the course
          </p>

          <div className="max-w-3xl mx-auto bg-slate-50 border border-slate-200 rounded-md px-8 py-3.5">
            <p
              className="font-serif font-bold text-[#0B1F3A] leading-snug"
              style={{ fontSize: courseNameFontSize }}
            >
              {data.courseName}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-xs font-medium text-slate-600">
              <span>
                Course Duration:{' '}
                <strong className="text-[#0B1F3A]">{data.courseDuration}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Grade / Result:{' '}
                <strong className="text-[#9A6F09]">{data.gradeResult}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Footer: Certificate ID & Date, Official Seal, QR Code, Authorized Signature */}
        <div className="shrink-0 grid grid-cols-12 items-end gap-4 pt-4 border-t border-slate-200">
          {/* Left: Certificate ID & Issue Date */}
          <div className="col-span-4 space-y-1.5 text-left">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">
                Certificate ID
              </p>
              <p className="font-mono text-sm font-semibold text-[#0B1F3A] tabular-nums">
                {data.certificateId}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">
                Date of Issue
              </p>
              <p className="text-xs font-semibold text-[#0B1F3A] tabular-nums">
                {formattedDate}
              </p>
            </div>
          </div>

          {/* Center-Left: Official Institute Seal */}
          <div className="col-span-3 flex flex-col items-center justify-end">
            {data.sealUrl ? (
              <img
                src={data.sealUrl}
                alt="Official Institute Seal"
                crossOrigin="anonymous"
                referrerPolicy="no-referrer"
                className="w-20 h-20 object-contain"
              />
            ) : (
              <div className="w-20 h-20 rounded-full border-2 border-[#B8860B] flex flex-col items-center justify-center text-center p-1 bg-[#FBF6E8]/40">
                <span className="text-[7px] font-bold uppercase tracking-wider text-[#0B1F3A]">
                  TECH COMPUTER
                </span>
                <span className="text-[6px] text-[#9A6F09] font-semibold leading-tight my-0.5">
                  OFFICIAL SEAL
                </span>
                <span className="text-[6px] text-slate-600">VERIFIED</span>
              </div>
            )}
          </div>

          {/* Center-Right: QR Verification Code */}
          <div className="col-span-2 flex flex-col items-center justify-end">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Certificate QR Code"
                className="w-20 h-20 border border-slate-200 p-1 bg-white"
              />
            ) : (
              <div className="w-20 h-20 border border-slate-200 bg-slate-50" />
            )}
            <p className="text-[9px] text-slate-500 mt-1 text-center">
              Scan to verify online
            </p>
          </div>

          {/* Right: Authorized Signature */}
          <div className="col-span-3 flex flex-col items-center justify-end text-center">
            <div className="h-12 flex items-end justify-center mb-1">
              {data.signatureUrl ? (
                <img
                  src={data.signatureUrl}
                  alt="Authorized Signature"
                  crossOrigin="anonymous"
                  referrerPolicy="no-referrer"
                  className="max-h-12 object-contain"
                />
              ) : (
                <span className="font-serif italic text-xl text-[#0B1F3A]/80">
                  Authorized Registrar
                </span>
              )}
            </div>
            <div className="w-full border-t border-[#0B1F3A] pt-1">
              <p className="text-xs font-semibold text-[#0B1F3A]">
                {data.authorizedSignatoryName || 'Principal & Chief Instructor'}
              </p>
              <p className="text-[10px] text-slate-500">
                {data.authorizedSignatoryTitle || 'Director of Academic Certification'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
