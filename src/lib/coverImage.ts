import { FIELD_LIMITS } from '../types/campus';

const MAX_COVER_DATA_URL_LENGTH = 92000;
const ALLOWED_DATA_PREFIXES = [
  'data:image/jpeg;base64,',
  'data:image/png;base64,',
  'data:image/webp;base64,',
];

export function isValidCoverImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === '') return true;
  if (trimmed.length <= 500 && (trimmed.startsWith('https://') || trimmed.startsWith('/assets/'))) {
    return true;
  }
  if (
    trimmed.length >= 30 &&
    trimmed.length <= FIELD_LIMITS.magazineImageUrl.max &&
    ALLOWED_DATA_PREFIXES.some((prefix) => trimmed.startsWith(prefix))
  ) {
    return true;
  }
  return false;
}

function drawCoverCrop(
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  quality: number,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, targetWidth, targetHeight);

  const srcAspect = img.naturalWidth / img.naturalHeight;
  const dstAspect = targetWidth / targetHeight;

  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (srcAspect > dstAspect) {
    sw = img.naturalHeight * dstAspect;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / dstAspect;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressCoverImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
    throw new Error('Please choose a JPG, PNG, or WebP cover image.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image file.'));
      el.src = objectUrl;
    });

    const attempts: Array<{ w: number; h: number; q: number }> = [
      { w: 960, h: 540, q: 0.78 },
      { w: 800, h: 450, q: 0.72 },
      { w: 720, h: 405, q: 0.66 },
      { w: 640, h: 360, q: 0.58 },
      { w: 560, h: 315, q: 0.52 },
      { w: 480, h: 270, q: 0.46 },
    ];

    for (const { w, h, q } of attempts) {
      const dataUrl = drawCoverCrop(img, w, h, q);
      if (dataUrl.length <= MAX_COVER_DATA_URL_LENGTH) {
        return dataUrl;
      }
    }

    throw new Error('This cover image is still too large after compression. Please try another photo.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
