import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import type Konva from 'konva';
import {
  ArrowRight,
  ArrowLeft,
  Download,
  Sliders,
  Calendar,
  Smile,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Trash2,
  Check,
  Upload,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  RotateCw,
  Type,
  Sun,
  Undo2,
  Redo2,
  Contrast,
  Droplets,
  Flame,
  Copy,
  GripHorizontal,
  Palette,
  Snowflake,
  FlipHorizontal2,
  ArrowUpToLine,
  ArrowDownToLine,
  Layers,
  X,
  AlertTriangle,
} from 'lucide-react';
import { useBooth } from '../context/useBooth';
import { LAYOUTS } from '../data/layouts';
import { TEMPLATES, MEMORY_STAMP_PRESETS } from '../data/templates';
import { FILTER_LIST } from '../utils/filters';
import { generateTemplateOverlaySvg } from '../utils/templateGenerator';
import { isHolidaySeason } from '../utils/season';
import { VECTOR_STICKERS, STICKER_CATEGORIES, type StickerCategory } from '../data/stickers';
import { getFormattedDate } from '../utils/date';
import { processUploadedSticker, processCustomFrameOverlay } from '../utils/uploadPipeline';
import { useEditorHistory, type EditorHistorySnapshot } from '../hooks/useEditorHistory';
import { PhotostripStage } from './editor/PhotostripStage';
import { CustomThemeModal } from './CustomThemeModal';
import type {
  FilterType,
  StampFont,
  StickerItem,
  FinalImagesMap,
  PhotoAdjustments,
} from '../types/photobooth';

export const EditorScreen: React.FC = () => {
  const {
    selectedLayoutId,
    selectedLayoutIds,
    activeStudioLayoutId,
    setActiveStudioLayoutId,
    layoutPhotoAssignments,
    setLayoutPhotoAssignments,
    assignPhotoToSlot,
    photos,
    setPhotos,
    updatePhoto,
    updatePhotoAdjustment,
    setGlobalFilter,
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
    setFinalImage,
    setFinalImages,
    setFinalImageForLayout,
    setStep,
    activeTemplate,
    selectedTemplateId,
    setSelectedTemplateId,
    customTheme,
    colorTheme,
    isDarkMode,
    isHolidayMode,
    registerSaveHandler,
  } = useBooth();

  const currentLayoutId = activeStudioLayoutId || selectedLayoutId;
  const layout = LAYOUTS[currentLayoutId] || LAYOUTS.classic4;
  const template = activeTemplate;

  const stageRef = useRef<Konva.Stage>(null);
  const offscreenStageRefs = useRef<Record<string, Konva.Stage>>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const previewViewportRef = useRef<HTMLDivElement>(null);
  const stickerFileInputRef = useRef<HTMLInputElement>(null);
  const overlayFileInputRef = useRef<HTMLInputElement>(null);

  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(0);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'frame' | 'filter' | 'adjust' | 'zoom' | 'date' | 'stickers'>('frame');
  const [frameFilter, setFrameFilter] = useState<'all' | 'holiday' | 'classic'>('all');
  const [showMobilePhotoTray, setShowMobilePhotoTray] = useState<boolean>(false);
  const [showCustomThemeModal, setShowCustomThemeModal] = useState<boolean>(false);
  const [applyAllFilters, setApplyAllFilters] = useState<boolean>(true);
  const [applyAllAdjustments, setApplyAllAdjustments] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [editorNotice, setEditorNotice] = useState<string | null>(null);

  // Photo drag-and-drop reorder & swap state
  const [dragState, setDragState] = useState<{
    photoIndex: number;
    sourceSlotIndex: number;
    clientX: number;
    clientY: number;
    thumbnailUrl: string;
  } | null>(null);
  const [hoveredSlotId, setHoveredSlotId] = useState<number | null>(null);
  const [stickerCategory, setStickerCategory] = useState<StickerCategory | 'All'>(() =>
    isHolidayMode || isHolidaySeason() ? 'Holiday' : 'All'
  );
  const pointerStartRef = useRef<{
    x: number;
    y: number;
    photoIndex: number;
    sourceSlotIndex: number;
    thumbnailUrl: string;
  } | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const pinchStartRef = useRef<{ dist: number; initialScale: number; photoIndex: number } | null>(null);

  // Derive active Konva accent color directly from current theme state (no effect needed)
  const konvaAccentColor = useMemo(() => {
    if (isHolidayMode) return isDarkMode ? '#E11D48' : '#B91C1C';
    const map: Record<string, string> = {
      pink: '#FF6B81',
      blue: '#3B82F6',
      'pastel-red': '#F87171',
      green: '#10B981',
      purple: '#A855F7',
      amber: '#F59E0B',
    };
    return map[colorTheme] || '#FF6B81';
  }, [colorTheme, isDarkMode, isHolidayMode]);

  // Auto-dismiss inline editor notices
  useEffect(() => {
    if (!editorNotice) return;
    const id = window.setTimeout(() => setEditorNotice(null), 4500);
    return () => window.clearTimeout(id);
  }, [editorNotice]);

  // Working debounced Undo / Redo history
  const applyHistorySnapshot = useCallback(
    (snap: EditorHistorySnapshot) => {
      setPhotos(snap.photos);
      setStickers(snap.stickers);
      setDateStamp(snap.dateStamp);
      setSelectedTemplateId(snap.selectedTemplateId);
      setLayoutPhotoAssignments(snap.layoutPhotoAssignments);
      setSelectedStickerId(null);
    },
    [setPhotos, setStickers, setDateStamp, setSelectedTemplateId, setLayoutPhotoAssignments]
  );

  const {
    canUndo,
    canRedo,
    undo: handleUndo,
    redo: handleRedo,
  } = useEditorHistory({
    current: {
      photos,
      stickers,
      dateStamp,
      selectedTemplateId,
      layoutPhotoAssignments,
    },
    onApply: applyHistorySnapshot,
  });

  // Global keyboard shortcuts: Undo, Redo, Delete/Backspace selected sticker, Escape to deselect
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as Element)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.code === 'KeyZ') {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && ((e.shiftKey && e.code === 'KeyZ') || e.code === 'KeyY')) {
        e.preventDefault();
        handleRedo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedStickerId) {
        e.preventDefault();
        removeSticker(selectedStickerId);
        setSelectedStickerId(null);
      } else if (e.key === 'Escape' && selectedStickerId) {
        setSelectedStickerId(null);
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleRedo, selectedStickerId, removeSticker]);

  const [previewScale, setPreviewScale] = useState<number>(0.35);

  useEffect(() => {
    const el = previewViewportRef.current;
    if (!el) return;

    const updateScaleFromRect = (width: number, height: number) => {
      if (width > 20 && height > 20) {
        const availH = height - 12;
        const availW = width - 12;
        const scaleH = availH / layout.height;
        const scaleW = availW / layout.width;
        setPreviewScale(Math.min(scaleH, scaleW, 0.44));
      }
    };

    updateScaleFromRect(el.clientWidth, el.clientHeight);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        updateScaleFromRect(width, height);
      }
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, [layout.width, layout.height]);

  const selectedSticker = stickers.find(s => s.id === selectedStickerId) || null;

  // Export ALL selected layouts cleanly without any transformer or slot selection ring
  const handleProceedToSave = useCallback(async () => {
    setSelectedStickerId(null);
    setIsExporting(true);

    await new Promise((resolve) => setTimeout(resolve, 80));

    const newFinalImages: FinalImagesMap = {};

    for (const lId of selectedLayoutIds) {
      const stage = lId === currentLayoutId ? stageRef.current : offscreenStageRefs.current[lId];
      if (stage) {
        try {
          const dataUrl = stage.toDataURL({ pixelRatio: 2 });
          newFinalImages[lId] = dataUrl;
        } catch (err) {
          console.warn(`High-res export failed for ${lId}, falling back to pixelRatio 1:`, err);
          try {
            const dataUrl = stage.toDataURL({ pixelRatio: 1 });
            newFinalImages[lId] = dataUrl;
          } catch (e) {
            console.error(`Canvas export error for ${lId}:`, e);
          }
        }
      }
    }

    if (stageRef.current && !newFinalImages[currentLayoutId]) {
      try {
        const dataUrl = stageRef.current.toDataURL({ pixelRatio: 2 });
        newFinalImages[currentLayoutId] = dataUrl;
      } catch (e) {
        console.error('Error exporting current layout:', e);
      }
    }

    setFinalImages(newFinalImages);
    const activeUrl = newFinalImages[currentLayoutId] || Object.values(newFinalImages)[0] || null;
    setFinalImage(activeUrl);
    setFinalImageForLayout(currentLayoutId, activeUrl || '');
    setIsExporting(false);
    setStep('download');
  }, [currentLayoutId, selectedLayoutIds, setFinalImage, setFinalImageForLayout, setFinalImages, setStep]);

  useEffect(() => {
    registerSaveHandler(handleProceedToSave);
    return () => {
      registerSaveHandler(null);
    };
  }, [handleProceedToSave, registerSaveHandler]);

  const assignedPhotoIndex = layoutPhotoAssignments[currentLayoutId]?.[selectedSlotIndex] ?? selectedSlotIndex;
  const selectedPhoto =
    photos.find(p => p.slotIndex === assignedPhotoIndex) ||
    photos[selectedSlotIndex % (photos.length || 1)];

  const handleFilterSelect = (filterId: FilterType) => {
    if (applyAllFilters) {
      setGlobalFilter(filterId);
    } else {
      updatePhoto(assignedPhotoIndex, { filter: filterId });
    }
  };

  const handleFilterIntensityChange = (intensity: number) => {
    if (applyAllFilters) {
      setPhotos(prev => prev.map(p => ({ ...p, filterIntensity: intensity })));
    } else {
      updatePhoto(assignedPhotoIndex, { filterIntensity: intensity });
    }
  };

  const currentAdjustments: PhotoAdjustments = selectedPhoto?.adjustments || {
    brightness: 0,
    contrast: 0,
    saturation: 0,
    warmth: 0,
  };

  const handleAdjustmentChange = (key: keyof PhotoAdjustments, value: number) => {
    if (applyAllAdjustments) {
      photos.forEach(p => {
        updatePhotoAdjustment(p.slotIndex, { [key]: value });
      });
    } else {
      updatePhotoAdjustment(assignedPhotoIndex, { [key]: value });
    }
  };

  const handleResetAdjustments = () => {
    const reset = { brightness: 0, contrast: 0, saturation: 0, warmth: 0 };
    if (applyAllAdjustments) {
      photos.forEach(p => {
        updatePhotoAdjustment(p.slotIndex, reset);
      });
    } else {
      updatePhotoAdjustment(assignedPhotoIndex, reset);
    }
  };

  const handleCustomStickerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setEditorNotice(null);
    try {
      const result = await processUploadedSticker(file);
      const newId = addSticker('', layout.width / 2, layout.height / 2, result.dataUrl);
      setSelectedStickerId(newId);
    } catch (err) {
      setEditorNotice(err instanceof Error ? err.message : 'Could not load PNG sticker.');
    }
  };

  const handleCustomOverlayUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setEditorNotice(null);
    try {
      const result = await processCustomFrameOverlay(file);
      setCustomOverlayUrl(result.dataUrl);
      if (result.warnings.length > 0) {
        setEditorNotice(result.warnings[0]);
      }
    } catch (err) {
      setEditorNotice(err instanceof Error ? err.message : 'Could not load custom frame overlay.');
    }
  };

  const handleSelectNextFrame = () => {
    setSelectedSlotIndex(prev => (prev + 1) % layout.slots.length);
  };

  const handleSelectPrevFrame = () => {
    setSelectedSlotIndex(prev => (prev - 1 + layout.slots.length) % layout.slots.length);
  };

  // Sticker Contextual Actions: Rotate 90°, Flip Horizontal, Duplicate
  const handleRotateSticker90 = useCallback(() => {
    if (!selectedStickerId) return;
    const stk = stickers.find(s => s.id === selectedStickerId);
    if (!stk) return;
    const newRotation = ((stk.rotation || 0) + 90) % 360;
    updateSticker(stk.id, { rotation: newRotation });
  }, [selectedStickerId, stickers, updateSticker]);

  const handleFlipStickerX = useCallback(() => {
    if (!selectedStickerId) return;
    const stk = stickers.find(s => s.id === selectedStickerId);
    if (!stk) return;
    updateSticker(stk.id, { flipX: !stk.flipX });
  }, [selectedStickerId, stickers, updateSticker]);

  const handleDuplicateSticker = useCallback(() => {
    if (!selectedStickerId) return;
    const stk = stickers.find(s => s.id === selectedStickerId);
    if (!stk) return;
    const newId =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? `sticker-${crypto.randomUUID()}`
        : `stk-dup-${Date.now()}`;
    const duplicated: StickerItem = {
      ...stk,
      id: newId,
      x: Math.min(layout.width - 30, stk.x + 28),
      y: Math.min(layout.height - 30, stk.y + 28),
    };
    setStickers(prev => [...prev, duplicated]);
    setSelectedStickerId(newId);
  }, [selectedStickerId, stickers, setStickers, layout.width, layout.height]);

  // Photo Drag-and-Drop Slot Swapping
  const handleSwapPhotoIntoSlot = useCallback(
    (draggedPhotoIdx: number, sourceSlotIdx: number, targetSlotIdx: number) => {
      const currentAssignments = layoutPhotoAssignments[currentLayoutId]
        ? [...layoutPhotoAssignments[currentLayoutId]]
        : layout.slots.map(s => s.id);

      let fromSlot = sourceSlotIdx;
      if (fromSlot === -1) {
        fromSlot = currentAssignments.findIndex(pIdx => pIdx === draggedPhotoIdx);
      }

      if (fromSlot !== -1 && fromSlot !== targetSlotIdx) {
        const targetPhotoIdx = currentAssignments[targetSlotIdx] ?? targetSlotIdx;
        assignPhotoToSlot(currentLayoutId, targetSlotIdx, draggedPhotoIdx);
        assignPhotoToSlot(currentLayoutId, fromSlot, targetPhotoIdx);
      } else {
        assignPhotoToSlot(currentLayoutId, targetSlotIdx, draggedPhotoIdx);
      }
      setSelectedSlotIndex(targetSlotIdx);
    },
    [currentLayoutId, layout.slots, layoutPhotoAssignments, assignPhotoToSlot]
  );

  const handlePhotoPointerDown = useCallback(
    (photoIndex: number, sourceSlotIndex: number, thumbnailUrl: string, e: React.PointerEvent) => {
      if (e.button !== 0) return;
      pointerStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        photoIndex,
        sourceSlotIndex,
        thumbnailUrl,
      };
      isDraggingRef.current = false;

      const handlePointerMove = (moveEv: PointerEvent) => {
        if (!pointerStartRef.current) return;
        const dx = moveEv.clientX - pointerStartRef.current.x;
        const dy = moveEv.clientY - pointerStartRef.current.y;
        if (!isDraggingRef.current) {
          if (Math.hypot(dx, dy) > 6) {
            isDraggingRef.current = true;
          } else {
            return;
          }
        }

        setDragState({
          photoIndex: pointerStartRef.current.photoIndex,
          sourceSlotIndex: pointerStartRef.current.sourceSlotIndex,
          clientX: moveEv.clientX,
          clientY: moveEv.clientY,
          thumbnailUrl: pointerStartRef.current.thumbnailUrl,
        });

        if (stageRef.current) {
          const container = stageRef.current.container();
          if (container) {
            const rect = container.getBoundingClientRect();
            if (
              moveEv.clientX >= rect.left &&
              moveEv.clientX <= rect.right &&
              moveEv.clientY >= rect.top &&
              moveEv.clientY <= rect.bottom
            ) {
              const stageX = (moveEv.clientX - rect.left) / previewScale;
              const stageY = (moveEv.clientY - rect.top) / previewScale;
              const hit = layout.slots.find(
                (s) =>
                  stageX >= s.x &&
                  stageX <= s.x + s.width &&
                  stageY >= s.y &&
                  stageY <= s.y + s.height
              );
              setHoveredSlotId(hit !== undefined ? hit.id : null);
            } else {
              setHoveredSlotId(null);
            }
          }
        }
      };

      const handlePointerUp = (upEv: PointerEvent) => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);

        if (isDraggingRef.current && pointerStartRef.current) {
          if (stageRef.current) {
            const container = stageRef.current.container();
            if (container) {
              const rect = container.getBoundingClientRect();
              if (
                upEv.clientX >= rect.left &&
                upEv.clientX <= rect.right &&
                upEv.clientY >= rect.top &&
                upEv.clientY <= rect.bottom
              ) {
                const stageX = (upEv.clientX - rect.left) / previewScale;
                const stageY = (upEv.clientY - rect.top) / previewScale;
                const hit = layout.slots.find(
                  (s) =>
                    stageX >= s.x &&
                    stageX <= s.x + s.width &&
                    stageY >= s.y &&
                    stageY <= s.y + s.height
                );
                if (hit !== undefined) {
                  handleSwapPhotoIntoSlot(
                    pointerStartRef.current.photoIndex,
                    pointerStartRef.current.sourceSlotIndex,
                    hit.id
                  );
                }
              }
            }
          }
        }

        setDragState(null);
        setHoveredSlotId(null);
        pointerStartRef.current = null;
        isDraggingRef.current = false;
      };

      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
    },
    [previewScale, layout.slots, handleSwapPhotoIntoSlot]
  );

  // Two-finger pinch-to-zoom on active photo slot (clamped cleanly to [1.0, 2.5])
  const handleStageTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && !selectedStickerId && selectedPhoto) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartRef.current = {
        dist: Math.hypot(dx, dy) || 1,
        initialScale: Math.max(1, selectedPhoto.scale || 1),
        photoIndex: selectedPhoto.slotIndex,
      };
    }
  };

  const handleStageTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / pinchStartRef.current.dist;
      const nextScale = Math.min(2.5, Math.max(1.0, Number((pinchStartRef.current.initialScale * ratio).toFixed(2))));
      updatePhoto(pinchStartRef.current.photoIndex, { scale: nextScale });
    }
  };

  const handleStageTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      pinchStartRef.current = null;
    }
  };

  const filteredVectorStickers = useMemo(() => {
    if (stickerCategory === 'All') return VECTOR_STICKERS;
    return VECTOR_STICKERS.filter(s => s.category === stickerCategory);
  }, [stickerCategory]);

  const studioBuiltInTemplates = useMemo(
    () => TEMPLATES.filter(t => t.theme !== 'custom'),
    []
  );

  const studioTemplateOverlays = useMemo(() => {
    const map: Record<string, string> = {};
    for (const tmpl of studioBuiltInTemplates) {
      map[tmpl.id] = generateTemplateOverlaySvg(LAYOUTS.double, tmpl);
    }
    return map;
  }, [studioBuiltInTemplates]);

  const studioVisibleTemplates = useMemo(() => {
    const prioritizeHoliday = isHolidayMode || isHolidaySeason();
    if (frameFilter === 'holiday') {
      return studioBuiltInTemplates.filter(t => t.category === 'holiday');
    }
    if (frameFilter === 'classic') {
      return studioBuiltInTemplates.filter(t => t.category !== 'holiday');
    }
    if (prioritizeHoliday) {
      return [
        ...studioBuiltInTemplates.filter(t => t.category === 'holiday'),
        ...studioBuiltInTemplates.filter(t => t.category !== 'holiday'),
      ];
    }
    return studioBuiltInTemplates;
  }, [studioBuiltInTemplates, frameFilter, isHolidayMode]);

  const stampQuickPresets = useMemo(
    () =>
      isHolidayMode || isHolidaySeason()
        ? [...MEMORY_STAMP_PRESETS.holiday, ...MEMORY_STAMP_PRESETS.classic]
        : [...MEMORY_STAMP_PRESETS.classic, ...MEMORY_STAMP_PRESETS.holiday],
    [isHolidayMode]
  );

  const stageDisplayW = layout.width * previewScale;
  const stageDisplayH = layout.height * previewScale;

  return (
    <div
      className="h-[calc(100dvh-70px-var(--safe-top,0px))] min-h-[540px] w-full flex flex-col px-2.5 pt-2 pb-[calc(82px+var(--safe-bottom,0px))] overflow-y-auto md:h-auto md:min-h-0 md:overflow-visible md:py-6 md:px-4 md:pb-8 max-w-5xl mx-auto"
    >
      {/* Desktop Header */}
      <div className="hidden md:flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <button
            onClick={() => setStep('review')}
            className="hidden sm:inline-flex items-center gap-1 text-xs text-black dark:text-stone-300 hover:text-theme-primary mb-1 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Review</span>
          </button>
          <h2 className="text-2xl font-fredoka font-semibold text-theme-primary">
            Studio Editor
          </h2>
        </div>
      </div>

      {/* Inline non-blocking error / warning banner */}
      {editorNotice && (
        <div
          role="status"
          className="mb-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex items-center justify-between gap-2 shrink-0"
        >
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{editorNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setEditorNotice(null)}
            aria-label="Dismiss notice"
            className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="flex-1 min-h-0 w-full flex flex-col gap-2 md:grid md:grid-cols-12 md:gap-6 md:items-start">
        {/* Top/Left: Live Photostrip Canvas Preview */}
        <div
          ref={containerRef}
          className="flex-[53] min-h-[240px] w-full min-w-0 md:flex-none md:col-span-7 bg-stone-50 dark:bg-stone-900/90 border border-stone-200 dark:border-stone-800 rounded-2xl px-2.5 py-2 sm:p-5 flex flex-col items-center justify-between md:h-[780px] overflow-hidden relative"
        >
          {/* Top Controls Wrapper */}
          <div className="w-full flex flex-col items-center">
            {/* Multi-Layout Switcher Bar */}
            {selectedLayoutIds.length > 1 && (
              <div className="w-full flex items-center justify-between mb-2 px-3 py-1.5 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 max-w-sm">
                <span className="text-[11px] font-fredoka font-semibold text-theme-primary">
                  Layout:
                </span>
                <div className="flex gap-1">
                  {selectedLayoutIds.map(lId => {
                    const isCurrentLayout = lId === currentLayoutId;
                    const lCfg = LAYOUTS[lId];
                    return (
                      <button
                        key={lId}
                        onClick={() => {
                          setActiveStudioLayoutId(lId);
                          setSelectedSlotIndex(0);
                          setSelectedStickerId(null);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-fredoka transition-all cursor-pointer ${
                          isCurrentLayout
                            ? 'soft-btn-coral !p-1 !px-2.5 !text-white font-bold'
                            : 'bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-200'
                        }`}
                      >
                        {lCfg.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Responsive Frame Navigation Bar (Undo/Redo + Slot Selector + Mobile Swap) */}
            <div className="w-full flex items-center justify-between gap-1 mb-1 sm:mb-2 px-2 sm:px-3 py-1 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 max-w-sm">
              <div className="flex items-center gap-0.5">
                <button
                  onClick={handleUndo}
                  disabled={!canUndo}
                  title="Undo (Ctrl+Z)"
                  aria-label="Undo"
                  className={`min-w-[36px] min-h-[36px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center rounded-lg text-stone-600 dark:text-stone-300 transition-colors ${
                    !canUndo ? 'opacity-30 cursor-not-allowed' : 'hover:bg-stone-100 dark:hover:bg-stone-700 cursor-pointer'
                  }`}
                >
                  <Undo2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                </button>
                <button
                  onClick={handleRedo}
                  disabled={!canRedo}
                  title="Redo (Ctrl+Y)"
                  aria-label="Redo"
                  className={`min-w-[36px] min-h-[36px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center rounded-lg text-stone-600 dark:text-stone-300 transition-colors ${
                    !canRedo ? 'opacity-30 cursor-not-allowed' : 'hover:bg-stone-100 dark:hover:bg-stone-700 cursor-pointer'
                  }`}
                >
                  <Redo2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={handleSelectPrevFrame}
                  title="Previous Frame"
                  aria-label="Previous Frame"
                  className="min-w-[36px] min-h-[36px] sm:min-w-[30px] sm:min-h-[30px] flex items-center justify-center rounded-lg hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex gap-1">
                  {layout.slots.map(s => (
                    <button
                      key={s.id}
                      onClick={() => setSelectedSlotIndex(s.id)}
                      className={`min-w-[34px] min-h-[34px] sm:w-7 sm:h-7 rounded-lg text-xs font-fredoka font-semibold transition-all cursor-pointer flex items-center justify-center ${
                        selectedSlotIndex === s.id
                          ? 'soft-btn-coral !p-0 !text-white font-bold'
                          : 'bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-200'
                      }`}
                    >
                      #{s.id + 1}
                    </button>
                  ))}
                </div>

                <button
                  onClick={handleSelectNextFrame}
                  title="Next Frame"
                  aria-label="Next Frame"
                  className="min-w-[36px] min-h-[36px] sm:min-w-[30px] sm:min-h-[30px] flex items-center justify-center rounded-lg hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {photos.length > 1 && (
                <button
                  type="button"
                  onClick={() => setShowMobilePhotoTray(prev => !prev)}
                  className={`md:hidden min-h-[34px] px-2.5 rounded-lg text-[11px] font-fredoka font-semibold border transition-colors cursor-pointer ${
                    showMobilePhotoTray
                      ? 'bg-theme-soft/50 border-theme-primary text-theme-primary'
                      : 'bg-stone-100 dark:bg-stone-700 border-stone-200 dark:border-stone-600 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  Swap
                </button>
              )}
            </div>

            {/* Photo Tray */}
            <div className={`${showMobilePhotoTray ? 'block' : 'hidden'} md:block w-full max-w-sm bg-white dark:bg-stone-800 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 mb-2`}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5">
                  <GripHorizontal className="w-3.5 h-3.5 text-stone-400" />
                  <span className="font-fredoka text-xs font-semibold text-stone-700 dark:text-stone-200">
                    Photo Tray
                  </span>
                  <span className="text-[10px] text-stone-400 font-sans">
                    ({photos.length} shots • Drag to swap or tap)
                  </span>
                </div>
              </div>
              <div className="flex gap-2 overflow-x-auto py-1 scrollbar-thin">
                {photos.map((p, idx) => {
                  const currentAssignments = layoutPhotoAssignments[currentLayoutId] || [];
                  const assignedSlotId = layout.slots.findIndex(
                    (s) => (currentAssignments[s.id] ?? s.id) === p.slotIndex
                  );
                  const isCurrentlyInSelectedSlot = assignedPhotoIndex === p.slotIndex;

                  return (
                    <div
                      key={p.id}
                      onPointerDown={(e) =>
                        handlePhotoPointerDown(p.slotIndex, assignedSlotId, p.dataUrl, e)
                      }
                      onClick={() => {
                        handleSwapPhotoIntoSlot(p.slotIndex, assignedSlotId, selectedSlotIndex);
                      }}
                      className={`group relative w-11 h-11 sm:w-12 sm:h-12 rounded-lg overflow-hidden border-2 transition-all cursor-grab active:cursor-grabbing flex-shrink-0 select-none touch-none ${
                        isCurrentlyInSelectedSlot
                          ? 'border-theme-primary ring-2 ring-theme-primary/30 scale-105'
                          : 'border-stone-200 dark:border-stone-700 opacity-80 hover:opacity-100'
                      }`}
                      title={`Shot #${idx + 1} - Drag onto a frame or click to assign`}
                    >
                      <img
                        src={p.dataUrl}
                        alt={`Shot #${idx + 1}`}
                        className="w-full h-full object-cover pointer-events-none"
                        draggable={false}
                      />
                      <div className="absolute top-0 left-0 bg-black/60 text-white font-fredoka text-[8px] px-1 rounded-br">
                        #{idx + 1}
                      </div>
                      {assignedSlotId !== -1 && (
                        <div className="absolute bottom-0 right-0 bg-theme-primary text-white font-fredoka text-[8px] px-1 rounded-tl font-bold">
                          #{assignedSlotId + 1}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Konva Stage Container */}
          <div
            ref={previewViewportRef}
            onTouchStart={handleStageTouchStart}
            onTouchMove={handleStageTouchMove}
            onTouchEnd={handleStageTouchEnd}
            onTouchCancel={handleStageTouchEnd}
            className="flex-1 min-h-0 w-full flex items-center justify-center my-1 relative overflow-visible touch-none"
            style={{ touchAction: 'none' }}
          >
            {/* Stage wrapper — Floating Sticker Toolbar is anchored directly to THIS box */}
            <div
              className="relative"
              style={{
                width: stageDisplayW,
                height: stageDisplayH,
              }}
            >
              {/* Floating Contextual Sticker Toolbar (Aligned accurately above the selected sticker) */}
              {selectedSticker && !isExporting && (
                <div
                  className="absolute z-30 flex items-center gap-0.5 bg-stone-900/95 text-white backdrop-blur-md px-2 py-1 rounded-full shadow-xl border border-stone-700/80 -translate-x-1/2 pointer-events-auto whitespace-nowrap animate-in fade-in zoom-in-95 duration-150"
                  style={{
                    top:
                      selectedSticker.y * previewScale > 56
                        ? Math.max(4, selectedSticker.y * previewScale - 52)
                        : Math.min(stageDisplayH - 40, selectedSticker.y * previewScale + 34),
                    left: Math.min(
                      Math.max(8, selectedSticker.x * previewScale),
                      Math.max(8, stageDisplayW - 8)
                    ),
                  }}
                >
                  <button
                    type="button"
                    onClick={handleRotateSticker90}
                    title="Rotate 90 degrees"
                    aria-label="Rotate 90 degrees"
                    className="p-1.5 hover:bg-white/20 rounded-full transition-colors cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleFlipStickerX}
                    title="Flip horizontal"
                    aria-label="Flip horizontal"
                    className={`p-1.5 hover:bg-white/20 rounded-full transition-colors cursor-pointer ${
                      selectedSticker.flipX ? 'text-theme-primary' : ''
                    }`}
                  >
                    <FlipHorizontal2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDuplicateSticker}
                    title="Duplicate sticker"
                    aria-label="Duplicate sticker"
                    className="p-1.5 hover:bg-white/20 rounded-full transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <div className="w-[1px] h-3.5 bg-stone-700 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => {
                      removeSticker(selectedSticker.id);
                      setSelectedStickerId(null);
                    }}
                    title="Delete sticker"
                    aria-label="Delete sticker"
                    className="p-1.5 hover:bg-red-500/30 text-red-400 hover:text-red-300 rounded-full transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div
                className="rounded-xl overflow-hidden bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700"
                style={{
                  width: stageDisplayW,
                  height: stageDisplayH,
                }}
              >
                <div
                  style={{
                    transform: `scale(${previewScale})`,
                    transformOrigin: 'top left',
                    width: layout.width,
                    height: layout.height,
                  }}
                >
                  <PhotostripStage
                    ref={stageRef}
                    layout={layout}
                    template={template}
                    customOverlayUrl={customOverlayUrl}
                    photos={photos}
                    layoutPhotoAssignments={layoutPhotoAssignments}
                    dateStamp={dateStamp}
                    stickers={stickers}
                    isExporting={isExporting}
                    accentColor={konvaAccentColor}
                    selectedSlotIndex={selectedSlotIndex}
                    selectedStickerId={selectedStickerId}
                    hoveredSlotId={hoveredSlotId}
                    onSelectSlot={(id) => {
                      setSelectedSlotIndex(id);
                      setSelectedStickerId(null);
                    }}
                    onUpdatePhotoPosition={(photoIdx, x, y) => updatePhoto(photoIdx, { x, y })}
                    onSelectSticker={(id) => setSelectedStickerId(id)}
                    onUpdateSticker={(id, updates) => updateSticker(id, updates)}
                    onDeselectAll={() => setSelectedStickerId(null)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Offscreen rendering stages for secondary selected layouts */}
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              left: -99999,
              top: -99999,
              width: 1,
              height: 1,
              overflow: 'hidden',
              opacity: 0,
              pointerEvents: 'none',
            }}
          >
            {selectedLayoutIds.map((lId) => {
              if (lId === currentLayoutId) return null;
              const lCfg = LAYOUTS[lId];
              if (!lCfg) return null;
              return (
                <PhotostripStage
                  key={`offscreen-${lId}`}
                  ref={(node) => {
                    if (node) {
                      offscreenStageRefs.current[lId] = node;
                    } else {
                      delete offscreenStageRefs.current[lId];
                    }
                  }}
                  layout={lCfg}
                  sourceLayout={layout}
                  template={template}
                  customOverlayUrl={customOverlayUrl}
                  photos={photos}
                  layoutPhotoAssignments={layoutPhotoAssignments}
                  dateStamp={dateStamp}
                  stickers={stickers}
                  isExporting={isExporting}
                  accentColor={konvaAccentColor}
                />
              );
            })}
          </div>

          <div className="hidden sm:block text-[11px] text-stone-400 dark:text-stone-500 pt-1 text-center">
            Click frame to select • Drag photo to pan • Drag/rotate stickers • Delete key removes sticker
          </div>
        </div>

        {/* Bottom/Right: Studio Tool Tray */}
        <div
          className="flex-[47] min-h-[240px] w-full min-w-0 md:flex-none md:col-span-5 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-3 sm:p-5 flex flex-col md:h-[780px] overflow-hidden"
        >
          {/* Tab Selector */}
          <div className="grid grid-cols-6 gap-1 p-1 bg-stone-100 dark:bg-stone-800 rounded-xl flex-shrink-0 mb-3 sm:mb-4">
            {[
              { id: 'frame', label: 'Frame', icon: Palette },
              { id: 'filter', label: 'Filters', icon: Sliders },
              { id: 'adjust', label: 'Adjust', icon: Sun },
              { id: 'zoom', label: 'Zoom', icon: ZoomIn },
              { id: 'date', label: 'Stamp', icon: Calendar },
              { id: 'stickers', label: 'Stickers', icon: Smile },
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`flex flex-col items-center justify-center min-h-[44px] py-1.5 px-0.5 rounded-lg text-[11px] sm:text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary ${
                    isActive
                      ? 'bg-theme-soft/50 dark:bg-stone-800 text-theme-primary border border-theme-primary font-semibold'
                      : 'text-stone-600 dark:text-stone-400 hover:text-black dark:hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 mb-0.5" />
                  <span className="truncate max-w-full">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Tool Drawer */}
          <div className="flex-1 overflow-y-auto pr-1 pb-6 sm:pb-10 min-w-0">
            {/* TAB 0: LIVE FRAME SWITCHER + CUSTOM THEME + PNG OVERLAY */}
            {activeTab === 'frame' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-fredoka font-semibold text-xs text-theme-primary">
                    Photostrip Frame
                  </span>
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200/70 dark:border-stone-700/70">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'holiday', label: 'Holiday' },
                        { id: 'classic', label: 'Classic' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFrameFilter(tab.id)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                          frameFilter === tab.id
                            ? 'bg-white dark:bg-stone-900 text-theme-primary font-semibold shadow-xs'
                            : 'text-stone-600 dark:text-stone-400'
                        }`}
                      >
                        {tab.id === 'holiday' && <Snowflake className="w-3 h-3" />}
                        <span>{tab.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Transparent PNG Frame Overlay Control */}
                <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Layers className="w-4 h-4 text-theme-primary shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-fredoka font-semibold text-stone-800 dark:text-stone-100 truncate">
                        Custom PNG Overlay
                      </div>
                      <div className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                        {customOverlayUrl
                          ? 'Active over strip'
                          : `Canva / transparent PNG (${layout.width}×${layout.height})`}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {customOverlayUrl && (
                      <button
                        type="button"
                        onClick={() => setCustomOverlayUrl(null)}
                        aria-label="Remove custom overlay"
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => overlayFileInputRef.current?.click()}
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-[11px] font-semibold text-stone-700 dark:text-stone-200 hover:border-theme-primary transition-colors cursor-pointer"
                    >
                      {customOverlayUrl ? 'Replace' : 'Upload'}
                    </button>
                    <input
                      ref={overlayFileInputRef}
                      type="file"
                      accept="image/png,image/webp"
                      onChange={handleCustomOverlayUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {studioVisibleTemplates.map((tmpl) => {
                    const isSelected = selectedTemplateId === tmpl.id;
                    const overlayUrl = studioTemplateOverlays[tmpl.id];
                    return (
                      <button
                        key={tmpl.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          navigator.vibrate?.(10);
                          setSelectedTemplateId(tmpl.id);
                        }}
                        className={`p-2 rounded-xl border-2 text-left transition-colors cursor-pointer flex flex-col items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary ${
                          isSelected
                            ? 'border-theme-primary bg-theme-soft/25 dark:bg-stone-800 ring-1 ring-theme-primary/30'
                            : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 bg-white dark:bg-stone-900'
                        }`}
                      >
                        <div
                          className="h-20 aspect-[3/5] rounded shadow-xs overflow-hidden relative ring-1 ring-stone-200/80 dark:ring-stone-700/70"
                          style={{ backgroundColor: tmpl.backgroundColor }}
                        >
                          {LAYOUTS.double.slots.map((slot) => (
                            <div
                              key={slot.id}
                              className="absolute"
                              style={{
                                left: `${(slot.x / LAYOUTS.double.width) * 100}%`,
                                top: `${(slot.y / LAYOUTS.double.height) * 100}%`,
                                width: `${(slot.width / LAYOUTS.double.width) * 100}%`,
                                height: `${(slot.height / LAYOUTS.double.height) * 100}%`,
                                backgroundColor:
                                  tmpl.theme === 'noir' || tmpl.theme === 'filmstrip' || tmpl.theme === 'nye-midnight'
                                    ? '#1E2436'
                                    : tmpl.theme === 'holiday-crimson'
                                    ? '#4A1014'
                                    : '#FFFFFF',
                              }}
                            />
                          ))}
                          {overlayUrl && (
                            <img
                              src={overlayUrl}
                              alt=""
                              aria-hidden="true"
                              width={600}
                              height={1000}
                              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                            />
                          )}
                        </div>
                        <span
                          className={`text-[11px] font-medium truncate w-full text-center ${
                            isSelected ? 'text-theme-primary font-semibold' : 'text-stone-700 dark:text-stone-200'
                          }`}
                        >
                          {tmpl.name}
                        </span>
                      </button>
                    );
                  })}

                  {frameFilter !== 'holiday' && (
                    <div
                      onClick={() => setSelectedTemplateId('custom')}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedTemplateId('custom');
                        }
                      }}
                      className={`p-2 rounded-xl border-2 text-left transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                        selectedTemplateId === 'custom'
                          ? 'border-theme-primary bg-theme-soft/25 dark:bg-stone-800 ring-1 ring-theme-primary/30'
                          : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 bg-white dark:bg-stone-900'
                      }`}
                    >
                      <div
                        className="h-20 aspect-[3/5] rounded shadow-xs overflow-hidden relative border flex flex-col items-center justify-center gap-1 p-1"
                        style={{
                          backgroundColor: customTheme.backgroundColor,
                          borderColor: customTheme.borderColor,
                        }}
                      >
                        <div
                          className="w-full h-5 rounded-[1px] bg-white/90 border"
                          style={{ borderColor: customTheme.borderColor }}
                        />
                        <div
                          className="w-full h-5 rounded-[1px] bg-white/90 border"
                          style={{ borderColor: customTheme.borderColor }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTemplateId('custom');
                          setShowCustomThemeModal(true);
                        }}
                        className="text-[10px] font-semibold text-theme-primary hover:underline cursor-pointer"
                      >
                        Edit Colors
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 1: LIVE FILTER THUMBNAILS + INTENSITY SLIDER */}
            {activeTab === 'filter' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-fredoka font-semibold text-theme-primary">Color Grading</span>
                  <label className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyAllFilters}
                      onChange={(e) => setApplyAllFilters(e.target.checked)}
                      className="rounded border-stone-300 text-kiwali-coral focus:ring-kiwali-coral"
                    />
                    <span>All frames</span>
                  </label>
                </div>

                {/* Live photo filter thumbnail grid */}
                <div className="grid grid-cols-3 gap-2">
                  {FILTER_LIST.map((f) => {
                    const isCurrent = (selectedPhoto?.filter || 'normal') === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => handleFilterSelect(f.id)}
                        className={`p-1.5 rounded-xl border-2 text-center text-xs transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                          isCurrent
                            ? 'border-theme-primary bg-theme-soft/35 text-stone-900 dark:text-white dark:bg-stone-800 font-semibold'
                            : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        <div className="w-full aspect-[4/3] rounded-lg overflow-hidden bg-stone-100 dark:bg-stone-800 relative">
                          {selectedPhoto?.dataUrl ? (
                            <img
                              src={selectedPhoto.dataUrl}
                              alt={f.name}
                              className="w-full h-full object-cover"
                              style={{ filter: f.cssFilter === 'none' ? undefined : f.cssFilter }}
                            />
                          ) : (
                            <div
                              className="w-full h-full"
                              style={{ backgroundColor: f.colorGrade }}
                            />
                          )}
                          {isCurrent && (
                            <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-theme-primary text-white flex items-center justify-center">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </div>
                          )}
                        </div>
                        <span className="text-[11px] truncate max-w-full">{f.name}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Filter Strength / Intensity Slider */}
                {(selectedPhoto?.filter || 'normal') !== 'normal' && (
                  <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/70 dark:border-stone-700 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-stone-700 dark:text-stone-200 font-medium">Filter Strength</span>
                      <span className="font-fredoka font-semibold text-[11px] text-theme-primary tabular-nums">
                        {selectedPhoto?.filterIntensity ?? 100}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={selectedPhoto?.filterIntensity ?? 100}
                      onChange={(e) => handleFilterIntensityChange(parseInt(e.target.value, 10))}
                      className="w-full h-1.5 bg-stone-200 dark:bg-stone-700 rounded-lg appearance-none cursor-pointer accent-theme-primary"
                    />
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: ADJUSTMENTS */}
            {activeTab === 'adjust' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-fredoka font-semibold text-theme-primary">Fine Adjustments</span>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={applyAllAdjustments}
                        onChange={(e) => setApplyAllAdjustments(e.target.checked)}
                        className="rounded border-stone-300 text-theme-primary focus:ring-theme-primary"
                      />
                      <span>All frames</span>
                    </label>
                    <button
                      onClick={handleResetAdjustments}
                      title="Reset Adjustments"
                      className="inline-flex items-center gap-1 text-[11px] text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  {[
                    { key: 'brightness', label: 'Brightness', icon: Sun, color: 'text-amber-500', min: -100, max: 100 },
                    { key: 'contrast', label: 'Contrast', icon: Contrast, color: 'text-indigo-500', min: -100, max: 100 },
                    { key: 'saturation', label: 'Saturation', icon: Droplets, color: 'text-emerald-500', min: -100, max: 100 },
                    { key: 'warmth', label: 'Warmth', icon: Flame, color: 'text-rose-500', min: -100, max: 100 },
                  ].map(ctrl => {
                    const Icon = ctrl.icon;
                    const val = currentAdjustments[ctrl.key as keyof PhotoAdjustments] ?? 0;
                    return (
                      <div
                        key={ctrl.key}
                        className="space-y-1 bg-stone-50 dark:bg-stone-800/50 p-2.5 rounded-xl border border-stone-100 dark:border-stone-800"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5 text-stone-700 dark:text-stone-300 font-medium">
                            <Icon className={`w-3.5 h-3.5 ${ctrl.color}`} />
                            <span>{ctrl.label}</span>
                          </span>
                          <span className="font-fredoka text-[11px] text-stone-500 font-semibold w-10 text-right tabular-nums">
                            {val > 0 ? `+${val}` : val}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={ctrl.min}
                          max={ctrl.max}
                          value={val}
                          onChange={(e) =>
                            handleAdjustmentChange(ctrl.key as keyof PhotoAdjustments, parseInt(e.target.value, 10))
                          }
                          className="w-full h-1.5 bg-stone-200 dark:bg-stone-700 rounded-lg appearance-none cursor-pointer accent-theme-primary"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 3: ZOOM & PAN (Fixed to target assignedPhotoIndex) */}
            {activeTab === 'zoom' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-fredoka font-semibold text-theme-primary">
                    Zoom Frame #{selectedSlotIndex + 1}
                  </span>
                  <button
                    onClick={() => updatePhoto(assignedPhotoIndex, { x: 0, y: 0, scale: 1 })}
                    className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 underline flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-3 w-full">
                    <ZoomOut className="w-4 h-4 text-stone-400 shrink-0" />
                    <input
                      type="range"
                      min="1.0"
                      max="2.5"
                      step="0.05"
                      value={Math.max(1, selectedPhoto?.scale || 1)}
                      onChange={(e) =>
                        updatePhoto(assignedPhotoIndex, { scale: parseFloat(e.target.value) })
                      }
                      className="flex-1 min-w-0 accent-kiwali-coral cursor-pointer"
                    />
                    <ZoomIn className="w-4 h-4 text-stone-400 shrink-0" />
                  </div>
                  <div className="text-right text-[11px] text-stone-400 font-sans font-medium tabular-nums">
                    {Math.round(Math.max(1, selectedPhoto?.scale || 1) * 100)}%
                  </div>
                </div>

                <p className="text-[11px] text-black dark:text-stone-300 font-sans bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl border border-stone-200 dark:border-stone-700">
                  Auto-snap active: Drag directly on the photo to pan, or pinch with two fingers on touch screens.
                </p>
              </div>
            )}

            {/* TAB 4: DATE STAMP & CUSTOM MEMORY TEXT + 1-TAP PRESETS */}
            {activeTab === 'date' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-fredoka font-semibold text-theme-primary">
                    Date Stamp &amp; Memory Text
                  </span>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <span className="text-[11px] text-stone-500 dark:text-stone-400">Show on Strip</span>
                    <button
                      type="button"
                      role="switch"
                      aria-label="Show date stamp and memory text on strip"
                      aria-checked={dateStamp.enabled}
                      onClick={() => setDateStamp(prev => ({ ...prev, enabled: !prev.enabled }))}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-stone-900 ${
                        dateStamp.enabled ? 'bg-theme-primary' : 'bg-stone-300 dark:bg-stone-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white ring-0 transition duration-200 ease-in-out ${
                          dateStamp.enabled ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </label>
                </div>

                {dateStamp.enabled && (
                  <>
                    {/* Section 1: Memory Stamp Text + 1-tap Presets */}
                    <div className="p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200 dark:border-stone-700 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-stone-700 dark:text-stone-200 flex items-center gap-1.5">
                          <Type className="w-3.5 h-3.5 text-theme-primary" />
                          <span>Memory Text</span>
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-label="Toggle memory text"
                          aria-checked={Boolean(dateStamp.stampEnabled)}
                          onClick={() =>
                            setDateStamp(prev => ({ ...prev, stampEnabled: !prev.stampEnabled }))
                          }
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-stone-900 ${
                            dateStamp.stampEnabled ? 'bg-theme-primary' : 'bg-stone-300 dark:bg-stone-700'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white ring-0 transition duration-200 ease-in-out ${
                              dateStamp.stampEnabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      {/* 1-tap caption presets */}
                      <div className="flex flex-wrap gap-1.5">
                        {stampQuickPresets.slice(0, 6).map(caption => {
                          const isCurrent =
                            Boolean(dateStamp.stampEnabled) &&
                            (dateStamp.stampText ?? dateStamp.customText) === caption;
                          return (
                            <button
                              key={caption}
                              type="button"
                              onClick={() =>
                                setDateStamp(prev => ({
                                  ...prev,
                                  stampEnabled: true,
                                  stampText: caption,
                                  customText: caption,
                                }))
                              }
                              className={`px-2 py-1 rounded-lg text-[10.5px] font-medium border transition-all cursor-pointer ${
                                isCurrent
                                  ? 'border-theme-primary bg-theme-soft/40 text-theme-primary font-semibold'
                                  : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 hover:border-theme-primary/50'
                              }`}
                            >
                              {caption}
                            </button>
                          );
                        })}
                      </div>

                      {Boolean(dateStamp.stampEnabled) && (
                        <div className="space-y-2.5">
                          <div className="relative">
                            <input
                              type="text"
                              aria-label="Custom memory text"
                              maxLength={32}
                              value={dateStamp.stampText ?? dateStamp.customText ?? ''}
                              onChange={(e) => {
                                const val = e.target.value.slice(0, 32);
                                setDateStamp(prev => ({ ...prev, stampText: val, customText: val }));
                              }}
                              placeholder="Write custom message (max 32 chars)..."
                              className="w-full px-3 py-2 border border-stone-200 dark:border-stone-700 dark:bg-stone-800 dark:text-white rounded-xl text-base sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary/50 focus-visible:border-theme-primary pr-14"
                            />
                            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-stone-400 font-mono tabular-nums select-none">
                              {(dateStamp.stampText ?? dateStamp.customText ?? '').length}/32
                            </span>
                          </div>

                          <div className="pt-1 border-t border-stone-200/60 dark:border-stone-700/60">
                            <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400 mb-1">
                              <span>Text Size</span>
                              <span className="font-sans font-medium text-[10px] text-stone-400 tabular-nums">
                                {dateStamp.stampFontSize || 26}px
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setDateStamp(prev => ({
                                    ...prev,
                                    stampFontSize: Math.max(16, (prev.stampFontSize || 26) - 2),
                                  }))
                                }
                                aria-label="Decrease text size"
                                className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 flex items-center justify-center cursor-pointer text-stone-600 dark:text-stone-300"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <input
                                type="range"
                                min="16"
                                max="44"
                                step="1"
                                value={dateStamp.stampFontSize || 26}
                                onChange={(e) =>
                                  setDateStamp(prev => ({
                                    ...prev,
                                    stampFontSize: parseInt(e.target.value, 10),
                                  }))
                                }
                                className="flex-1 accent-kiwali-coral cursor-pointer"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setDateStamp(prev => ({
                                    ...prev,
                                    stampFontSize: Math.min(44, (prev.stampFontSize || 26) + 2),
                                  }))
                                }
                                aria-label="Increase text size"
                                className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 flex items-center justify-center cursor-pointer text-stone-600 dark:text-stone-300"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="grid grid-cols-4 gap-1.5 mt-1.5">
                              {[
                                { label: 'S', size: 18 },
                                { label: 'M', size: 26 },
                                { label: 'L', size: 34 },
                                { label: 'XL', size: 42 },
                              ].map(preset => (
                                <button
                                  key={preset.label}
                                  type="button"
                                  onClick={() =>
                                    setDateStamp(prev => ({ ...prev, stampFontSize: preset.size }))
                                  }
                                  className={`py-0.5 text-[10px] rounded-md border text-center transition-all cursor-pointer ${
                                    (dateStamp.stampFontSize || 26) === preset.size
                                      ? 'border-kiwali-coral bg-kiwali-soft-pink/30 font-semibold text-stone-900 dark:text-white dark:bg-stone-800'
                                      : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:bg-stone-100'
                                  }`}
                                >
                                  {preset.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Section 2: Timestamp Date */}
                    <div className="p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200 dark:border-stone-700 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-stone-700 dark:text-stone-200 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-theme-primary" />
                          <span>Timestamp Date</span>
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-label="Toggle timestamp date"
                          aria-checked={Boolean(dateStamp.dateEnabled)}
                          onClick={() =>
                            setDateStamp(prev => ({ ...prev, dateEnabled: !prev.dateEnabled }))
                          }
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-stone-900 ${
                            dateStamp.dateEnabled ? 'bg-theme-primary' : 'bg-stone-300 dark:bg-stone-700'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white ring-0 transition duration-200 ease-in-out ${
                              dateStamp.dateEnabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      {Boolean(dateStamp.dateEnabled) && (
                        <div className="space-y-2.5">
                          <input
                            type="text"
                            aria-label="Timestamp date text"
                            value={dateStamp.dateText ?? getFormattedDate(dateStamp.format)}
                            onChange={(e) => setDateStamp(prev => ({ ...prev, dateText: e.target.value }))}
                            placeholder="2026.12.25"
                            className="w-full px-3 py-2 border border-stone-200 dark:border-stone-700 dark:bg-stone-800 dark:text-white rounded-xl text-base sm:text-xs font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary/50 focus-visible:border-theme-primary"
                          />
                          <div className="grid grid-cols-3 gap-1">
                            {(['YYYY.MM.DD', 'MM.DD.YYYY', 'DD.MM.YYYY'] as const).map((fmt) => (
                              <button
                                key={fmt}
                                type="button"
                                onClick={() => {
                                  const newFormatted = getFormattedDate(fmt);
                                  setDateStamp(prev => ({ ...prev, format: fmt, dateText: newFormatted }));
                                }}
                                className={`py-1 text-[10px] font-mono rounded-lg border text-center transition-colors cursor-pointer ${
                                  dateStamp.format === fmt
                                    ? 'border-theme-primary bg-theme-soft/30 text-theme-primary font-semibold'
                                    : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:bg-stone-100'
                                }`}
                              >
                                {fmt}
                              </button>
                            ))}
                          </div>

                          <div className="pt-2 border-t border-stone-200/60 dark:border-stone-700/60">
                            <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400 mb-1">
                              <span>Date Size</span>
                              <span className="font-sans font-medium text-[10px] text-stone-400 tabular-nums">
                                {dateStamp.dateFontSize || 16}px
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setDateStamp(prev => ({
                                    ...prev,
                                    dateFontSize: Math.max(11, (prev.dateFontSize || 16) - 1),
                                  }))
                                }
                                aria-label="Decrease date size"
                                className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 flex items-center justify-center cursor-pointer text-stone-600 dark:text-stone-300"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <input
                                type="range"
                                min="11"
                                max="28"
                                step="1"
                                value={dateStamp.dateFontSize || 16}
                                onChange={(e) =>
                                  setDateStamp(prev => ({
                                    ...prev,
                                    dateFontSize: parseInt(e.target.value, 10),
                                  }))
                                }
                                className="flex-1 accent-kiwali-coral cursor-pointer"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setDateStamp(prev => ({
                                    ...prev,
                                    dateFontSize: Math.min(28, (prev.dateFontSize || 16) + 1),
                                  }))
                                }
                                aria-label="Increase date size"
                                className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 flex items-center justify-center cursor-pointer text-stone-600 dark:text-stone-300"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">
                        Typography
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { id: 'Fredoka', name: 'Fredoka' },
                          { id: 'Open Sans', name: 'Open Sans' },
                        ].map(f => (
                          <button
                            key={f.id}
                            onClick={() => setDateStamp(prev => ({ ...prev, font: f.id as StampFont }))}
                            className={`p-2 rounded-xl border text-xs text-center cursor-pointer transition-colors ${
                              dateStamp.font === f.id
                                ? 'border-kiwali-coral bg-kiwali-soft-pink/30 font-semibold text-stone-900 dark:text-white dark:bg-stone-800'
                                : 'border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-400'
                            }`}
                          >
                            {f.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pb-6">
                      <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1.5">
                        Typography Color
                      </label>
                      <div className="flex flex-wrap items-center gap-2.5 p-1">
                        {['#1C1917', '#F8FAFC', '#B91C1C', '#1B4332', '#FF6B81', '#3B82F6', '#D97706'].map(c => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setDateStamp(prev => ({ ...prev, color: c }))}
                            aria-label={`Select color ${c}`}
                            className={`w-9 h-9 sm:w-7 sm:h-7 rounded-full border border-stone-300 dark:border-stone-600 transition-all cursor-pointer ${
                              dateStamp.color === c
                                ? 'scale-110 ring-2 ring-theme-primary ring-offset-2 ring-offset-white dark:ring-offset-stone-900'
                                : 'hover:scale-105'
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                        <label
                          title="Pick custom stamp color"
                          className="w-9 h-9 sm:w-7 sm:h-7 rounded-full border border-dashed border-stone-400 dark:border-stone-500 flex items-center justify-center cursor-pointer overflow-hidden relative"
                        >
                          <Palette className="w-3.5 h-3.5 text-stone-500 pointer-events-none" />
                          <input
                            type="color"
                            aria-label="Custom typography color"
                            value={dateStamp.color}
                            onChange={(e) => setDateStamp(prev => ({ ...prev, color: e.target.value }))}
                            className="absolute inset-0 opacity-0 cursor-pointer"
                          />
                        </label>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 5: STICKERS (WITH FLIP, LAYER ORDER, SAFE PNG UPLOAD) */}
            {activeTab === 'stickers' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-fredoka font-semibold text-theme-primary">Stickers &amp; Decor</span>
                  {stickers.length > 0 && (
                    <button
                      onClick={() => {
                        setStickers([]);
                        setSelectedStickerId(null);
                      }}
                      className="text-stone-400 hover:text-red-500 text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clear All</span>
                    </button>
                  )}
                </div>

                {/* Vector Sticker Categories */}
                <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
                  {(['All', ...STICKER_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setStickerCategory(cat)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                        stickerCategory === cat
                          ? 'soft-btn-coral !p-1 !px-2.5 !text-white font-bold'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Curated Vector Stickers Grid */}
                <div>
                  <span className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1.5 font-medium">
                    Icon &amp; Vector Pack ({filteredVectorStickers.length})
                  </span>
                  <div className="grid grid-cols-4 gap-2 p-2 bg-stone-50 dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 max-h-72 overflow-y-auto">
                    {filteredVectorStickers.map((stk) => (
                      <button
                        key={stk.id}
                        type="button"
                        onClick={() => {
                          const id = addSticker('', undefined, undefined, stk.dataUrl);
                          setSelectedStickerId(id);
                        }}
                        className="group aspect-square rounded-xl bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 border border-stone-200 dark:border-stone-700 p-1.5 flex flex-col items-center justify-center hover:scale-105 active:scale-95 transition-all cursor-pointer"
                        title={`Add ${stk.name}`}
                      >
                        <img
                          src={stk.dataUrl}
                          alt={stk.name}
                          className="w-9 h-9 object-contain pointer-events-none group-hover:scale-110 transition-transform"
                        />
                        <span className="text-[8px] text-stone-500 dark:text-stone-400 mt-1 truncate max-w-full font-medium">
                          {stk.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Safe Custom PNG Sticker Upload */}
                <div>
                  <button
                    type="button"
                    onClick={() => stickerFileInputRef.current?.click()}
                    className="w-full soft-btn-secondary text-xs py-2 px-3 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Custom PNG Sticker</span>
                  </button>
                  <input
                    ref={stickerFileInputRef}
                    type="file"
                    accept="image/png,image/webp"
                    onChange={handleCustomStickerUpload}
                    className="hidden"
                  />
                  <p className="text-[10px] text-stone-400 text-center mt-1">
                    Transparent PNG or WebP (max 10 MB, resized locally)
                  </p>
                </div>

                {/* Selected Sticker Controls: Flip, Layer Order, Scale, Rotate & Remove */}
                {selectedSticker && (
                  <div className="p-3 bg-stone-50 dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-stone-700 dark:text-stone-200 inline-flex items-center gap-1.5">
                        {selectedSticker.imageUrl && (
                          <img
                            src={selectedSticker.imageUrl}
                            alt=""
                            className="w-4 h-4 object-contain"
                          />
                        )}
                        <span>Selected Sticker</span>
                      </span>
                      <button
                        onClick={() => {
                          removeSticker(selectedSticker.id);
                          setSelectedStickerId(null);
                        }}
                        className="text-red-500 hover:text-red-700 text-xs flex items-center gap-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    </div>

                    {/* Flip + Layer Ordering quick row */}
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={handleFlipStickerX}
                        className={`py-1.5 px-2 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                          selectedSticker.flipX
                            ? 'border-theme-primary bg-theme-soft/40 text-theme-primary'
                            : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300'
                        }`}
                      >
                        <FlipHorizontal2 className="w-3.5 h-3.5" />
                        <span>Flip</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => moveStickerLayer(selectedSticker.id, 'front')}
                        className="py-1.5 px-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer hover:border-theme-primary/50"
                      >
                        <ArrowUpToLine className="w-3.5 h-3.5" />
                        <span>Front</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => moveStickerLayer(selectedSticker.id, 'back')}
                        className="py-1.5 px-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer hover:border-theme-primary/50"
                      >
                        <ArrowDownToLine className="w-3.5 h-3.5" />
                        <span>Back</span>
                      </button>
                    </div>

                    {/* Size slider */}
                    <div>
                      <span className="block text-[10px] text-stone-400 mb-1">Scale / Size</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label="Decrease sticker size"
                          onClick={() =>
                            updateSticker(selectedSticker.id, {
                              scale: Math.max(0.3, selectedSticker.scale - 0.2),
                            })
                          }
                          className="p-1.5 rounded border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <input
                          type="range"
                          aria-label="Sticker scale"
                          min="0.3"
                          max="3.0"
                          step="0.1"
                          value={selectedSticker.scale}
                          onChange={(e) =>
                            updateSticker(selectedSticker.id, {
                              scale: parseFloat(e.target.value),
                            })
                          }
                          className="w-full accent-kiwali-coral cursor-pointer"
                        />
                        <button
                          type="button"
                          aria-label="Increase sticker size"
                          onClick={() =>
                            updateSticker(selectedSticker.id, {
                              scale: Math.min(3.0, selectedSticker.scale + 0.2),
                            })
                          }
                          className="p-1.5 rounded border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Rotation control */}
                    <div>
                      <div className="flex items-center justify-between text-[10px] text-stone-400 mb-1">
                        <span className="tabular-nums">Rotation: {selectedSticker.rotation || 0}°</span>
                        <button
                          type="button"
                          onClick={() => updateSticker(selectedSticker.id, { rotation: 0 })}
                          className="text-stone-400 hover:text-stone-600 underline cursor-pointer"
                        >
                          Reset 0°
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <RotateCw className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />
                        <input
                          type="range"
                          min="-180"
                          max="180"
                          step="5"
                          value={selectedSticker.rotation || 0}
                          onChange={(e) =>
                            updateSticker(selectedSticker.id, {
                              rotation: parseInt(e.target.value, 10),
                            })
                          }
                          className="w-full accent-kiwali-coral cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Placed Stickers List */}
                {stickers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {stickers.map((s, idx) => (
                      <span
                        key={s.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedStickerId(s.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedStickerId(s.id);
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary ${
                          selectedStickerId === s.id
                            ? 'border-kiwali-coral bg-kiwali-soft-pink/50 text-stone-900 dark:text-white dark:bg-stone-800 font-semibold'
                            : 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-100'
                        }`}
                      >
                        {s.imageUrl ? (
                          <img src={s.imageUrl} alt="" className="w-4 h-4 object-contain" />
                        ) : (
                          <span>#{idx + 1}</span>
                        )}
                        <button
                          type="button"
                          aria-label="Remove sticker"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeSticker(s.id);
                            if (selectedStickerId === s.id) setSelectedStickerId(null);
                          }}
                          className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer flex items-center justify-center"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Prominent Bottom CTA Bar (Desktop md+ only) */}
      <div className="hidden md:flex mt-8 pt-4 border-t border-stone-200 dark:border-stone-800 flex-col sm:flex-row items-center justify-between gap-3">
        <button
          onClick={() => setStep('review')}
          className="w-full sm:w-auto soft-btn-secondary text-sm px-5 py-3 flex items-center justify-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-stone-500" />
          <span>Back to Review</span>
        </button>

        <button
          onClick={handleProceedToSave}
          className="w-full sm:w-auto soft-btn-coral text-sm px-8 py-3.5 flex items-center justify-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Save Photostrip</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Custom Theme Editor Modal right inside Studio */}
      <CustomThemeModal
        isOpen={showCustomThemeModal}
        onClose={() => setShowCustomThemeModal(false)}
      />

      {/* Floating Drag Clone for Photo Drag-and-Drop */}
      {dragState && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 rounded-xl overflow-hidden shadow-2xl border-2 border-theme-primary bg-white rotate-3 scale-110 transition-transform"
          style={{
            left: dragState.clientX,
            top: dragState.clientY,
            width: 72,
            height: 72,
          }}
        >
          <img
            src={dragState.thumbnailUrl}
            alt="Dragging photo"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-theme-primary/10" />
          <div className="absolute bottom-0 inset-x-0 bg-black/70 text-white font-fredoka text-[9px] text-center py-0.5">
            Drop on frame
          </div>
        </div>
      )}
    </div>
  );
};
