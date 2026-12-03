import QRCode from 'qrcode';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

/**
 * Generates a cryptographically random, URL-safe, non-sequential verification token.
 * Never embeds personal data inside the token or QR payload.
 */
export function generateSecureVerificationToken(byteLength = 24): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Generates a unique, human-readable Certificate ID (e.g. TCTI-2026-8F4K2M).
 */
export function generateCertificateId(): string {
  const year = new Date().getFullYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const code = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  return `TCTI-${year}-${code}`;
}

/**
 * Generates a unique application reference number (e.g. APP-2026-492817).
 */
export function generateApplicationNumber(): string {
  const year = new Date().getFullYear();
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const num = (((bytes[0] << 16) | (bytes[1] << 8) | bytes[2]) % 900000) + 100000;
  return `APP-${year}-${num}`;
}

/**
 * Builds the public verification URL encoded inside certificate QR codes.
 * Contains zero PII—only the opaque verification token.
 */
export function buildVerificationUrl(verificationToken: string): string {
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://yourdomain.pages.dev';
  return `${origin}/verify/${encodeURIComponent(verificationToken)}`;
}

export async function generateQrDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, {
    width: 320,
    margin: 1,
    color: {
      dark: '#0B1F3A',
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'H',
  });
}

/**
 * Exports a rendered A4 Landscape certificate DOM element to a crisp 297mm x 210mm PDF.
 */
export async function downloadCertificateElementAsPdf(
  element: HTMLElement,
  filename: string
): Promise<void> {
  const dataUrl = await toPng(element, {
    pixelRatio: 3,
    cacheBust: true,
    backgroundColor: '#FFFFFF',
  });

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pdf.addImage(dataUrl, 'PNG', 0, 0, 297, 210, undefined, 'FAST');
  pdf.save(filename);
}
