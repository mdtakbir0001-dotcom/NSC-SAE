import { FIELD_LIMITS, type DraftAttachment } from '../types/campus';

const MAX_PDF_BYTES = 680000;
const MAX_IMAGE_DATA_URL_LENGTH = 850000;

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  return Math.max(1, Math.round((dataUrl.length - commaIdx - 1) * 0.75));
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

function drawResizedImage(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number,
): string {
  const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function prepareAttachmentFromFile(file: File): Promise<DraftAttachment> {
  const safeName = (file.name || 'attachment').trim().slice(0, FIELD_LIMITS.attachmentName.max) || 'attachment';

  if (file.type === 'application/pdf' || safeName.toLowerCase().endsWith('.pdf')) {
    if (file.size > MAX_PDF_BYTES) {
      throw new Error(
        `This PDF is ${formatBytes(file.size)}. Please choose a PDF under 680 KB (or compress it / upload a photo of the page).`,
      );
    }
    const rawDataUrl = await readFileAsDataUrl(file);
    const pdfPrefix = 'data:application/pdf;base64,';
    const dataUrl = rawDataUrl.startsWith(pdfPrefix)
      ? rawDataUrl
      : `${pdfPrefix}${rawDataUrl.slice(rawDataUrl.indexOf(',') + 1)}`;

    if (dataUrl.length > FIELD_LIMITS.attachmentMaxDataUrl) {
      throw new Error('This PDF exceeds the maximum allowed size. Please compress it and try again.');
    }

    return {
      fileName: safeName,
      mimeType: 'application/pdf',
      kind: 'pdf',
      sizeBytes: Math.min(FIELD_LIMITS.attachmentMaxBytes, Math.max(1, file.size || estimateBase64Bytes(dataUrl))),
      dataUrl,
    };
  }

  if (file.type.startsWith('image/') && file.type !== 'image/svg+xml') {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not read the selected image file.'));
        el.src = objectUrl;
      });

      const attempts: Array<{ maxDim: number; quality: number }> = [
        { maxDim: 1400, quality: 0.84 },
        { maxDim: 1200, quality: 0.78 },
        { maxDim: 1000, quality: 0.72 },
        { maxDim: 900, quality: 0.64 },
        { maxDim: 780, quality: 0.56 },
        { maxDim: 640, quality: 0.50 },
      ];

      for (const { maxDim, quality } of attempts) {
        const dataUrl = drawResizedImage(img, maxDim, quality);
        const bytes = estimateBase64Bytes(dataUrl);
        if (dataUrl.length <= MAX_IMAGE_DATA_URL_LENGTH && bytes <= FIELD_LIMITS.attachmentMaxBytes) {
          return {
            fileName: safeName.replace(/\.(png|webp|bmp|gif)$/i, '.jpg'),
            mimeType: 'image/jpeg',
            kind: 'image',
            sizeBytes: bytes,
            dataUrl,
          };
        }
      }

      throw new Error('This image is still too large after compression. Please try another photo.');
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  throw new Error('Please choose a PDF file or a JPG, PNG, or WebP image.');
}

const ALLOWED_BLOB_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export function dataUrlToBlobUrl(dataUrl: string, _fallbackMime = 'application/pdf'): string {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1 || !dataUrl.startsWith('data:')) return '';
  const header = dataUrl.slice(0, commaIdx);
  const mimeMatch = /^data:([^;]+);base64$/i.exec(header);
  if (!mimeMatch) return '';
  const mimeType = mimeMatch[1].toLowerCase();
  if (!ALLOWED_BLOB_MIMES.has(mimeType)) return '';
  try {
    const binary = atob(dataUrl.slice(commaIdx + 1));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType });
    return URL.createObjectURL(blob);
  } catch {
    return '';
  }
}
