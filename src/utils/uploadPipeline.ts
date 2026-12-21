/**
 * Client-side image upload pipeline.
 *
 * Responsibilities:
 * - Downscale photos larger than MAX_PX on their longest edge (prevents OOM on 4x phone photos)
 * - Re-encode photos to JPEG at quality 0.85, or preserve transparency as PNG for stickers/overlays
 * - Revoke any intermediate object URLs to free memory
 * - Return validation warnings for the caller to surface to the user
 *
 * Privacy: 100% in-browser, zero network requests.
 */

const MAX_PHOTO_PX = 2000;
const MAX_STICKER_PX = 800;
const MAX_OVERLAY_PX = 2000;
const MAX_STICKER_BYTES = 10_000_000; // 10 MB
const MAX_OVERLAY_BYTES = 15_000_000; // 15 MB
const OUTPUT_QUALITY = 0.85;

export interface UploadResult {
  dataUrl: string;
  width: number;
  height: number;
  /** Non-fatal warnings to show the user */
  warnings: string[];
}

function isHeicFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  return (
    file.type === 'image/heic' ||
    file.type === 'image/heif' ||
    lower.endsWith('.heic') ||
    lower.endsWith('.heif')
  );
}

/**
 * Process a single photo File through the downscale + JPEG encode pipeline.
 */
export async function processUploadedFile(file: File): Promise<UploadResult> {
  const warnings: string[] = [];
  const heic = isHeicFile(file);

  if (heic) {
    warnings.push('HEIC format may not display correctly in all browsers. Convert to JPEG for best results.');
  }

  if (file.size > 15_000_000) {
    warnings.push('Large file — processing may take a moment.');
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const { dataUrl, width, height } = await loadAndResize(objectUrl, {
      maxPx: MAX_PHOTO_PX,
      mimeType: 'image/jpeg',
      quality: OUTPUT_QUALITY,
      isHeic: heic,
    });

    if (width < 800 || height < 800) {
      warnings.push(
        `Photo is ${width}×${height}px — may appear soft in prints. For best quality use a photo at least 800×800px.`
      );
    }

    return { dataUrl, width, height, warnings };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Process a transparent PNG/WebP custom sticker safely with size limits and alpha preservation.
 */
export async function processUploadedSticker(file: File): Promise<UploadResult> {
  const warnings: string[] = [];
  const lower = file.name.toLowerCase();
  const isAllowed =
    file.type === 'image/png' ||
    file.type === 'image/webp' ||
    lower.endsWith('.png') ||
    lower.endsWith('.webp');

  if (!isAllowed) {
    throw new Error('Please choose a transparent PNG or WebP sticker image.');
  }

  if (file.size > MAX_STICKER_BYTES) {
    throw new Error('Sticker file is too large (max 10 MB).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const { dataUrl, width, height } = await loadAndResize(objectUrl, {
      maxPx: MAX_STICKER_PX,
      mimeType: 'image/png',
      isHeic: false,
    });
    return { dataUrl, width, height, warnings };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Process a transparent PNG custom frame overlay (e.g. Canva export) preserving alpha transparency.
 */
export async function processCustomFrameOverlay(file: File): Promise<UploadResult> {
  const warnings: string[] = [];
  const lower = file.name.toLowerCase();
  const isAllowed =
    file.type === 'image/png' ||
    file.type === 'image/webp' ||
    lower.endsWith('.png') ||
    lower.endsWith('.webp');

  if (!isAllowed) {
    throw new Error('Please upload a transparent PNG or WebP frame overlay.');
  }

  if (file.size > MAX_OVERLAY_BYTES) {
    throw new Error('Frame overlay file is too large (max 15 MB).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const { dataUrl, width, height } = await loadAndResize(objectUrl, {
      maxPx: MAX_OVERLAY_PX,
      mimeType: 'image/png',
      isHeic: false,
    });

    if (width < 400 || height < 400) {
      warnings.push(`Overlay is ${width}×${height}px — higher resolution PNGs look crisper on exported strips.`);
    }

    return { dataUrl, width, height, warnings };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadAndResize(
  src: string,
  options: { maxPx: number; mimeType: 'image/jpeg' | 'image/png'; quality?: number; isHeic: boolean }
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const longest = Math.max(img.naturalWidth, img.naturalHeight, 1);
      const scale = Math.min(1, options.maxPx / longest);
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas 2D context unavailable'));
        return;
      }

      ctx.drawImage(img, 0, 0, w, h);
      const dataUrl =
        options.mimeType === 'image/png'
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', options.quality ?? OUTPUT_QUALITY);
      resolve({ dataUrl, width: w, height: h });
    };
    img.onerror = () => {
      if (options.isHeic) {
        reject(new Error('This browser cannot decode HEIC photos directly. Please convert to JPEG or PNG first.'));
      } else {
        reject(new Error('Failed to decode image file. Please try another image.'));
      }
    };
    img.src = src;
  });
}
