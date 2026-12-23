import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Camera,
  Layers,
  Palette,
  Lock,
  Sliders,
  Snowflake,
  ChevronLeft,
  ChevronRight,
  Upload,
  Trash2,
} from 'lucide-react';
import { useBooth } from '../context/useBooth';
import { LAYOUT_LIST, LAYOUTS } from '../data/layouts';
import { TEMPLATES } from '../data/templates';
import { isHolidaySeason } from '../utils/season';
import { generateTemplateOverlaySvg } from '../utils/templateGenerator';
import { processCustomFrameOverlay } from '../utils/uploadPipeline';
import { CustomThemeModal } from './CustomThemeModal';
import type { LayoutId, TemplateConfig } from '../types/photobooth';

type ThemeFilter = 'all' | 'holiday' | 'classic';

const DARK_TEMPLATE_THEMES = new Set<TemplateConfig['theme']>([
  'noir',
  'filmstrip',
  'holiday-crimson',
  'nye-midnight',
]);

function getTemplateSubtitle(tmpl: TemplateConfig): string {
  if (tmpl.seasonTag) return tmpl.seasonTag;
  return tmpl.theme;
}

export const LayoutSelectScreen: React.FC = () => {
  const {
    selectedLayoutIds,
    toggleLayoutId,
    selectedTemplateId,
    setSelectedTemplateId,
    customTheme,
    totalRequiredShots,
    setStep,
    isLaunchReady,
    isHolidayMode,
    customOverlayUrl,
    setCustomOverlayUrl,
  } = useBooth();

  const [showCustomThemeModal, setShowCustomThemeModal] = useState<boolean>(false);
  const [overlayNotice, setOverlayNotice] = useState<string | null>(null);
  const overlayInputRef = useRef<HTMLInputElement>(null);
  const [themeFilter, setThemeFilter] = useState<ThemeFilter>('all');
  const carouselRef = useRef<HTMLDivElement>(null);
  const themeSectionRef = useRef<HTMLDivElement>(null);
  const prevLayoutCountRef = useRef<number>(selectedLayoutIds.length);
  const [canScrollLeft, setCanScrollLeft] = useState<boolean>(false);
  const [canScrollRight, setCanScrollRight] = useState<boolean>(true);

  // Smoothly nudge the frame carousel into view on mobile the first time a layout unlocks Section 2
  useEffect(() => {
    if (prevLayoutCountRef.current === 0 && selectedLayoutIds.length > 0 && window.innerWidth < 640) {
      navigator.vibrate?.(10);
      themeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    prevLayoutCountRef.current = selectedLayoutIds.length;
  }, [selectedLayoutIds.length]);

  const updateCarouselScrollState = useCallback(() => {
    const el = carouselRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  const handleScrollCarousel = (direction: -1 | 1) => {
    const el = carouselRef.current;
    if (!el) return;
    const step = Math.max(220, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollTo({ left: 0, behavior: 'auto' });
    const raf = requestAnimationFrame(updateCarouselScrollState);
    window.addEventListener('resize', updateCarouselScrollState);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateCarouselScrollState);
    };
  }, [themeFilter, updateCarouselScrollState]);

  const isThemeLocked = selectedLayoutIds.length === 0;
  const prioritizeHoliday = isHolidayMode || isHolidaySeason();

  const builtInTemplates = useMemo(
    () => TEMPLATES.filter(t => t.theme !== 'custom'),
    []
  );

  // Precompute true WYSIWYG vector artwork overlays for each built-in template card
  const templatePreviewOverlays = useMemo(() => {
    const map: Record<string, string> = {};
    for (const tmpl of builtInTemplates) {
      map[tmpl.id] = generateTemplateOverlaySvg(LAYOUTS.double, tmpl);
    }
    return map;
  }, [builtInTemplates]);

  const holidayCount = useMemo(
    () => builtInTemplates.filter(t => t.category === 'holiday').length,
    [builtInTemplates]
  );

  const visibleTemplates = useMemo(() => {
    if (themeFilter === 'holiday') {
      return builtInTemplates.filter(t => t.category === 'holiday');
    }
    if (themeFilter === 'classic') {
      return builtInTemplates.filter(t => t.category !== 'holiday');
    }
    if (prioritizeHoliday) {
      return [
        ...builtInTemplates.filter(t => t.category === 'holiday'),
        ...builtInTemplates.filter(t => t.category !== 'holiday'),
      ];
    }
    return builtInTemplates;
  }, [builtInTemplates, themeFilter, prioritizeHoliday]);

  // Formatted names of selected layouts for user-facing feedback
  const selectedLayoutNames = selectedLayoutIds
    .map(id => LAYOUTS[id]?.name)
    .filter(Boolean)
    .join(' + ');

  const selectedThemeName =
    selectedTemplateId === 'custom'
      ? customTheme.name
      : TEMPLATES.find(t => t.id === selectedTemplateId)?.name || 'Classic White';

  const handleOverlayUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setOverlayNotice(null);
    try {
      const result = await processCustomFrameOverlay(file);
      setCustomOverlayUrl(result.dataUrl);
      if (result.warnings.length > 0) {
        setOverlayNotice(result.warnings[0]);
      }
    } catch (err) {
      setOverlayNotice(err instanceof Error ? err.message : 'Failed to load PNG overlay.');
    }
  };

  const primarySelectedLayout = selectedLayoutIds[0] ? LAYOUTS[selectedLayoutIds[0]] : LAYOUTS.classic4;

  return (
    <div className="py-6 sm:py-8 px-4 max-w-4xl mx-auto w-full space-y-6 sm:space-y-8 pb-28 sm:pb-8">
      {/* Header */}
      <div>
        <button
          type="button"
          onClick={() => setStep('landing')}
          className="hidden sm:inline-flex items-center gap-1 text-xs text-black dark:text-stone-300 hover:text-theme-primary mb-2 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary rounded-md"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </button>
        <h2 className="text-2xl sm:text-3xl font-fredoka font-semibold text-theme-primary">
          Choose layout &amp; theme
        </h2>
        <p className="text-xs text-black dark:text-stone-300 mt-1 font-sans">
          Select one or multiple layouts and pick your styling before opening the camera.
        </p>

        {/* Live Selection Summary Chip (Mobile clarity cue once a layout is chosen) */}
        {selectedLayoutIds.length > 0 && (
          <div className="sm:hidden mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-theme-soft/45 dark:bg-stone-800 border border-theme-primary/35 text-[11px] font-medium text-stone-800 dark:text-stone-100 max-w-full">
            <Check className="w-3.5 h-3.5 text-theme-primary shrink-0" />
            <span className="truncate">
              <strong>{selectedLayoutNames}</strong> · {selectedThemeName}
            </span>
          </div>
        )}
      </div>

      {/* Section 1: Multi-Layout Selection */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
          <div className="flex items-center gap-1.5 text-xs font-fredoka font-semibold text-theme-primary uppercase tracking-wider">
            <Layers className="w-3.5 h-3.5 text-theme-primary" />
            <span>1. Photobooth Layouts</span>
          </div>
          <span className="text-[11px] text-stone-500 dark:text-stone-400 font-sans">
            Tap to select one or multiple frame strips
          </span>
        </div>

        {/* Layout Cards Grid (compact 2x2 on mobile, 4-col on sm+) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
          {LAYOUT_LIST.map((layout) => {
            const isSelected = selectedLayoutIds.includes(layout.id as LayoutId);
            return (
              <button
                key={layout.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleLayoutId(layout.id as LayoutId)}
                className={`p-3.5 rounded-2xl bg-white dark:bg-stone-900 border-2 transition-colors flex flex-col justify-between text-left cursor-pointer relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-stone-950 ${
                  isSelected
                    ? 'border-theme-primary bg-theme-soft/20 dark:bg-stone-800/40 ring-2 ring-theme-primary/30'
                    : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                }`}
              >
                {/* Multi-select check badge */}
                <div className="absolute top-2.5 right-2.5 z-10">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors ${
                      isSelected
                        ? 'bg-theme-primary text-white ring-2 ring-white dark:ring-stone-900'
                        : 'border-2 border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 text-white" />}
                  </div>
                </div>

                {/* Mini Strip Representation with Clear Checkmarks on Selected Frames */}
                <div
                  className={`h-28 w-full mb-3 rounded-xl flex items-center justify-center p-2 border transition-colors ${
                    isSelected
                      ? 'bg-theme-soft/25 border-theme-primary/30'
                      : 'bg-stone-50 dark:bg-stone-800 border-stone-100 dark:border-stone-700'
                  }`}
                >
                  <div
                    className={`bg-white dark:bg-stone-900 rounded p-1 flex flex-col gap-1 items-center justify-center transition-colors ${
                      layout.id === 'single' ? 'w-16 h-20' : 'w-12 h-24'
                    } ${
                      isSelected
                        ? 'border-2 border-theme-primary'
                        : 'border border-stone-200 dark:border-stone-700'
                    }`}
                  >
                    {layout.slots.map((_, i) => (
                      <div
                        key={i}
                        className={`w-full rounded-[2px] flex-1 flex items-center justify-center gap-1 text-[8px] font-fredoka font-semibold tabular-nums transition-colors ${
                          isSelected
                            ? 'bg-theme-soft/60 text-theme-primary border border-theme-primary/30 dark:bg-stone-800 dark:text-theme-primary'
                            : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="w-2.5 h-2.5 text-theme-primary flex-shrink-0" />
                            <span>{i + 1}</span>
                          </>
                        ) : (
                          <span>{i + 1}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="w-full">
                  <span className={`font-fredoka font-semibold text-sm block ${isSelected ? 'text-theme-primary' : 'text-black dark:text-white'}`}>
                    {layout.name}
                  </span>
                  <p className="text-[11px] text-black dark:text-stone-300 mt-0.5 tabular-nums">
                    {layout.shotsCount} {layout.shotsCount === 1 ? 'Cut' : 'Cuts'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 2: Built-in & Custom Themes (Locked until at least one layout is selected) */}
      <div ref={themeSectionRef} className="relative scroll-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-fredoka font-semibold text-theme-primary uppercase tracking-wider">
              <Palette className="w-3.5 h-3.5 text-theme-primary" />
              <span>2. Photostrip Theme</span>
            </div>
            {isThemeLocked && (
              <div className="flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                <Lock className="w-3 h-3" />
                <span>Select a layout first</span>
              </div>
            )}
          </div>

          {/* Category Filter Pills */}
          <div
            role="tablist"
            aria-label="Filter photostrip themes"
            className={`inline-flex items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-stone-800/80 border border-stone-200/70 dark:border-stone-700/70 self-start sm:self-auto ${
              isThemeLocked ? 'opacity-50 pointer-events-none' : ''
            }`}
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'holiday', label: `Holiday (${holidayCount})` },
                { id: 'classic', label: 'Classic' },
              ] as const
            ).map((tab) => {
              const isActive = themeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setThemeFilter(tab.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white dark:bg-stone-900 text-theme-primary border border-theme-primary/50 font-semibold shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-black dark:hover:text-white border border-transparent'
                  }`}
                >
                  {tab.id === 'holiday' && <Snowflake className="w-3 h-3" />}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Enhanced Visual Photostrips: Horizontal snap-scroll carousel with Left/Right arrows on mobile, 4-col grid on lg+ */}
        <div className="relative">
          {/* Left Carousel Arrow (Mobile only) */}
          <button
            type="button"
            onClick={() => handleScrollCarousel(-1)}
            disabled={isThemeLocked || !canScrollLeft}
            aria-label="Scroll frames left"
            className={`sm:hidden absolute left-0 top-[42%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 dark:bg-stone-900/95 border border-stone-200 dark:border-stone-700 shadow-lg flex items-center justify-center text-stone-800 dark:text-white transition-all backdrop-blur-md ${
              isThemeLocked || !canScrollLeft
                ? 'opacity-30 pointer-events-none'
                : 'opacity-100 active:scale-95 cursor-pointer'
            }`}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Right Carousel Arrow (Mobile only) */}
          <button
            type="button"
            onClick={() => handleScrollCarousel(1)}
            disabled={isThemeLocked || !canScrollRight}
            aria-label="Scroll frames right"
            className={`sm:hidden absolute right-0 top-[42%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 dark:bg-stone-900/95 border border-stone-200 dark:border-stone-700 shadow-lg flex items-center justify-center text-stone-800 dark:text-white transition-all backdrop-blur-md ${
              isThemeLocked || !canScrollRight
                ? 'opacity-30 pointer-events-none'
                : 'opacity-100 active:scale-95 cursor-pointer'
            }`}
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div
            ref={carouselRef}
            onScroll={updateCarouselScrollState}
            className={`flex overflow-x-auto snap-x snap-mandatory gap-3.5 pb-2.5 -mx-4 px-8 sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-4 sm:overflow-visible transition-opacity duration-200 ${
              isThemeLocked ? 'opacity-40 pointer-events-none select-none' : 'opacity-100'
            }`}
          >
          {/* Built-in Themes */}
          {visibleTemplates.map((tmpl) => {
            const isSelected = selectedTemplateId === tmpl.id;
            const isDarkStock = DARK_TEMPLATE_THEMES.has(tmpl.theme);
            const previewOverlayUrl = templatePreviewOverlays[tmpl.id];
            const slotFill =
              tmpl.theme === 'holiday-crimson'
                ? '#4A1014'
                : tmpl.theme === 'nye-midnight'
                ? '#151C32'
                : isDarkStock
                ? '#1F1F24'
                : tmpl.backgroundColor === '#FFFFFF'
                ? '#F1F5F9'
                : '#FFFFFF';

            return (
              <button
                key={tmpl.id}
                type="button"
                disabled={isThemeLocked}
                aria-pressed={isSelected}
                onClick={() => !isThemeLocked && setSelectedTemplateId(tmpl.id)}
                className={`w-[66vw] min-w-[216px] max-w-[250px] shrink-0 snap-center sm:w-auto sm:min-w-0 sm:max-w-none p-3.5 rounded-2xl bg-white dark:bg-stone-900 border-2 transition-colors flex flex-col justify-between text-left cursor-pointer relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-stone-950 ${
                  isSelected
                    ? 'border-theme-primary bg-theme-soft/20 dark:bg-stone-800/40 ring-2 ring-theme-primary/30'
                    : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                }`}
              >
                {/* Larger True WYSIWYG Vertical Photostrip Preview (exact 3:5 aspect ratio matching LAYOUTS.double) */}
                <div className="h-64 w-full sm:h-56 lg:h-60 rounded-xl p-2.5 mb-2.5 flex items-center justify-center bg-stone-50/80 dark:bg-stone-800/50 border border-stone-100 dark:border-stone-800 overflow-hidden relative">
                  <div
                    className={`h-full aspect-[3/5] rounded-md shadow-xs overflow-hidden relative ${
                      isDarkStock ? 'ring-1 ring-stone-700/70' : 'ring-1 ring-stone-200/80 dark:ring-stone-700/60'
                    }`}
                    style={{
                      backgroundColor: tmpl.backgroundColor,
                    }}
                  >
                    {/* Simulated photo slots aligned to exact LAYOUTS.double geometry (600x1000) */}
                    {LAYOUTS.double.slots.map((slot) => (
                      <div
                        key={slot.id}
                        className="absolute flex items-center justify-center text-[7px] font-fredoka font-semibold"
                        style={{
                          left: `${(slot.x / LAYOUTS.double.width) * 100}%`,
                          top: `${(slot.y / LAYOUTS.double.height) * 100}%`,
                          width: `${(slot.width / LAYOUTS.double.width) * 100}%`,
                          height: `${(slot.height / LAYOUTS.double.height) * 100}%`,
                          borderRadius: `${(slot.borderRadius / LAYOUTS.double.width) * 100}%`,
                          backgroundColor: slotFill,
                          border: `1px solid ${tmpl.borderColor}`,
                          color: tmpl.textColor,
                        }}
                      >
                        <span className="opacity-45">{slot.id + 1}</span>
                      </div>
                    ))}

                    {/* Authentic date preview inside the bottom chin */}
                    <div
                      className="absolute inset-x-0 text-center pointer-events-none"
                      style={{ bottom: '6.2%' }}
                    >
                      <div
                        className="text-[4.5px] font-mono font-semibold tracking-wider leading-none opacity-85"
                        style={{ color: tmpl.textColor }}
                      >
                        {tmpl.seasonTag === 'New Year'
                          ? '2027.01.01'
                          : tmpl.category === 'holiday'
                          ? '2026.12.25'
                          : '2026.09.25'}
                      </div>
                    </div>

                    {/* Real SVG Frame Artwork Overlay */}
                    {previewOverlayUrl && (
                      <img
                        src={previewOverlayUrl}
                        alt=""
                        aria-hidden="true"
                        width={600}
                        height={1000}
                        className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                      />
                    )}
                  </div>
                </div>

                {/* Details Footer */}
                <div className="w-full flex items-center justify-between gap-1.5 pt-0.5">
                  <div className="min-w-0">
                    <div className={`font-semibold text-[13px] leading-snug truncate ${isSelected ? 'text-theme-primary' : 'text-black dark:text-white'}`}>
                      {tmpl.name}
                    </div>
                    <div className="text-[11px] font-medium text-stone-500 dark:text-stone-400 capitalize mt-0.5 truncate">
                      {getTemplateSubtitle(tmpl)}
                    </div>
                  </div>

                  <div className="w-5 h-5 flex-shrink-0 flex items-center justify-center ml-1">
                    {isSelected && (
                      <div className="w-5 h-5 rounded-full bg-theme-primary text-white flex items-center justify-center">
                        <Check className="w-3 h-3" />
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}

          {/* Custom Theme Card (available in All and Classic views) */}
          {themeFilter !== 'holiday' && (() => {
            const isSelected = selectedTemplateId === 'custom';
            return (
              <div
                role="button"
                tabIndex={isThemeLocked ? -1 : 0}
                aria-pressed={isSelected}
                onClick={() => {
                  if (isThemeLocked) return;
                  setSelectedTemplateId('custom');
                }}
                onKeyDown={(e) => {
                  if (isThemeLocked) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedTemplateId('custom');
                  }
                }}
                className={`w-[66vw] min-w-[216px] max-w-[250px] shrink-0 snap-center sm:w-auto sm:min-w-0 sm:max-w-none p-3.5 rounded-2xl bg-white dark:bg-stone-900 border-2 transition-colors flex flex-col justify-between text-left cursor-pointer relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-stone-950 ${
                  isSelected
                    ? 'border-theme-primary bg-theme-soft/20 dark:bg-stone-800/40 ring-2 ring-theme-primary/30'
                    : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                }`}
              >
                {/* Visual Custom Photostrip Preview */}
                <div className="h-64 sm:h-56 lg:h-60 rounded-xl p-2.5 mb-2.5 flex items-center justify-center bg-stone-50/80 dark:bg-stone-800/50 border border-stone-100 dark:border-stone-800 overflow-hidden relative">
                  <div
                    className="h-full aspect-[3/5] rounded-md border shadow-xs overflow-hidden relative transition-transform duration-200"
                    style={{
                      backgroundColor: customTheme.backgroundColor,
                      borderColor: customTheme.borderColor,
                    }}
                  >
                    {/* Simulated vertical cuts aligned proportionally to LAYOUTS.double */}
                    {LAYOUTS.double.slots.map((slot) => (
                      <div
                        key={slot.id}
                        className="absolute flex items-center justify-center text-[8px] font-fredoka font-semibold"
                        style={{
                          left: `${(slot.x / LAYOUTS.double.width) * 100}%`,
                          top: `${(slot.y / LAYOUTS.double.height) * 100}%`,
                          width: `${(slot.width / LAYOUTS.double.width) * 100}%`,
                          height: `${(slot.height / LAYOUTS.double.height) * 100}%`,
                          borderRadius: `${(slot.borderRadius / LAYOUTS.double.width) * 100}%`,
                          border: `1px solid ${customTheme.borderColor}`,
                          backgroundColor: customTheme.backgroundColor === '#18181B' ? '#27272A' : '#FFFFFF',
                          color: customTheme.textColor,
                        }}
                      >
                        <span className="opacity-45">{slot.id + 1}</span>
                      </div>
                    ))}

                    {/* Stamp */}
                    <div
                      className="absolute inset-x-0 text-center pointer-events-none"
                      style={{ bottom: '2.5%' }}
                    >
                      <div className="text-[6px] font-mono font-semibold leading-none opacity-85" style={{ color: customTheme.textColor }}>
                        2026.09.25
                      </div>
                      <div
                        className="text-[7px] font-fredoka font-semibold tracking-wider leading-tight mt-0.5"
                        style={{ color: customTheme.accentColor }}
                      >
                        kiwalibooth
                      </div>
                    </div>
                  </div>
                </div>

                {/* Details Footer with Customize Action Button */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-1.5 pt-0.5">
                    <div className="min-w-0">
                      <div className={`font-semibold text-[13px] leading-snug truncate ${isSelected ? 'text-theme-primary' : 'text-black dark:text-white'}`}>
                        Custom Theme
                      </div>
                      <div className="text-[11px] font-medium text-stone-500 dark:text-stone-400 capitalize mt-0.5 truncate">
                        Personal colors
                      </div>
                    </div>

                    <div className="w-5 h-5 flex-shrink-0 flex items-center justify-center ml-1">
                      {isSelected && (
                        <div className="w-5 h-5 rounded-full bg-theme-primary text-white flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Customize colors pill button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isThemeLocked) return;
                      setSelectedTemplateId('custom');
                      setShowCustomThemeModal(true);
                    }}
                    className="w-full py-1 px-2 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 text-[10px] font-fredoka font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer border border-stone-200/80 dark:border-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary"
                  >
                    <Sliders className="w-2.5 h-2.5 text-theme-primary" />
                    <span>Edit Colors</span>
                  </button>
                </div>
              </div>
            );
          })()}
          </div>
        </div>
        <p className="sm:hidden text-center text-[11px] text-stone-500 dark:text-stone-400 mt-1.5">
          Swipe or tap arrows to browse all frames
        </p>
      </div>

      {/* Section 3: Custom Transparent PNG / Canva Frame Overlay */}
      <div
        className={`bg-stone-50/70 dark:bg-stone-900/50 rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 p-3.5 sm:p-4 transition-opacity ${
          isThemeLocked ? 'opacity-50 pointer-events-none select-none' : ''
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {customOverlayUrl ? (
              <div className="w-10 h-14 rounded-lg bg-white dark:bg-stone-800 border border-theme-primary/50 overflow-hidden flex items-center justify-center shrink-0">
                <img
                  src={customOverlayUrl}
                  alt="Custom frame overlay preview"
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div className="w-9 h-9 rounded-xl bg-theme-soft/50 dark:bg-stone-800 flex items-center justify-center text-theme-primary flex-shrink-0">
                <Upload className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-fredoka font-semibold text-sm text-stone-800 dark:text-stone-100 whitespace-nowrap">
                  Custom PNG / Canva Frame Overlay
                </span>
                <span className="text-[10px] font-sans font-semibold px-2 py-0.5 rounded-full bg-theme-soft/60 dark:bg-stone-800 text-theme-primary border border-theme-primary/30 whitespace-nowrap flex-shrink-0">
                  {customOverlayUrl ? 'Active' : 'Optional'}
                </span>
              </div>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 font-sans">
                Upload a transparent PNG designed for {primarySelectedLayout.width}×{primarySelectedLayout.height}px ({primarySelectedLayout.name}). Layers cleanly over your strip in Studio.
              </p>
              {overlayNotice && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 font-medium">
                  {overlayNotice}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {customOverlayUrl && (
              <button
                type="button"
                onClick={() => setCustomOverlayUrl(null)}
                className="min-h-[38px] px-3 rounded-xl border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => overlayInputRef.current?.click()}
              className="min-h-[38px] soft-btn-secondary text-xs py-2 px-3.5 flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-theme-primary" />
              <span>{customOverlayUrl ? 'Change PNG' : 'Upload PNG'}</span>
            </button>
            <input
              ref={overlayInputRef}
              type="file"
              accept="image/png,image/webp"
              onChange={handleOverlayUpload}
              className="hidden"
            />
          </div>
        </div>
      </div>

      {/* Prominent Bottom Status & Desktop CTA Bar */}
      <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-xs text-stone-600 dark:text-stone-400 text-center sm:text-left">
          {selectedLayoutIds.length === 0 ? (
            <span className="text-amber-600 dark:text-amber-400 font-medium">
              Please select at least one photobooth layout to continue.
            </span>
          ) : (
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1">
              <span className="text-stone-500 dark:text-stone-400 font-normal">Selected:</span>
              <strong className="font-fredoka font-bold text-sm text-theme-primary">{selectedLayoutNames}</strong>
              <span className="text-stone-500 dark:text-stone-400 font-normal">({totalRequiredShots} camera {totalRequiredShots === 1 ? 'shot' : 'shots'} total)</span>
            </div>
          )}
        </div>

        {/* Desktop CTA Button (Strictly hidden on mobile, displayed only on desktop sm:flex) */}
        <div className="hidden sm:flex items-center">
          <button
            type="button"
            onClick={() => setStep('capture')}
            disabled={!isLaunchReady}
            className={`soft-btn-coral text-sm px-8 py-3.5 flex items-center justify-center gap-2 ${
              isLaunchReady ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed'
            }`}
          >
            {isLaunchReady ? (
              <>
                <Camera className="w-4 h-4" />
                <span>Launch Camera</span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Select Layout &amp; Theme to Launch</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Custom Theme Customizer Modal Dialog */}
      <CustomThemeModal
        isOpen={showCustomThemeModal}
        onClose={() => setShowCustomThemeModal(false)}
      />
    </div>
  );
};
