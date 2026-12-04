import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Printer } from 'lucide-react';
import {
  CertificateTemplate,
  type CertificateRenderData,
} from './CertificateTemplate';
import {
  CERTIFICATE_HEIGHT,
  CERTIFICATE_WIDTH,
  downloadCertificateElementAsPdf,
  waitForCertificateReady,
} from '../lib/certificateUtils';
import { useLanguage } from '../contexts/LanguageContext';

interface ScaledCertificateFrameProps {
  data: CertificateRenderData;
  showActions?: boolean;
  downloadLabel?: string;
}

export function ScaledCertificateFrame({
  data,
  showActions = true,
  downloadLabel,
}: ScaledCertificateFrameProps) {
  const { lang, t } = useLanguage();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.75);
  const [downloading, setDownloading] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const updateScale = () => {
      const availableWidth = el.clientWidth;
      if (availableWidth > 0) {
        setScale(Math.min(1, availableWidth / CERTIFICATE_WIDTH));
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handlePrint = async () => {
    setPrinting(true);
    try {
      const target = printRef.current || exportRef.current;
      if (target) {
        await waitForCertificateReady(target);
      }
      window.print();
    } finally {
      setPrinting(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!exportRef.current) return;
    setDownloading(true);
    setExportError(null);
    try {
      await downloadCertificateElementAsPdf(
        exportRef.current,
        `${data.certificateId}-Certificate.pdf`
      );
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Failed to generate PDF. Please use Print as PDF.'
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-4">
      {showActions && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500 font-mono tabular-nums">
            A4 Landscape · 297mm × 210mm · {data.certificateId}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrint}
              disabled={printing}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-slate-300 text-[#0B1F3A] bg-white hover:bg-slate-50 disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              {t.verify.printCertificate}
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#102A4C] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {downloading
                ? lang === 'bn'
                  ? 'পিডিএফ তৈরি হচ্ছে...'
                  : 'Generating PDF...'
                : downloadLabel || t.student.downloadPdf}
            </button>
          </div>
        </div>
      )}

      {exportError && (
        <p className="no-print text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded">
          {exportError}
        </p>
      )}

      {/* Responsive Preview Container */}
      <div
        ref={wrapperRef}
        className="no-print w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100 p-2 sm:p-4 flex justify-center"
      >
        <div
          style={{
            width: `${CERTIFICATE_WIDTH * scale}px`,
            height: `${CERTIFICATE_HEIGHT * scale}px`,
            position: 'relative',
          }}
        >
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              width: `${CERTIFICATE_WIDTH}px`,
              height: `${CERTIFICATE_HEIGHT}px`,
            }}
            className="shadow-md"
          >
            <CertificateTemplate data={data} />
          </div>
        </div>
      </div>

      {/* Dedicated unscaled desktop-dimension node (1122x794) for PDF export */}
      <div
        aria-hidden="true"
        className="no-print fixed -left-[10000px] top-0 pointer-events-none overflow-hidden"
        style={{
          width: `${CERTIFICATE_WIDTH}px`,
          height: `${CERTIFICATE_HEIGHT}px`,
        }}
      >
        <div
          ref={exportRef}
          style={{
            width: `${CERTIFICATE_WIDTH}px`,
            height: `${CERTIFICATE_HEIGHT}px`,
            margin: 0,
            padding: 0,
          }}
        >
          <CertificateTemplate data={data} />
        </div>
      </div>

      {/* Dedicated A4 Landscape print portal isolated outside #root */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="certificate-print-portal" aria-hidden="true">
            <div ref={printRef} className="certificate-print-sheet">
              <CertificateTemplate data={data} />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
