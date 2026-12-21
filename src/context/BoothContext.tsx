import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import type {
  BoothStep,
  LayoutId,
  CapturedPhoto,
  DateStampConfig,
  StickerItem,
  FilterType,
  ColorTheme,
  AppFontSize,
  CameraFacingMode,
  CaptureOrientation,
  LayoutPhotoAssignments,
  FinalImagesMap,
  TemplateConfig,
  PhotoAdjustments,
  SavedBoothSession,
  SavedSessionMeta,
} from '../types/photobooth';
import { LAYOUTS } from '../data/layouts';
import { TEMPLATES, DEFAULT_CUSTOM_THEME } from '../data/templates';
import { setSoundMuted } from '../utils/audio';
import {
  savePhotosToDb,
  saveSessionMetaToDb,
  loadSessionFromDb,
  clearSessionFromDb,
} from '../utils/sessionStorageDb';
import { getFormattedDate } from '../utils/date';
import { isHolidaySeason } from '../utils/season';
import { sanitizeTheme } from '../utils/validators';
import { BoothContext } from './boothContextValue';

const THEME_PALETTES: Record<
  ColorTheme,
  { primary: string; hover: string; soft: string; border: string; rgb: string; softRgb: string }
> = {
  pink: {
    primary: '#FF6B81',
    hover: '#FF526C',
    soft: '#FFE4E8',
    border: 'rgba(255, 107, 129, 0.4)',
    rgb: '255 107 129',
    softRgb: '255 228 232',
  },
  blue: {
    primary: '#3B82F6',
    hover: '#2563EB',
    soft: '#DBEAFE',
    border: 'rgba(59, 130, 246, 0.4)',
    rgb: '59 130 246',
    softRgb: '219 234 254',
  },
  'pastel-red': {
    primary: '#F87171',
    hover: '#EF4444',
    soft: '#FEE2E2',
    border: 'rgba(248, 113, 113, 0.4)',
    rgb: '248 113 113',
    softRgb: '254 226 226',
  },
  green: {
    primary: '#10B981',
    hover: '#059669',
    soft: '#D1FAE5',
    border: 'rgba(16, 185, 129, 0.4)',
    rgb: '16 185 129',
    softRgb: '209 250 229',
  },
  purple: {
    primary: '#A855F7',
    hover: '#9333EA',
    soft: '#F3E8FF',
    border: 'rgba(168, 85, 247, 0.4)',
    rgb: '168 85 247',
    softRgb: '243 232 255',
  },
  amber: {
    primary: '#F59E0B',
    hover: '#D97706',
    soft: '#FEF3C7',
    border: 'rgba(245, 158, 11, 0.4)',
    rgb: '245 158 11',
    softRgb: '254 243 199',
  },
};

const HOLIDAY_PALETTES = {
  light: {
    primary: '#B91C1C',
    hover: '#991B1B',
    soft: '#FEF2F2',
    border: 'rgba(185, 28, 28, 0.35)',
    rgb: '185 28 28',
    softRgb: '254 242 242',
    pine: '#1B4332',
    gold: '#B45309',
  },
  dark: {
    primary: '#E11D48',
    hover: '#BE123C',
    soft: '#2D1418',
    border: 'rgba(225, 29, 72, 0.42)',
    rgb: '225 29 72',
    softRgb: '45 20 24',
    pine: '#34D399',
    gold: '#F59E0B',
  },
};

const DEFAULT_PHOTO_ASSIGNMENTS: LayoutPhotoAssignments = {
  single: [0],
  double: [0, 1],
  triple: [0, 1, 2],
  classic4: [0, 1, 2, 3],
};

const createDefaultDateStamp = (): DateStampConfig => ({
  enabled: true,
  stampEnabled: false,
  dateEnabled: true,
  stampText: '',
  dateText: getFormattedDate('YYYY.MM.DD'),
  font: 'Fredoka',
  color: '#111116',
  format: 'YYYY.MM.DD',
  customText: '',
  fontSize: 26,
  stampFontSize: 26,
  dateFontSize: 16,
});

export const BoothProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [step, setStep] = useState<BoothStep>('landing');
  const [selectedLayoutIds, setSelectedLayoutIds] = useState<LayoutId[]>([]);
  const [activeStudioLayoutId, setActiveStudioLayoutId] = useState<LayoutId>('classic4');
  const [cameraFacingMode, setCameraFacingMode] = useState<CameraFacingMode>('user');
  const [captureOrientation, setCaptureOrientation] = useState<CaptureOrientation>('portrait');
  const [selectedTemplateId, setSelectedTemplateIdState] = useState<string>('classic-white');
  const [customOverlayUrl, setCustomOverlayUrl] = useState<string | null>(null);
  const [customTheme, setCustomThemeState] = useState<TemplateConfig>(() => {
    try {
      const saved = localStorage.getItem('kb_custom_theme');
      if (saved) return sanitizeTheme(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
    return DEFAULT_CUSTOM_THEME;
  });
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [retakeIndex, setRetakeIndex] = useState<number | null>(null);
  const [finalImage, setFinalImage] = useState<string | null>(null);
  const [finalImages, setFinalImages] = useState<FinalImagesMap>({});

  const [layoutPhotoAssignments, setLayoutPhotoAssignments] = useState<LayoutPhotoAssignments>(DEFAULT_PHOTO_ASSIGNMENTS);

  const selectedLayoutId = selectedLayoutIds[0] || activeStudioLayoutId || 'classic4';

  const setSelectedLayoutId = useCallback((id: LayoutId) => {
    setSelectedLayoutIds([id]);
    setActiveStudioLayoutId(id);
  }, []);

  const toggleLayoutId = useCallback((id: LayoutId) => {
    setSelectedLayoutIds(prev => {
      const exists = prev.includes(id);
      const updated = exists ? prev.filter(item => item !== id) : [...prev, id];
      if (updated.length > 0) {
        setActiveStudioLayoutId(current => (updated.includes(current) ? current : updated[0]));
      }
      return updated;
    });
  }, []);

  const totalRequiredShots = useMemo(() => {
    if (selectedLayoutIds.length === 0) return 0;
    return Math.max(...selectedLayoutIds.map(id => LAYOUTS[id]?.shotsCount || 1));
  }, [selectedLayoutIds]);

  const assignPhotoToSlot = useCallback((layoutId: LayoutId, slotIndex: number, photoIndex: number) => {
    setLayoutPhotoAssignments(prev => {
      const current = prev[layoutId] ? [...prev[layoutId]] : [0];
      current[slotIndex] = photoIndex;
      return {
        ...prev,
        [layoutId]: current,
      };
    });
  }, []);

  const setFinalImageForLayout = useCallback((layoutId: LayoutId, url: string) => {
    setFinalImages(prev => ({ ...prev, [layoutId]: url }));
    setFinalImage(url);
  }, []);

  // Global Preferences with safe localStorage hydration
  const [colorTheme, setColorTheme] = useState<ColorTheme>(() => {
    try {
      const saved = localStorage.getItem('kb_theme');
      if (saved && saved in THEME_PALETTES) return saved as ColorTheme;
    } catch {
      // ignore storage errors
    }
    return 'pink';
  });

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('kb_dark');
      if (saved !== null) return saved === 'true';
    } catch {
      // ignore storage errors
    }
    return false;
  });

  const [isHolidayMode, setIsHolidayModeState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('kb_holiday_mode');
      if (saved !== null) return saved === 'true';
    } catch {
      // ignore storage errors
    }
    return isHolidaySeason();
  });

  const setIsHolidayMode = useCallback((enabled: boolean) => {
    setIsHolidayModeState(enabled);
    try {
      localStorage.setItem('kb_holiday_mode', String(enabled));
    } catch {
      // ignore storage errors
    }
  }, []);

  const [fontSize, setFontSize] = useState<AppFontSize>(() => {
    try {
      const saved = localStorage.getItem('kb_fontsize');
      if (saved === 'compact' || saved === 'normal' || saved === 'large') return saved;
    } catch {
      // ignore storage errors
    }
    return 'normal';
  });

  const [isMuted, setIsMuted] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('kb_muted');
      if (saved !== null) return saved === 'true';
    } catch {
      // ignore storage errors
    }
    return false;
  });

  const [dateStamp, setDateStamp] = useState<DateStampConfig>(createDefaultDateStamp);
  const [stickers, setStickers] = useState<StickerItem[]>([]);
  const [savedSession, setSavedSession] = useState<SavedBoothSession | null>(null);

  // Load saved session from IndexedDB on initial mount
  useEffect(() => {
    let isCancelled = false;
    loadSessionFromDb().then(loaded => {
      if (!isCancelled && loaded && loaded.photos.length > 0) {
        setSavedSession(loaded);
      }
    });
    return () => {
      isCancelled = true;
    };
  }, []);

  // Split Auto-Save Part 1 (P-1): Only persist photos payload when photos actually change
  useEffect(() => {
    if (photos.length === 0 || step === 'landing') return;
    const timeout = setTimeout(() => {
      savePhotosToDb(photos).catch(() => {});
    }, 450);
    return () => clearTimeout(timeout);
  }, [photos, step]);

  // Split Auto-Save Part 2 (P-1): Lightweight metadata write on Studio / navigation edits
  const hasPhotos = photos.length > 0;
  useEffect(() => {
    if (!hasPhotos || step === 'landing') return;
    const timeout = setTimeout(() => {
      const meta: SavedSessionMeta = {
        step,
        selectedLayoutIds,
        activeStudioLayoutId,
        selectedTemplateId,
        dateStamp,
        stickers,
        layoutPhotoAssignments,
        captureOrientation,
        customOverlayUrl,
        timestamp: Date.now(),
      };
      saveSessionMetaToDb(meta).catch(() => {});
    }, 450);

    return () => clearTimeout(timeout);
  }, [
    hasPhotos,
    step,
    selectedLayoutIds,
    activeStudioLayoutId,
    selectedTemplateId,
    dateStamp,
    stickers,
    layoutPhotoAssignments,
    captureOrientation,
    customOverlayUrl,
  ]);

  // Keep audio module in sync & persist
  useEffect(() => {
    setSoundMuted(isMuted);
    try {
      localStorage.setItem('kb_muted', String(isMuted));
    } catch {
      // ignore storage errors
    }
  }, [isMuted]);

  // Sync colorTheme, Holiday Mode, CSS variables, and mobile browser theme-color
  useEffect(() => {
    const root = document.documentElement;
    if (isHolidayMode) {
      const holiday = isDarkMode ? HOLIDAY_PALETTES.dark : HOLIDAY_PALETTES.light;
      root.classList.add('holiday-mode');
      root.style.setProperty('--theme-primary', holiday.primary);
      root.style.setProperty('--theme-primary-hover', holiday.hover);
      root.style.setProperty('--theme-primary-soft', holiday.soft);
      root.style.setProperty('--theme-primary-border', holiday.border);
      root.style.setProperty('--theme-primary-rgb', holiday.rgb);
      root.style.setProperty('--theme-soft-rgb', holiday.softRgb);
      root.style.setProperty('--holiday-pine', holiday.pine);
      root.style.setProperty('--holiday-gold', holiday.gold);
    } else {
      const palette = THEME_PALETTES[colorTheme] || THEME_PALETTES.pink;
      root.classList.remove('holiday-mode');
      root.style.setProperty('--theme-primary', palette.primary);
      root.style.setProperty('--theme-primary-hover', palette.hover);
      root.style.setProperty('--theme-primary-soft', palette.soft);
      root.style.setProperty('--theme-primary-border', palette.border);
      root.style.setProperty('--theme-primary-rgb', palette.rgb);
      root.style.setProperty('--theme-soft-rgb', palette.softRgb);
      root.style.removeProperty('--holiday-pine');
      root.style.removeProperty('--holiday-gold');
    }

    // Keep mobile address bar & PWA status bar color synced with active theme surface
    const surfaceColor = isHolidayMode
      ? isDarkMode
        ? '#0B1210'
        : '#FCFBF7'
      : isDarkMode
      ? '#0F0F12'
      : '#FFFFFF';
    let dynamicMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"][data-dynamic="true"]');
    if (!dynamicMeta) {
      dynamicMeta = document.createElement('meta');
      dynamicMeta.name = 'theme-color';
      dynamicMeta.setAttribute('data-dynamic', 'true');
      document.head.appendChild(dynamicMeta);
    }
    dynamicMeta.content = surfaceColor;

    try {
      localStorage.setItem('kb_theme', colorTheme);
    } catch {
      // ignore storage errors
    }
  }, [colorTheme, isHolidayMode, isDarkMode]);

  // Sync Dark Mode class, colorScheme & persist
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      document.body.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      document.body.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    try {
      localStorage.setItem('kb_dark', String(isDarkMode));
    } catch {
      // ignore storage errors
    }
  }, [isDarkMode]);

  // Sync Font Size & persist
  useEffect(() => {
    const root = document.documentElement;
    if (fontSize === 'compact') {
      root.style.fontSize = '15px';
    } else if (fontSize === 'large') {
      root.style.fontSize = '17px';
    } else {
      root.style.fontSize = '16px';
    }
    try {
      localStorage.setItem('kb_fontsize', fontSize);
    } catch {
      // ignore storage errors
    }
  }, [fontSize]);

  const setCustomTheme = useCallback((theme: TemplateConfig) => {
    const sanitized = sanitizeTheme(theme);
    setCustomThemeState(sanitized);
    try {
      localStorage.setItem('kb_custom_theme', JSON.stringify(sanitized));
    } catch {
      // ignore storage errors
    }
    setDateStamp(prev => ({
      ...prev,
      color: sanitized.textColor,
    }));
  }, []);

  const activeTemplate = useMemo(() => {
    if (selectedTemplateId === 'custom') {
      return customTheme;
    }
    return TEMPLATES.find(t => t.id === selectedTemplateId) || TEMPLATES[0];
  }, [selectedTemplateId, customTheme]);

  const setSelectedTemplateId = useCallback(
    (id: string) => {
      setSelectedTemplateIdState(id);
      const template = id === 'custom' ? customTheme : TEMPLATES.find(t => t.id === id);
      if (template) {
        setDateStamp(prev => ({
          ...prev,
          color: template.theme === 'noir' ? '#F8FAFC' : template.textColor,
        }));
      }
    },
    [customTheme]
  );

  const toggleMute = useCallback(() => {
    setIsMuted(prev => !prev);
  }, []);

  const toggleDarkMode = useCallback(() => {
    setIsDarkMode(prev => !prev);
  }, []);

  const updatePhoto = useCallback((slotIndex: number, updates: Partial<CapturedPhoto>) => {
    setPhotos(prev =>
      prev.map(p => (p.slotIndex === slotIndex ? { ...p, ...updates } : p))
    );
  }, []);

  const setGlobalFilter = useCallback((filter: FilterType) => {
    setPhotos(prev => prev.map(p => ({ ...p, filter })));
  }, []);

  const addSticker = useCallback(
    (emoji: string, x?: number, y?: number, imageUrl?: string): string => {
      const targetLayoutId = activeStudioLayoutId || selectedLayoutId;
      const layout = LAYOUTS[targetLayoutId] || LAYOUTS.classic4;
      const generatedId =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? `sticker-${crypto.randomUUID()}`
          : `sticker-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newSticker: StickerItem = {
        id: generatedId,
        emoji,
        imageUrl,
        x: x !== undefined ? x : layout.width / 2 + (Math.random() * 80 - 40),
        y: y !== undefined ? y : layout.height / 2 + (Math.random() * 80 - 40),
        scale: 1,
        rotation: 0,
        flipX: false,
      };
      setStickers(prev => [...prev, newSticker]);
      return generatedId;
    },
    [activeStudioLayoutId, selectedLayoutId]
  );

  const updateSticker = useCallback((id: string, updates: Partial<StickerItem>) => {
    setStickers(prev => prev.map(s => (s.id === id ? { ...s, ...updates } : s)));
  }, []);

  const removeSticker = useCallback((id: string) => {
    setStickers(prev => prev.filter(s => s.id !== id));
  }, []);

  const moveStickerLayer = useCallback((id: string, direction: 'front' | 'back') => {
    setStickers(prev => {
      const idx = prev.findIndex(s => s.id === id);
      if (idx === -1) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      if (direction === 'front') {
        copy.push(item);
      } else {
        copy.unshift(item);
      }
      return copy;
    });
  }, []);

  const restoreSession = useCallback(() => {
    if (!savedSession) return;
    setPhotos(savedSession.photos);
    setSelectedLayoutIds(savedSession.selectedLayoutIds);
    setActiveStudioLayoutId(savedSession.activeStudioLayoutId);
    setSelectedTemplateIdState(savedSession.selectedTemplateId);
    setDateStamp(savedSession.dateStamp);
    setStickers(savedSession.stickers);
    if (savedSession.layoutPhotoAssignments) {
      setLayoutPhotoAssignments(savedSession.layoutPhotoAssignments);
    }
    if (savedSession.captureOrientation) {
      setCaptureOrientation(savedSession.captureOrientation);
    }
    setCustomOverlayUrl(savedSession.customOverlayUrl ?? null);
    // Avoid restoring to 'download' directly because exported PNGs are not cached in IndexedDB
    const safeStep: BoothStep =
      savedSession.step === 'download' ? 'editor' : savedSession.step || 'review';
    setStep(safeStep);
    setSavedSession(null);
  }, [savedSession]);

  const discardSavedSession = useCallback(() => {
    clearSessionFromDb().catch(() => {});
    setSavedSession(null);
  }, []);

  const updatePhotoAdjustment = useCallback((slotIndex: number, adjustments: Partial<PhotoAdjustments>) => {
    setPhotos(prev =>
      prev.map(p => {
        if (p.slotIndex !== slotIndex) return p;
        const current: PhotoAdjustments = p.adjustments || {
          brightness: 0,
          contrast: 0,
          saturation: 0,
          warmth: 0,
        };
        return {
          ...p,
          adjustments: { ...current, ...adjustments },
        };
      })
    );
  }, []);

  const reorderPhotos = useCallback((fromIndex: number, toIndex: number) => {
    setPhotos(prev => {
      const sourcePhoto = prev.find(p => p.slotIndex === fromIndex);
      const targetPhoto = prev.find(p => p.slotIndex === toIndex);

      if (!sourcePhoto || !targetPhoto) return prev;

      return prev
        .map(p => {
          if (p.slotIndex === fromIndex) {
            return { ...p, slotIndex: toIndex };
          }
          if (p.slotIndex === toIndex) {
            return { ...p, slotIndex: fromIndex };
          }
          return p;
        })
        .sort((a, b) => a.slotIndex - b.slotIndex);
    });
  }, []);

  const resetBooth = useCallback(() => {
    setSelectedLayoutIds([]);
    setActiveStudioLayoutId('classic4');
    setCaptureOrientation('portrait');
    setSelectedTemplateIdState('classic-white');
    setCustomOverlayUrl(null);
    setPhotos([]);
    setStickers([]);
    setRetakeIndex(null);
    setFinalImage(null);
    setFinalImages({});
    setLayoutPhotoAssignments(DEFAULT_PHOTO_ASSIGNMENTS);
    setDateStamp(createDefaultDateStamp());
    clearSessionFromDb().catch(() => {});
    setSavedSession(null);
    setStep('landing');
  }, []);

  const saveHandlerRef = useRef<(() => Promise<void>) | null>(null);
  const registerSaveHandler = useCallback((handler: (() => Promise<void>) | null) => {
    saveHandlerRef.current = handler;
  }, []);

  const triggerSavePhotostrip = useCallback(async () => {
    if (saveHandlerRef.current) {
      await saveHandlerRef.current();
    } else {
      setStep('download');
    }
  }, []);

  const downloadHandlerRef = useRef<(() => void) | null>(null);
  const registerDownloadHandler = useCallback((handler: (() => void) | null) => {
    downloadHandlerRef.current = handler;
  }, []);

  const triggerDownloadPhotostrip = useCallback(() => {
    if (downloadHandlerRef.current) {
      downloadHandlerRef.current();
    } else if (finalImage) {
      const link = document.createElement('a');
      link.download = `kiwalibooth-${Date.now()}.png`;
      link.href = finalImage;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }, [finalImage]);

  const isLaunchReady = selectedLayoutIds.length > 0 && !!selectedTemplateId;
  const isReviewComplete = totalRequiredShots > 0 && photos.length >= totalRequiredShots;

  const contextValue = useMemo(
    () => ({
      step,
      setStep,
      selectedLayoutId,
      setSelectedLayoutId,
      selectedLayoutIds,
      setSelectedLayoutIds,
      toggleLayoutId,
      activeStudioLayoutId,
      setActiveStudioLayoutId,
      totalRequiredShots,
      layoutPhotoAssignments,
      setLayoutPhotoAssignments,
      assignPhotoToSlot,
      cameraFacingMode,
      setCameraFacingMode,
      captureOrientation,
      setCaptureOrientation,
      selectedTemplateId,
      setSelectedTemplateId,
      photos,
      setPhotos,
      updatePhoto,
      setGlobalFilter,
      retakeIndex,
      setRetakeIndex,
      dateStamp,
      setDateStamp,
      stickers,
      setStickers,
      addSticker,
      updateSticker,
      removeSticker,
      moveStickerLayer,
      customOverlayUrl,
      setCustomOverlayUrl,
      finalImage,
      setFinalImage,
      finalImages,
      setFinalImages,
      setFinalImageForLayout,
      isMuted,
      setIsMuted,
      toggleMute,
      colorTheme,
      setColorTheme,
      isDarkMode,
      setIsDarkMode,
      toggleDarkMode,
      isHolidayMode,
      setIsHolidayMode,
      fontSize,
      setFontSize,
      resetBooth,
      customTheme,
      setCustomTheme,
      activeTemplate,
      registerSaveHandler,
      triggerSavePhotostrip,
      registerDownloadHandler,
      triggerDownloadPhotostrip,
      isLaunchReady,
      isReviewComplete,
      savedSession,
      restoreSession,
      discardSavedSession,
      updatePhotoAdjustment,
      reorderPhotos,
    }),
    [
      step,
      selectedLayoutId,
      setSelectedLayoutId,
      selectedLayoutIds,
      toggleLayoutId,
      activeStudioLayoutId,
      totalRequiredShots,
      layoutPhotoAssignments,
      assignPhotoToSlot,
      cameraFacingMode,
      captureOrientation,
      selectedTemplateId,
      setSelectedTemplateId,
      photos,
      updatePhoto,
      setGlobalFilter,
      retakeIndex,
      dateStamp,
      stickers,
      addSticker,
      updateSticker,
      removeSticker,
      moveStickerLayer,
      customOverlayUrl,
      finalImage,
      finalImages,
      setFinalImageForLayout,
      isMuted,
      toggleMute,
      colorTheme,
      isDarkMode,
      toggleDarkMode,
      isHolidayMode,
      setIsHolidayMode,
      fontSize,
      resetBooth,
      customTheme,
      setCustomTheme,
      activeTemplate,
      registerSaveHandler,
      triggerSavePhotostrip,
      registerDownloadHandler,
      triggerDownloadPhotostrip,
      isLaunchReady,
      isReviewComplete,
      savedSession,
      restoreSession,
      discardSavedSession,
      updatePhotoAdjustment,
      reorderPhotos,
    ]
  );

  return <BoothContext.Provider value={contextValue}>{children}</BoothContext.Provider>;
};
