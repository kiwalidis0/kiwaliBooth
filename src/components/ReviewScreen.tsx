import React, { useEffect, useRef, useState } from 'react';
import {
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  Upload,
  Camera,
  Sliders,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  AlertTriangle,
} from 'lucide-react';
import { useBooth } from '../context/useBooth';
import { LAYOUTS } from '../data/layouts';
import { ConfirmModal } from './ConfirmModal';
import { processUploadedFile } from '../utils/uploadPipeline';
import type { CapturedPhoto } from '../types/photobooth';

export const ReviewScreen: React.FC = () => {
  const {
    selectedLayoutId,
    totalRequiredShots,
    photos,
    setPhotos,
    setRetakeIndex,
    setStep,
    reorderPhotos,
  } = useBooth();

  const layout = LAYOUTS[selectedLayoutId];
  const totalSlotsCount = Math.max(1, totalRequiredShots || layout?.shotsCount || photos.length || 1);
  const slotIndices = Array.from({ length: totalSlotsCount }, (_, i) => i);
  const fileInputRefs = useRef<{ [key: number]: HTMLInputElement | null }>({});
  const [showRetakeAllConfirm, setShowRetakeAllConfirm] = useState<boolean>(false);
  const [compareSlot, setCompareSlot] = useState<number | null>(null);
  const [uploadNotice, setUploadNotice] = useState<{ type: 'warning' | 'error'; message: string } | null>(null);
  const swipeStartXRef = useRef<number | null>(null);

  // Keyboard shortcuts for Inspect lightbox (Escape, Left/Right arrows)
  useEffect(() => {
    if (compareSlot === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCompareSlot(null);
      } else if (e.key === 'ArrowLeft' && totalSlotsCount > 1) {
        setCompareSlot(prev => (prev === null ? 0 : (prev - 1 + totalSlotsCount) % totalSlotsCount));
      } else if (e.key === 'ArrowRight' && totalSlotsCount > 1) {
        setCompareSlot(prev => (prev === null ? 0 : (prev + 1) % totalSlotsCount));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [compareSlot, totalSlotsCount]);

  // Auto-dismiss upload notices
  useEffect(() => {
    if (!uploadNotice) return;
    const id = window.setTimeout(() => setUploadNotice(null), 5000);
    return () => window.clearTimeout(id);
  }, [uploadNotice]);

  const handleRetakeFrame = (index: number) => {
    setRetakeIndex(index);
    setStep('capture');
  };

  const handleConfirmRetakeAll = () => {
    setShowRetakeAllConfirm(false);
    setPhotos([]);
    setRetakeIndex(null);
    setStep('capture');
  };

  const handleReplaceFile = async (slotIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadNotice(null);
    try {
      const result = await processUploadedFile(file);
      if (result.warnings.length > 0) {
        setUploadNotice({ type: 'warning', message: result.warnings[0] });
      }

      setPhotos(prev => {
        const exists = prev.some(p => p.slotIndex === slotIndex);
        if (exists) {
          return prev.map(p =>
            p.slotIndex === slotIndex
              ? {
                  ...p,
                  dataUrl: result.dataUrl,
                  originalWidth: result.width,
                  originalHeight: result.height,
                  x: 0,
                  y: 0,
                  scale: 1,
                  rotation: 0,
                }
              : p
          );
        }
        const newPhoto: CapturedPhoto = {
          id: `photo-upload-${Date.now()}-${slotIndex}`,
          slotIndex,
          dataUrl: result.dataUrl,
          filter: 'normal',
          filterIntensity: 100,
          x: 0,
          y: 0,
          scale: 1,
          rotation: 0,
          originalWidth: result.width,
          originalHeight: result.height,
        };
        return [...prev, newPhoto].sort((a, b) => a.slotIndex - b.slotIndex);
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to process replacement photo.';
      setUploadNotice({ type: 'error', message: msg });
    }
  };

  const missingSlots = slotIndices.filter(slotId => !photos.some(p => p.slotIndex === slotId));
  const isComplete = missingSlots.length === 0 && photos.length >= totalSlotsCount;
  const cardAspectClass = selectedLayoutId === 'single' ? 'aspect-square' : 'aspect-[4/3]';

  return (
    <>
      <div className="py-8 px-4 max-w-4xl mx-auto pb-28 sm:pb-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div>
            <button
              onClick={() => setStep('capture')}
              className="hidden sm:inline-flex items-center gap-1 text-xs text-black dark:text-stone-300 hover:text-theme-primary mb-1 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Camera</span>
            </button>
            <h2 className="text-2xl sm:text-3xl font-fredoka font-semibold text-theme-primary">
              Review your shots
            </h2>
            <p className="text-xs text-black dark:text-stone-300 mt-0.5 font-sans">
              Check your poses. You can reorder, retake, or inspect any frame before styling in studio.
            </p>
          </div>

          {photos.length > 0 && (
            <button
              onClick={() => setCompareSlot(photos[0]?.slotIndex ?? 0)}
              className="self-start sm:self-center soft-btn-secondary text-xs py-2 px-3.5 flex items-center gap-1.5 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 text-theme-primary" />
              <span>Inspect &amp; Compare</span>
            </button>
          )}
        </div>

        {/* Upload warning / error banner */}
        {uploadNotice && (
          <div
            role="status"
            className={`mb-4 px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
              uploadNotice.type === 'error'
                ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
            }`}
          >
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{uploadNotice.message}</span>
            </span>
            <button
              type="button"
              onClick={() => setUploadNotice(null)}
              aria-label="Dismiss notice"
              className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Missing-slot guidance banner */}
        {missingSlots.length > 0 && (
          <div className="mb-4 px-4 py-3 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="text-xs text-amber-900 dark:text-amber-200">
              <strong className="font-fredoka font-semibold">
                {missingSlots.length === 1
                  ? `Shot #${missingSlots[0] + 1} is empty.`
                  : `${missingSlots.length} shots still needed (${missingSlots.map(i => `#${i + 1}`).join(', ')}).`}
              </strong>{' '}
              Capture or upload the remaining {missingSlots.length === 1 ? 'frame' : 'frames'} to continue to Studio.
            </div>
            <button
              type="button"
              onClick={() => handleRetakeFrame(missingSlots[0])}
              className="self-start sm:self-auto soft-btn-coral text-xs py-2 px-3.5 flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Capture Shot #{missingSlots[0] + 1}</span>
            </button>
          </div>
        )}

        {/* Grid of Shots (2-col on mobile for all multi-shot layouts) */}
        <div
          className={`grid gap-3 sm:gap-4 ${
            totalSlotsCount === 1
              ? 'max-w-xs mx-auto grid-cols-1'
              : totalSlotsCount === 2
              ? 'grid-cols-2 max-w-md mx-auto'
              : totalSlotsCount === 3
              ? 'grid-cols-2 sm:grid-cols-3 max-w-2xl mx-auto'
              : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          {slotIndices.map((slotId) => {
            const photo = photos.find(p => p.slotIndex === slotId);

            return (
              <div
                key={slotId}
                className="bg-white dark:bg-stone-900 rounded-2xl p-2.5 border border-stone-200 dark:border-stone-800 flex flex-col justify-between"
              >
                {/* Photo Display Card with click-to-enlarge */}
                <div
                  onClick={() => (photo ? setCompareSlot(slotId) : handleRetakeFrame(slotId))}
                  className={`relative ${cardAspectClass} rounded-xl overflow-hidden bg-stone-100 dark:bg-stone-800 mb-2 cursor-pointer group`}
                >
                  {photo ? (
                    <>
                      <img
                        src={photo.dataUrl}
                        alt={`Shot #${slotId + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 text-white p-1.5 rounded-lg">
                          <Maximize2 className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 hover:text-theme-primary transition-colors">
                      <Camera className="w-6 h-6 mb-1" />
                      <span className="text-[10px] font-medium">Tap to shoot</span>
                    </div>
                  )}

                  <div className="absolute top-2 left-2 bg-theme-primary text-white px-2.5 py-0.5 rounded-md text-xs font-fredoka font-bold flex items-center justify-center select-none">
                    #{slotId + 1}
                  </div>
                </div>

                {/* Reorder controls for multi-shot layouts (thumb-friendly 36px+ buttons) */}
                {totalSlotsCount > 1 && (
                  <div className="flex items-center justify-between text-xs text-stone-400 py-1 border-b border-stone-100 dark:border-stone-800 mb-1.5 px-0.5">
                    <span className="text-[11px] font-sans text-stone-500 dark:text-stone-400">Order</span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => reorderPhotos(slotId, slotId - 1)}
                        disabled={slotId === 0 || !photo}
                        title="Move shot earlier"
                        aria-label="Move shot earlier"
                        className={`min-w-[36px] min-h-[36px] sm:min-w-[28px] sm:min-h-[28px] flex items-center justify-center rounded-lg text-stone-600 dark:text-stone-300 ${
                          slotId === 0 || !photo
                            ? 'opacity-20 cursor-not-allowed'
                            : 'bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 cursor-pointer'
                        }`}
                      >
                        <ChevronLeft className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                      <span className="text-[11px] font-fredoka font-semibold text-stone-500 px-0.5">
                        {slotId + 1}/{totalSlotsCount}
                      </span>
                      <button
                        onClick={() => reorderPhotos(slotId, slotId + 1)}
                        disabled={slotId === totalSlotsCount - 1 || !photo}
                        title="Move shot later"
                        aria-label="Move shot later"
                        className={`min-w-[36px] min-h-[36px] sm:min-w-[28px] sm:min-h-[28px] flex items-center justify-center rounded-lg text-stone-600 dark:text-stone-300 ${
                          slotId === totalSlotsCount - 1 || !photo
                            ? 'opacity-20 cursor-not-allowed'
                            : 'bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 cursor-pointer'
                        }`}
                      >
                        <ChevronRight className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Retake & Replace actions (42px mobile touch targets) */}
                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    onClick={() => handleRetakeFrame(slotId)}
                    className="flex-1 min-h-[42px] sm:min-h-[34px] py-1.5 px-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 text-xs font-medium border border-stone-200 dark:border-stone-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-stone-500" />
                    <span>{photo ? 'Retake' : 'Shoot'}</span>
                  </button>

                  <button
                    onClick={() => fileInputRefs.current[slotId]?.click()}
                    className="min-w-[42px] min-h-[42px] sm:min-w-[34px] sm:min-h-[34px] rounded-xl bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700 transition-colors flex items-center justify-center cursor-pointer"
                    title="Upload replacement photo"
                    aria-label={`Upload replacement for shot ${slotId + 1}`}
                  >
                    <Upload className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    <input
                      ref={(el) => {
                        fileInputRefs.current[slotId] = el;
                      }}
                      type="file"
                      accept="image/*"
                      onChange={e => handleReplaceFile(slotId, e)}
                      className="hidden"
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Prominent Bottom CTA Bar */}
        <div className="mt-8 pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          {totalSlotsCount > 1 ? (
            <button
              onClick={() => setShowRetakeAllConfirm(true)}
              className="w-full sm:w-auto soft-btn-secondary text-sm px-5 py-3 flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-stone-500" />
              <span>Retake All Shots</span>
            </button>
          ) : (
            <div className="hidden sm:block text-xs text-stone-500 dark:text-stone-400">
              Photo review complete. Continue to Studio.
            </div>
          )}

          {/* Desktop Proceed to Studio Button (Strictly hidden on mobile, displayed only on desktop sm:flex) */}
          <div className="hidden sm:flex items-center">
            <button
              onClick={() => setStep('editor')}
              disabled={!isComplete}
              className={`soft-btn-coral text-sm px-8 py-3.5 flex items-center justify-center gap-2 cursor-pointer ${
                !isComplete ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>Proceed to Studio</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal before clearing all photos */}
      <ConfirmModal
        isOpen={showRetakeAllConfirm}
        title="Retake all shots?"
        message="Wait! Your pictures will not be saved. Download them first or they will be gone forever."
        confirmLabel="Yes, Retake All"
        cancelLabel="Keep Photos"
        onConfirm={handleConfirmRetakeAll}
        onCancel={() => setShowRetakeAllConfirm(false)}
      />

      {/* Comparison & Inspection Lightbox Modal */}
      {compareSlot !== null && (() => {
        const activeComparePhoto = photos.find(p => p.slotIndex === compareSlot);
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Inspect Shot ${compareSlot + 1}`}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6 animate-in fade-in duration-200"
            onClick={() => setCompareSlot(null)}
          >
            <div
              className="relative w-full max-w-2xl bg-white dark:bg-stone-900 rounded-t-3xl sm:rounded-2xl border-t sm:border border-stone-200 dark:border-stone-800 p-4 sm:p-6 shadow-2xl flex flex-col items-center max-h-[92dvh] overflow-y-auto"
              style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))' }}
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="w-full flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="bg-theme-primary text-white text-xs font-fredoka font-bold px-2.5 py-0.5 rounded-md">
                    Shot #{compareSlot + 1}
                  </span>
                  {activeComparePhoto && (
                    <span className="text-[11px] text-stone-500 font-sans">
                      {activeComparePhoto.originalWidth} × {activeComparePhoto.originalHeight}px
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setCompareSlot(null)}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                  title="Close inspection"
                  aria-label="Close inspection"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* High-res Image preview with horizontal touch swipe */}
              <div
                onTouchStart={(e) => {
                  swipeStartXRef.current = e.touches[0]?.clientX ?? null;
                }}
                onTouchEnd={(e) => {
                  if (swipeStartXRef.current === null || totalSlotsCount <= 1) return;
                  const endX = e.changedTouches[0]?.clientX ?? swipeStartXRef.current;
                  const delta = endX - swipeStartXRef.current;
                  swipeStartXRef.current = null;
                  if (Math.abs(delta) >= 40) {
                    navigator.vibrate?.(10);
                    setCompareSlot(prev =>
                      prev === null
                        ? 0
                        : delta < 0
                        ? (prev + 1) % totalSlotsCount
                        : (prev - 1 + totalSlotsCount) % totalSlotsCount
                    );
                  }
                }}
                className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-stone-950 flex items-center justify-center select-none"
              >
                {activeComparePhoto ? (
                  <img
                    src={activeComparePhoto.dataUrl}
                    alt={`Shot #${compareSlot + 1}`}
                    className="w-full h-full object-contain pointer-events-none"
                  />
                ) : (
                  <div className="text-stone-500 text-xs">No photo in this slot</div>
                )}
              </div>
              {totalSlotsCount > 1 && (
                <p className="sm:hidden text-[11px] text-stone-400 mt-1.5">
                  Swipe photo left or right to compare shots
                </p>
              )}

              {/* Navigation & actions */}
              <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 mt-3 pt-3 border-t border-stone-100 dark:border-stone-800">
                <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
                  <button
                    onClick={() => setCompareSlot((compareSlot - 1 + totalSlotsCount) % totalSlotsCount)}
                    className="soft-btn-secondary min-h-[42px] text-xs py-1.5 px-3 flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Prev</span>
                  </button>

                  <div className="flex gap-1.5">
                    {slotIndices.map(idx => (
                      <button
                        key={idx}
                        onClick={() => setCompareSlot(idx)}
                        className={`min-w-[36px] min-h-[36px] rounded-lg text-xs font-fredoka font-bold transition-all cursor-pointer flex items-center justify-center ${
                          compareSlot === idx
                            ? 'soft-btn-coral !p-0 !text-white'
                            : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200'
                        }`}
                      >
                        #{idx + 1}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setCompareSlot((compareSlot + 1) % totalSlotsCount)}
                    className="soft-btn-secondary min-h-[42px] text-xs py-1.5 px-3 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <button
                  onClick={() => {
                    const target = compareSlot;
                    setCompareSlot(null);
                    handleRetakeFrame(target);
                  }}
                  className="w-full sm:w-auto min-h-[44px] text-xs py-2 px-4 rounded-xl border border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors flex items-center justify-center gap-1.5 font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retake this shot</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
};
