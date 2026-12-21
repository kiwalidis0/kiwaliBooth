import type {
  BoothStep,
  CapturedPhoto,
  FilterType,
  LayoutId,
  LayoutPhotoAssignments,
  SavedBoothSession,
  SavedSessionMeta,
  StickerItem,
  TemplateConfig,
} from '../types/photobooth';
import { DEFAULT_CUSTOM_THEME } from '../data/templates';

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

const VALID_STEPS = new Set<BoothStep>([
  'landing',
  'layout',
  'capture',
  'review',
  'editor',
  'download',
]);

const VALID_LAYOUT_IDS = new Set<LayoutId>([
  'single',
  'double',
  'triple',
  'classic4',
]);

const VALID_FILTERS = new Set<FilterType>([
  'normal',
  'warm',
  'vintage',
  'pastel',
  'bw',
  'cyber',
]);

/**
 * Validates whether a given string is a strictly valid 6-digit hex color (e.g. #FF00AA).
 */
export function isValidHexColor(color: unknown): color is string {
  return typeof color === 'string' && HEX_COLOR_REGEX.test(color);
}

/**
 * Validates that an image URL uses a safe scheme (data:image/, blob:, https://, or root-relative /).
 * Rejects insecure http:// mixed content and javascript: URLs.
 */
export function isSafeImageUrl(url: unknown): url is string {
  if (typeof url !== 'string' || !url) return false;
  return (
    url.startsWith('data:image/') ||
    url.startsWith('blob:') ||
    url.startsWith('https://') ||
    (url.startsWith('/') && !url.startsWith('//'))
  );
}

/**
 * Escapes characters with special meaning in XML/SVG to prevent attribute or element injection.
 */
export function escapeXml(str: unknown): string {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Sanitizes and validates a custom theme object.
 * Returns DEFAULT_CUSTOM_THEME if validation fails.
 */
export function sanitizeTheme(theme: unknown): TemplateConfig {
  if (!theme || typeof theme !== 'object') {
    return DEFAULT_CUSTOM_THEME;
  }

  const candidate = theme as Partial<TemplateConfig>;

  if (
    !isValidHexColor(candidate.backgroundColor) ||
    !isValidHexColor(candidate.borderColor) ||
    !isValidHexColor(candidate.textColor) ||
    !isValidHexColor(candidate.accentColor)
  ) {
    return DEFAULT_CUSTOM_THEME;
  }

  return {
    id: 'custom',
    name: typeof candidate.name === 'string' && candidate.name.trim() ? candidate.name.slice(0, 50) : DEFAULT_CUSTOM_THEME.name,
    description: typeof candidate.description === 'string' ? candidate.description.slice(0, 150) : DEFAULT_CUSTOM_THEME.description,
    theme: 'custom',
    backgroundColor: candidate.backgroundColor,
    borderColor: candidate.borderColor,
    textColor: candidate.textColor,
    accentColor: candidate.accentColor,
  };
}

export function isValidCapturedPhoto(photo: unknown): photo is CapturedPhoto {
  if (!photo || typeof photo !== 'object') return false;
  const p = photo as Partial<CapturedPhoto>;

  if (typeof p.id !== 'string' || !p.id) return false;
  if (typeof p.slotIndex !== 'number' || !Number.isInteger(p.slotIndex) || p.slotIndex < 0) return false;
  if (typeof p.dataUrl !== 'string' || (!p.dataUrl.startsWith('data:image/') && !p.dataUrl.startsWith('blob:'))) return false;
  if (typeof p.filter !== 'string' || !VALID_FILTERS.has(p.filter as FilterType)) return false;
  if (
    p.filterIntensity !== undefined &&
    (typeof p.filterIntensity !== 'number' || !Number.isFinite(p.filterIntensity) || p.filterIntensity < 0 || p.filterIntensity > 100)
  ) {
    return false;
  }
  if (typeof p.x !== 'number' || !Number.isFinite(p.x)) return false;
  if (typeof p.y !== 'number' || !Number.isFinite(p.y)) return false;
  if (typeof p.scale !== 'number' || !Number.isFinite(p.scale) || p.scale <= 0) return false;
  if (typeof p.rotation !== 'number' || !Number.isFinite(p.rotation)) return false;
  if (typeof p.originalWidth !== 'number' || p.originalWidth <= 0) return false;
  if (typeof p.originalHeight !== 'number' || p.originalHeight <= 0) return false;

  if (p.adjustments) {
    const adj = p.adjustments;
    if (
      typeof adj.brightness !== 'number' ||
      typeof adj.contrast !== 'number' ||
      typeof adj.saturation !== 'number' ||
      typeof adj.warmth !== 'number'
    ) {
      return false;
    }
  }

  return true;
}

export function isValidCapturedPhotoArray(photos: unknown): photos is CapturedPhoto[] {
  return Array.isArray(photos) && photos.every(isValidCapturedPhoto);
}

function isValidStickerItem(sticker: unknown): sticker is StickerItem {
  if (!sticker || typeof sticker !== 'object') return false;
  const s = sticker as Partial<StickerItem>;

  if (typeof s.id !== 'string' || !s.id) return false;
  if (typeof s.emoji !== 'string') return false;
  if (s.imageUrl !== undefined && !isSafeImageUrl(s.imageUrl)) return false;
  if (s.svgContent !== undefined && typeof s.svgContent !== 'string') return false;
  if (typeof s.x !== 'number' || !Number.isFinite(s.x)) return false;
  if (typeof s.y !== 'number' || !Number.isFinite(s.y)) return false;
  if (typeof s.scale !== 'number' || !Number.isFinite(s.scale) || s.scale <= 0) return false;
  if (typeof s.rotation !== 'number' || !Number.isFinite(s.rotation)) return false;
  if (s.flipX !== undefined && typeof s.flipX !== 'boolean') return false;

  return true;
}

function isValidLayoutPhotoAssignments(assignments: unknown): assignments is LayoutPhotoAssignments {
  if (!assignments || typeof assignments !== 'object') return false;
  for (const [key, val] of Object.entries(assignments as Record<string, unknown>)) {
    if (!VALID_LAYOUT_IDS.has(key as LayoutId)) return false;
    if (!Array.isArray(val) || !val.every(n => typeof n === 'number' && Number.isInteger(n) && n >= 0)) {
      return false;
    }
  }
  return true;
}

/**
 * Validates lightweight saved session metadata (without photos array).
 */
export function isSavedSessionMeta(data: unknown): data is SavedSessionMeta {
  if (!data || typeof data !== 'object') return false;
  const s = data as Partial<SavedSessionMeta>;

  if (typeof s.timestamp !== 'number' || !Number.isFinite(s.timestamp) || s.timestamp <= 0) return false;
  if (typeof s.step !== 'string' || !VALID_STEPS.has(s.step as BoothStep)) return false;
  if (typeof s.selectedTemplateId !== 'string' || !s.selectedTemplateId) return false;

  if (typeof s.activeStudioLayoutId !== 'string' || !VALID_LAYOUT_IDS.has(s.activeStudioLayoutId as LayoutId)) {
    return false;
  }

  if (!Array.isArray(s.selectedLayoutIds) || !s.selectedLayoutIds.every(id => VALID_LAYOUT_IDS.has(id))) {
    return false;
  }

  if (!Array.isArray(s.stickers) || !s.stickers.every(isValidStickerItem)) {
    return false;
  }

  if (!s.dateStamp || typeof s.dateStamp !== 'object' || typeof s.dateStamp.enabled !== 'boolean') {
    return false;
  }

  if (s.layoutPhotoAssignments !== undefined && !isValidLayoutPhotoAssignments(s.layoutPhotoAssignments)) {
    return false;
  }

  if (s.captureOrientation !== undefined && s.captureOrientation !== 'portrait' && s.captureOrientation !== 'landscape') {
    return false;
  }

  if (s.customOverlayUrl !== undefined && s.customOverlayUrl !== null && !isSafeImageUrl(s.customOverlayUrl)) {
    return false;
  }

  return true;
}

/**
 * Validates whether an unknown object loaded from storage conforms to SavedBoothSession.
 */
export function isSavedBoothSession(data: unknown): data is SavedBoothSession {
  if (!isSavedSessionMeta(data)) return false;
  const s = data as Partial<SavedBoothSession>;
  return isValidCapturedPhotoArray(s.photos);
}
