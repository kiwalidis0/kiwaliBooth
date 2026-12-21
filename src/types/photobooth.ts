export type BoothStep = 'landing' | 'layout' | 'capture' | 'review' | 'editor' | 'download';

export type ColorTheme = 'pink' | 'blue' | 'pastel-red' | 'green' | 'purple' | 'amber';

export type AppFontSize = 'compact' | 'normal' | 'large';

export type LayoutId = 'single' | 'double' | 'triple' | 'classic4';

export interface PhotoSlot {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  borderRadius: number;
}

export interface LayoutConfig {
  id: LayoutId;
  name: string;
  subtitle: string;
  shotsCount: number;
  width: number;
  height: number;
  slots: PhotoSlot[];
}

export type FilterType = 'normal' | 'warm' | 'vintage' | 'pastel' | 'bw' | 'cyber';

export interface FilterConfig {
  id: FilterType;
  name: string;
  cssFilter: string;
  colorGrade: string; // Tailwind color or hex for swatch
}

export interface PhotoAdjustments {
  brightness: number; // -100 to 100 (0 = neutral)
  contrast: number;   // -100 to 100 (0 = neutral)
  saturation: number; // -100 to 100 (0 = neutral)
  warmth: number;     // -100 to 100 (0 = neutral)
}

export interface CapturedPhoto {
  id: string;
  slotIndex: number;
  dataUrl: string;
  filter: FilterType;
  filterIntensity?: number; // 0 to 100 (default 100)
  adjustments?: PhotoAdjustments;
  x: number; // relative pan within slot
  y: number;
  scale: number; // 1.0 = fit/cover default
  rotation: number;
  originalWidth: number;
  originalHeight: number;
}

export interface SavedSessionMeta {
  step: BoothStep;
  selectedLayoutIds: LayoutId[];
  activeStudioLayoutId: LayoutId;
  selectedTemplateId: string;
  dateStamp: DateStampConfig;
  stickers: StickerItem[];
  layoutPhotoAssignments?: LayoutPhotoAssignments;
  captureOrientation?: CaptureOrientation;
  customOverlayUrl?: string | null;
  timestamp: number;
}

export interface SavedBoothSession extends SavedSessionMeta {
  photos: CapturedPhoto[];
}

export type TemplateTheme =
  | 'white'
  | 'colorblocks'
  | 'pastel'
  | 'noir'
  | 'polaroid'
  | 'filmstrip'
  | 'minimal'
  | 'retro90'
  | 'doodles'
  | 'holiday-pine'
  | 'holiday-crimson'
  | 'holiday-frost'
  | 'holiday-candycane'
  | 'nye-midnight'
  | 'nye-champagne'
  | 'holiday-capybara'
  | 'holiday-cat'
  | 'holiday-dog'
  | 'holiday-monkey'
  | 'holiday-penguin'
  | 'holiday-pig'
  | 'custom';

export type TemplateCategory = 'classic' | 'holiday';
export type TemplateSeasonTag = 'Christmas' | 'Winter' | 'New Year' | 'Holiday Pals';

export interface TemplateConfig {
  id: string;
  name: string;
  description: string;
  theme: TemplateTheme;
  category?: TemplateCategory;
  seasonTag?: TemplateSeasonTag;
  backgroundColor: string;
  borderColor: string;
  textColor: string;
  accentColor: string;
}

export type StampFont = 'Fredoka' | 'Open Sans';
export type StampFormat = 'YYYY.MM.DD' | 'DD.MM.YYYY' | 'MM.DD.YYYY' | 'custom';

export interface DateStampConfig {
  enabled: boolean;
  stampEnabled?: boolean;
  dateEnabled?: boolean;
  stampText?: string;
  dateText?: string;
  font: StampFont;
  color: string;
  format: StampFormat;
  customText: string;
  fontSize?: number;
  stampFontSize?: number;
  dateFontSize?: number;
}

export interface StickerItem {
  id: string;
  emoji: string;
  imageUrl?: string;
  svgContent?: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  flipX?: boolean;
}

export type CameraFacingMode = 'user' | 'environment';
export type CaptureOrientation = 'portrait' | 'landscape';
export type LayoutPhotoAssignments = Record<LayoutId, number[]>;
export type FinalImagesMap = Partial<Record<LayoutId, string>>;

