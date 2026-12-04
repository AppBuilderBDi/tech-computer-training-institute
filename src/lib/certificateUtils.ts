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

export const CERTIFICATE_WIDTH = 1122;
export const CERTIFICATE_HEIGHT = 794;

const CERTIFICATE_FONT_LOADS = [
  '400 16px "Plus Jakarta Sans"',
  '500 16px "Plus Jakarta Sans"',
  '600 16px "Plus Jakarta Sans"',
  '700 16px "Plus Jakarta Sans"',
  '500 24px "Cormorant Garamond"',
  '600 24px "Cormorant Garamond"',
  '700 38px "Cormorant Garamond"',
  'italic 500 20px "Cormorant Garamond"',
  '400 16px "Hind Siliguri"',
  '500 16px "Hind Siliguri"',
  '600 16px "Hind Siliguri"',
  '700 18px "Hind Siliguri"',
  '400 14px "JetBrains Mono"',
  '500 14px "JetBrains Mono"',
  '600 14px "JetBrains Mono"',
];

const FALLBACK_GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Hind+Siliguri:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';

let cachedFontEmbedCss: string | null = null;
let fontEmbedCssInFlight: Promise<string> | null = null;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert font blob to data URL'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

async function buildFontEmbedCss(): Promise<string> {
  if (typeof document === 'undefined') return '';

  const sheetUrls = Array.from(
    document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')
  )
    .map((link) => link.href)
    .filter((href) => href && href.includes('fonts.googleapis.com'));

  const urls = sheetUrls.length > 0 ? sheetUrls : [FALLBACK_GOOGLE_FONTS_URL];
  const fontFaceBlocks: string[] = [];

  for (const sheetUrl of urls) {
    try {
      const res = await fetch(sheetUrl, { mode: 'cors', cache: 'force-cache' });
      if (!res.ok) continue;
      const cssText = await res.text();

      // Match optional subset comment (e.g. /* bengali */) + @font-face { ... }
      const blockRegex = /(\/\*[^*]*\*\/\s*)?@font-face\s*\{[^}]+\}/g;
      let match: RegExpExecArray | null;
      while ((match = blockRegex.exec(cssText)) !== null) {
        const subsetComment = (match[1] || '').toLowerCase();
        // Skip unused subsets (cyrillic/greek/vietnamese) while keeping bengali, latin, latin-ext, or unannotated blocks
        if (
          subsetComment &&
          !subsetComment.includes('bengali') &&
          !subsetComment.includes('latin')
        ) {
          continue;
        }
        fontFaceBlocks.push(match[0]);
      }
    } catch {
      // Ignore stylesheet fetch errors and fall back gracefully
    }
  }

  if (fontFaceBlocks.length === 0) return '';

  const resolvedBlocks = await Promise.allSettled(
    fontFaceBlocks.map(async (block) => {
      const urlRegex = /url\((["']?)(https?:\/\/[^"')]+)\1\)/g;
      const replacements = new Map<string, string>();
      const matches = Array.from(block.matchAll(urlRegex));

      for (const m of matches) {
        const remoteUrl = m[2];
        if (!remoteUrl || replacements.has(remoteUrl)) continue;
        const fontRes = await fetch(remoteUrl, { mode: 'cors', cache: 'force-cache' });
        if (!fontRes.ok) {
          throw new Error(`Font fetch failed: ${remoteUrl}`);
        }
        const blob = await fontRes.blob();
        const dataUri = await blobToDataUrl(blob);
        replacements.set(remoteUrl, dataUri);
      }

      let updatedBlock = block;
      for (const [remoteUrl, dataUri] of replacements.entries()) {
        updatedBlock = updatedBlock.split(remoteUrl).join(dataUri);
      }
      return updatedBlock;
    })
  );

  const validCss = resolvedBlocks
    .filter((r): r is PromiseFulfilledResult<string> => r.status === 'fulfilled')
    .map((r) => r.value)
    .join('\n');

  if (validCss) {
    cachedFontEmbedCss = validCss;
  }
  return validCss;
}

export async function getCertificateFontEmbedCss(): Promise<string> {
  if (cachedFontEmbedCss) return cachedFontEmbedCss;
  if (!fontEmbedCssInFlight) {
    fontEmbedCssInFlight = buildFontEmbedCss().finally(() => {
      fontEmbedCssInFlight = null;
    });
  }
  return fontEmbedCssInFlight;
}

function waitWithTimeout<T>(promise: Promise<T>, ms: number): Promise<T | void> {
  return Promise.race([
    promise,
    new Promise<void>((resolve) => setTimeout(resolve, ms)),
  ]);
}

async function waitForQrReady(element: HTMLElement, timeoutMs = 3000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const certRoot = element.matches('[data-certificate-root]')
      ? element
      : element.querySelector<HTMLElement>('[data-certificate-root]');
    if (!certRoot || certRoot.dataset.qrReady === 'true') {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
}

async function waitForImagesLoaded(element: HTMLElement): Promise<void> {
  const imgs = Array.from(element.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      if (!img.getAttribute('src')) return;
      if (!img.complete) {
        await waitWithTimeout(
          new Promise<void>((resolve) => {
            const done = () => {
              img.removeEventListener('load', done);
              img.removeEventListener('error', done);
              resolve();
            };
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
          }),
          6000
        );
      }
      if (typeof img.decode === 'function') {
        await waitWithTimeout(img.decode().catch(() => {}), 2000);
      }
    })
  );
}

/**
 * Ensures all Google Fonts, QR codes, and certificate images are fully loaded
 * and painted before generating a PDF or opening the print dialog.
 */
export async function waitForCertificateReady(element: HTMLElement): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts) {
    await waitWithTimeout(
      Promise.allSettled([
        document.fonts.ready,
        ...CERTIFICATE_FONT_LOADS.map((fontDesc) => document.fonts.load(fontDesc)),
      ]),
      4000
    );
  }

  await waitForQrReady(element);
  await waitForImagesLoaded(element);

  if (typeof requestAnimationFrame === 'function') {
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
  }
}

/**
 * Exports a rendered A4 Landscape certificate DOM element (1122x794) to a crisp single-page 297mm x 210mm PDF.
 */
export async function downloadCertificateElementAsPdf(
  element: HTMLElement,
  filename: string
): Promise<void> {
  await waitForCertificateReady(element);
  const fontEmbedCSS = await waitWithTimeout(getCertificateFontEmbedCss(), 6000);

  const dataUrl = await toPng(element, {
    width: CERTIFICATE_WIDTH,
    height: CERTIFICATE_HEIGHT,
    canvasWidth: CERTIFICATE_WIDTH,
    canvasHeight: CERTIFICATE_HEIGHT,
    pixelRatio: 3,
    cacheBust: false,
    backgroundColor: '#FFFFFF',
    fontEmbedCSS: typeof fontEmbedCSS === 'string' && fontEmbedCSS ? fontEmbedCSS : undefined,
    fetchRequestInit: {
      mode: 'cors',
      cache: 'no-cache',
    },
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
