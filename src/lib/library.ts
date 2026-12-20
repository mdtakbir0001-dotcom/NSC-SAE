import { FIELD_LIMITS } from '../types/campus';

export const LIBRARY_CATEGORIES = [
  'Physics',
  'Chemistry',
  'Mathematics',
  'Biology',
  'English',
  'ICT',
  'Bangla',
  'Reference',
] as const;

/**
 * Accepts empty string (PDF not uploaded yet) or a safe HTTPS URL matching
 * Firestore security rules (length 10–1000). Rejects javascript:, data:, http:, etc.
 */
export function isValidLibraryPdfUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed === '') return true;
  if (trimmed.length < 10 || trimmed.length > FIELD_LIMITS.bookPdfUrl.max) return false;
  if (!/^https:\/\/[^\s]+$/i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function hasAvailablePdf(raw: string | undefined | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return isValidLibraryPdfUrl(trimmed);
}

/**
 * Extracts Google Drive file ID from common share/view/download links.
 */
export function extractGoogleDriveFileId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname !== 'drive.google.com' && parsed.hostname !== 'docs.google.com') {
      return null;
    }
    const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch?.[1]) return fileMatch[1];
    const idParam = parsed.searchParams.get('id');
    if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) return idParam;
    return null;
  } catch {
    return null;
  }
}

export function isGoogleDrivePdfUrl(rawUrl: string): boolean {
  return Boolean(extractGoogleDriveFileId(rawUrl));
}

/**
 * Returns an iframe-friendly PDF reader URL.
 * - Google Drive links are normalized to `/preview`
 * - Direct HTTPS PDFs use standard PDF fragment parameters for page & zoom
 */
export function getBookReaderUrl(rawUrl: string, page: number, zoom: number): string {
  const trimmed = rawUrl.trim();
  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return `https://drive.google.com/file/d/${encodeURIComponent(driveId)}/preview`;
  }
  const base = trimmed.split('#')[0];
  const safePage = Math.max(1, Math.floor(page));
  const safeZoom = Math.min(250, Math.max(50, Math.round(zoom)));
  return `${base}#page=${safePage}&zoom=${safeZoom}&toolbar=1`;
}

/**
 * Returns a direct download URL when possible (normalizing Google Drive links).
 */
export function getBookDownloadUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveId)}`;
  }
  return trimmed;
}

/**
 * Maps Firebase or runtime errors to a concise, student/admin-friendly message.
 */
export function formatLibraryError(err: unknown): string {
  if (!err) return 'Unable to complete the request. Please try again.';
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('permission-denied') || raw.includes('PERMISSION_DENIED')) {
    return 'Permission denied. Please make sure you are signed in with an authorized Admin account.';
  }
  if (raw.includes('Quota exceeded')) {
    return 'Daily database quota reached. Please try again later.';
  }
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed.error) return formatLibraryError(parsed.error);
  } catch {
    // Plain message string
  }
  return raw.length > 180 ? `${raw.slice(0, 177)}...` : raw;
}

/**
 * Distinct academic textbook cover palettes for books without a custom cover image.
 */
export function getSubjectCoverPalette(category: string): {
  bg: string;
  accent: string;
  stripe: string;
  badge: string;
} {
  const key = category.trim().toLowerCase();
  if (key.includes('phys')) {
    return {
      bg: 'from-[#0f1e36] via-[#152d52] to-[#1e4273]',
      accent: 'text-sky-200',
      stripe: 'bg-sky-400',
      badge: 'bg-sky-400/20 text-sky-100 border-sky-300/30',
    };
  }
  if (key.includes('chem')) {
    return {
      bg: 'from-[#0d3b38] via-[#11524c] to-[#166d63]',
      accent: 'text-emerald-200',
      stripe: 'bg-emerald-400',
      badge: 'bg-emerald-400/20 text-emerald-100 border-emerald-300/30',
    };
  }
  if (key.includes('math')) {
    return {
      bg: 'from-[#1e2657] via-[#283373] to-[#344394]',
      accent: 'text-indigo-200',
      stripe: 'bg-indigo-400',
      badge: 'bg-indigo-400/20 text-indigo-100 border-indigo-300/30',
    };
  }
  if (key.includes('bio')) {
    return {
      bg: 'from-[#133a2c] via-[#1b523d] to-[#236b4f]',
      accent: 'text-teal-200',
      stripe: 'bg-teal-400',
      badge: 'bg-teal-400/20 text-teal-100 border-teal-300/30',
    };
  }
  if (key.includes('eng')) {
    return {
      bg: 'from-[#3b1d2e] via-[#542941] to-[#6e3654]',
      accent: 'text-rose-200',
      stripe: 'bg-rose-400',
      badge: 'bg-rose-400/20 text-rose-100 border-rose-300/30',
    };
  }
  if (key.includes('ict')) {
    return {
      bg: 'from-[#172554] via-[#1e3a8a] to-[#1d4ed8]',
      accent: 'text-blue-200',
      stripe: 'bg-amber-400',
      badge: 'bg-amber-400/20 text-amber-100 border-amber-300/30',
    };
  }
  return {
    bg: 'from-[#1e293b] via-[#334155] to-[#0f1e36]',
    accent: 'text-slate-200',
    stripe: 'bg-amber-400',
    badge: 'bg-white/15 text-slate-100 border-white/25',
  };
}
