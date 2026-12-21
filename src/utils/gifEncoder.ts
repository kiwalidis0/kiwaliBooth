import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { applyFilterToCanvas } from './filters';
import { isSafeImageUrl } from './validators';
import type { FilterType, PhotoAdjustments } from '../types/photobooth';

export interface GifFrameInput {
  dataUrl: string;
  filter?: FilterType;
  filterIntensity?: number;
  adjustments?: PhotoAdjustments;
  x?: number;
  y?: number;
  scale?: number;
}

export interface GifFrameBorderStyle {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
  caption?: string;
}

export interface GifGenerationOptions {
  delay?: number; // ms per frame (default 350)
  boomerang?: boolean; // ping-pong back and forth (default false)
  maxWidth?: number; // default 520px to maintain speed and crisp quality
  aspectRatio?: number; // target width / height of photo area (defaults to first image aspect)
  frameStyle?: GifFrameBorderStyle | null;
}

/**
 * Generate an animated GIF Blob from photo data URLs or styled CapturedPhoto frames.
 * Applies preset filters, intensity, fine adjustments, cover crop, and optional themed border.
 * Runs 100% in-browser with zero uploads.
 */
export async function createAnimatedGif(
  inputs: Array<string | GifFrameInput>,
  options: GifGenerationOptions = {}
): Promise<{ blob: Blob; objectUrl: string; dataUrl: string }> {
  if (inputs.length === 0) {
    throw new Error('At least one frame is required to generate a GIF');
  }

  const normalized: GifFrameInput[] = inputs.map((item) =>
    typeof item === 'string' ? { dataUrl: item } : item
  );

  const delay = options.delay ?? 350;
  const isBoomerang = options.boomerang ?? false;
  const maxWidth = options.maxWidth ?? 520;
  const frameStyle = options.frameStyle ?? null;

  // Load all images safely (rejecting insecure http:// URLs)
  const loadedFrames = await Promise.all(
    normalized.map(
      (frame) =>
        new Promise<{ img: HTMLImageElement; frame: GifFrameInput }>((resolve, reject) => {
          if (!isSafeImageUrl(frame.dataUrl)) {
            reject(new Error('Unsupported frame image URL'));
            return;
          }
          const img = new Image();
          if (frame.dataUrl.startsWith('https://')) {
            img.crossOrigin = 'Anonymous';
          }
          img.onload = () => resolve({ img, frame });
          img.onerror = () => reject(new Error('Failed to load frame image for GIF'));
          img.src = frame.dataUrl;
        })
    )
  );

  // If boomerang, sequence: 0, 1, 2, 3, 2, 1
  let frameSequence = [...loadedFrames];
  if (isBoomerang && loadedFrames.length > 2) {
    const reversedMiddle = [...loadedFrames.slice(1, -1)].reverse();
    frameSequence = [...loadedFrames, ...reversedMiddle];
  }

  // Determine uniform photo slot dimensions
  const firstImg = loadedFrames[0].img;
  const photoAspect =
    options.aspectRatio || (firstImg.naturalWidth || 4) / Math.max(1, firstImg.naturalHeight || 3);

  const borderPad = frameStyle ? 22 : 0;
  const bottomChin = frameStyle ? 56 : 0;

  const photoW = Math.min(maxWidth - borderPad * 2, firstImg.naturalWidth || maxWidth);
  const photoH = Math.max(1, Math.round(photoW / photoAspect));

  const targetWidth = Math.round(photoW + borderPad * 2);
  const targetHeight = Math.round(photoH + borderPad + bottomChin);

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const gif = GIFEncoder();

  for (const { img, frame } of frameSequence) {
    // Apply per-photo filter, intensity, and adjustments
    const hasFilter =
      (frame.filter && frame.filter !== 'normal' && (frame.filterIntensity ?? 100) > 0) ||
      Boolean(
        frame.adjustments &&
          (frame.adjustments.brightness !== 0 ||
            frame.adjustments.contrast !== 0 ||
            frame.adjustments.saturation !== 0 ||
            frame.adjustments.warmth !== 0)
      );
    const drawable = hasFilter
      ? applyFilterToCanvas(img, frame.filter || 'normal', frame.adjustments, frame.filterIntensity ?? 100)
      : img;

    // Clear / fill themed frame background
    if (frameStyle) {
      ctx.fillStyle = frameStyle.backgroundColor;
      ctx.fillRect(0, 0, targetWidth, targetHeight);
    } else {
      ctx.clearRect(0, 0, targetWidth, targetHeight);
    }

    // Cover-fit + respect photo scale multiplier
    const srcW = (drawable as HTMLImageElement).naturalWidth || drawable.width || 1;
    const srcH = (drawable as HTMLImageElement).naturalHeight || drawable.height || 1;
    const coverScale = Math.max(photoW / srcW, photoH / srcH) * Math.max(1, frame.scale ?? 1);
    const drawW = srcW * coverScale;
    const drawH = srcH * coverScale;
    const drawX = borderPad + (photoW - drawW) / 2;
    const drawY = borderPad + (photoH - drawH) / 2;

    ctx.save();
    ctx.beginPath();
    ctx.rect(borderPad, borderPad, photoW, photoH);
    ctx.clip();
    ctx.drawImage(drawable, drawX, drawY, drawW, drawH);
    ctx.restore();

    if (frameStyle) {
      // Crisp frame border around photo window
      ctx.strokeStyle = frameStyle.borderColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(borderPad, borderPad, photoW, photoH);

      // Chin caption / kiwalibooth brand footer
      ctx.fillStyle = frameStyle.textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = frameStyle.caption?.trim() || 'kiwalibooth';
      ctx.font = '600 16px "Fredoka", system-ui, sans-serif';
      ctx.fillText(label, targetWidth / 2, borderPad + photoH + bottomChin / 2);
    }

    const imgData = ctx.getImageData(0, 0, targetWidth, targetHeight);
    const palette = quantize(imgData.data, 256);
    const index = applyPalette(imgData.data, palette);

    gif.writeFrame(index, targetWidth, targetHeight, {
      palette,
      delay,
      repeat: 0, // 0 = loop forever
    });
  }

  gif.finish();
  const bytes = gif.bytes();
  const blob = new Blob([bytes as BlobPart], { type: 'image/gif' });
  const objectUrl = URL.createObjectURL(blob);

  return { blob, objectUrl, dataUrl: objectUrl };
}
