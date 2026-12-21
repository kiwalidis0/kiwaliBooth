import type { LayoutId } from '../types/photobooth';
import { isSafeImageUrl } from './validators';

export type ExportImageFormat = 'png' | 'jpg';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (!isSafeImageUrl(src)) {
      reject(new Error('Unsupported image URL'));
      return;
    }
    const img = new Image();
    if (src.startsWith('https://')) {
      img.crossOrigin = 'Anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load photostrip image'));
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Convert an exported photostrip data URL to either PNG or high-quality JPG.
 */
export async function convertImageFormat(
  sourceDataUrl: string,
  format: ExportImageFormat,
  jpgQuality = 0.92
): Promise<string> {
  if (format === 'png') return sourceDataUrl;

  const img = await loadImage(sourceDataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Fill white backing before encoding opaque JPEG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);

  return canvas.toDataURL('image/jpeg', jpgQuality);
}

/**
 * Render a 1080x1920 (9:16) Instagram/TikTok Story share card
 * with a soft blurred ambient backdrop and centered framed photostrip.
 */
export async function generateStoryShareCard(
  stripDataUrl: string,
  options: {
    backdropColor?: string;
    accentColor?: string;
    isDark?: boolean;
    format?: ExportImageFormat;
  } = {}
): Promise<string> {
  const img = await loadImage(stripDataUrl);
  const W = 1080;
  const H = 1920;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // 1. Base gradient backdrop
  const baseBg = options.backdropColor || (options.isDark ? '#0F1115' : '#FAF7F5');
  ctx.fillStyle = baseBg;
  ctx.fillRect(0, 0, W, H);

  // 2. Soft heavily-blurred cover backdrop from the photostrip itself
  ctx.save();
  ctx.filter = 'blur(64px) saturate(1.15)';
  ctx.globalAlpha = 0.42;
  const coverScale = Math.max(W / img.naturalWidth, H / img.naturalHeight) * 1.12;
  const bgW = img.naturalWidth * coverScale;
  const bgH = img.naturalHeight * coverScale;
  ctx.drawImage(img, (W - bgW) / 2, (H - bgH) / 2, bgW, bgH);
  ctx.restore();

  // 3. Soft translucent veil so foreground strip pops cleanly
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(15, 15, 18, 0.16)');
  grad.addColorStop(0.5, 'rgba(15, 15, 18, 0.08)');
  grad.addColorStop(1, 'rgba(15, 15, 18, 0.28)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // 4. Center strip inside safe story margins (leaving top/bottom safe zones for IG/TikTok UI)
  const maxStripW = W * 0.78;
  const maxStripH = H * 0.76;
  const scale = Math.min(maxStripW / img.naturalWidth, maxStripH / img.naturalHeight);
  const drawW = Math.round(img.naturalWidth * scale);
  const drawH = Math.round(img.naturalHeight * scale);
  const drawX = Math.round((W - drawW) / 2);
  const drawY = Math.round((H - drawH) / 2 - 20);
  const radius = 28;

  // Soft elevation shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
  ctx.shadowBlur = 54;
  ctx.shadowOffsetY = 24;
  drawRoundedRectPath(ctx, drawX, drawY, drawW, drawH, radius);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Clipped photostrip
  ctx.save();
  drawRoundedRectPath(ctx, drawX, drawY, drawW, drawH, radius);
  ctx.clip();
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();

  // Subtle crisp border
  ctx.save();
  drawRoundedRectPath(ctx, drawX, drawY, drawW, drawH, radius);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Subtle kiwalibooth studio pill near bottom
  const badgeText = 'kiwalibooth';
  ctx.save();
  ctx.font = '600 28px "Fredoka", system-ui, sans-serif';
  const textW = ctx.measureText(badgeText).width;
  const pillW = textW + 52;
  const pillH = 52;
  const pillX = (W - pillW) / 2;
  const pillY = H - 140;
  drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 26);
  ctx.fillStyle = 'rgba(15, 15, 18, 0.58)';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, W / 2, pillY + pillH / 2 + 1);
  ctx.restore();

  return options.format === 'jpg'
    ? canvas.toDataURL('image/jpeg', 0.93)
    : canvas.toDataURL('image/png');
}

/**
 * Render a 1200x1800 (4x6 inch @ 300 DPI) print-ready sheet.
 * Vertical strips (classic4 / triple / double) are placed 2-up side by side with subtle cut guides
 * so a standard 4x6 photo print produces two authentic strips.
 * Polaroid (single) is centered with clean print margins.
 */
export async function generatePrintSheet4x6(
  stripDataUrl: string,
  layoutId: LayoutId,
  format: ExportImageFormat = 'jpg'
): Promise<string> {
  const img = await loadImage(stripDataUrl);
  const W = 1200; // 4 inches @ 300 DPI
  const H = 1800; // 6 inches @ 300 DPI

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Crisp photographic paper white
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  if (layoutId === 'single') {
    // Center single Polaroid cleanly with generous balanced 4x6 print border
    const padX = 72;
    const padY = 90;
    const scale = Math.min((W - padX * 2) / img.naturalWidth, (H - padY * 2) / img.naturalHeight);
    const drawW = Math.round(img.naturalWidth * scale);
    const drawH = Math.round(img.naturalHeight * scale);
    const x = Math.round((W - drawW) / 2);
    const y = Math.round((H - drawH) / 2);
    ctx.drawImage(img, x, y, drawW, drawH);

    // Subtle hairline trim frame
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, drawW, drawH);
  } else {
    // 2-up photobooth strips (two 2x6 strips side by side)
    const halfW = W / 2; // 600px
    const margin = 16;
    const scale = Math.min((halfW - margin * 2) / img.naturalWidth, (H - margin * 2) / img.naturalHeight);
    const drawW = Math.round(img.naturalWidth * scale);
    const drawH = Math.round(img.naturalHeight * scale);
    const drawY = Math.round((H - drawH) / 2);

    const leftX = Math.round((halfW - drawW) / 2);
    const rightX = Math.round(halfW + (halfW - drawW) / 2);

    ctx.drawImage(img, leftX, drawY, drawW, drawH);
    ctx.drawImage(img, rightX, drawY, drawW, drawH);

    // Subtle dashed center cut guide for clean trimming after printing
    ctx.save();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 12]);
    ctx.beginPath();
    ctx.moveTo(halfW, 18);
    ctx.lineTo(halfW, H - 18);
    ctx.stroke();
    ctx.restore();
  }

  return format === 'jpg'
    ? canvas.toDataURL('image/jpeg', 0.95)
    : canvas.toDataURL('image/png');
}
