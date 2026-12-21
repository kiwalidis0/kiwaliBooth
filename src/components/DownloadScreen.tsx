import React, { useRef, useState, useEffect, useCallback, Suspense, lazy } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  Download,
  Copy,
  RotateCcw,
  ArrowLeft,
  Check,
  ShieldCheck,
  Layers,
  Smartphone,
  Film,
  Sparkles,
  Repeat,
  X,
  Share2,
  Printer,
  Image as ImageIcon,
  Frame,
} from 'lucide-react';
import { useBooth } from '../context/useBooth';
import { LAYOUTS } from '../data/layouts';
import { playSuccessChime } from '../utils/audio';
import { ConfirmModal } from './ConfirmModal';
import {
  convertImageFormat,
  generatePrintSheet4x6,
  generateStoryShareCard,
  type ExportImageFormat,
} from '../utils/exportFormats';
import type { LayoutId } from '../types/photobooth';

const QRShareModal = lazy(() =>
  import('./QRShareModal').then(m => ({ default: m.QRShareModal }))
);

gsap.registerPlugin(useGSAP);

type GifSpeedPreset = 'fast' | 'normal' | 'slow';
const GIF_SPEED_DELAYS: Record<GifSpeedPreset, number> = {
  fast: 220,
  normal: 350,
  slow: 560,
};

export const DownloadScreen: React.FC = () => {
  const {
    finalImage,
    finalImages,
    selectedLayoutIds,
    activeStudioLayoutId,
    photos,
    activeTemplate,
    dateStamp,
    isDarkMode,
    isHolidayMode,
    resetBooth,
    setStep,
    registerDownloadHandler,
  } = useBooth();

  const containerRef = useRef<HTMLDivElement>(null);
  const photoStripRef = useRef<HTMLDivElement>(null);
  const hasPlayedRevealRef = useRef<boolean>(false);

  const [copied, setCopied] = useState<boolean>(false);
  const [isSavingDone, setIsSavingDone] = useState<boolean>(false);
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const [showShootAnotherConfirm, setShowShootAnotherConfirm] = useState<boolean>(false);
  const [showQrModal, setShowQrModal] = useState<boolean>(false);
  const [showGifModal, setShowGifModal] = useState<boolean>(false);
  const [isGeneratingGif, setIsGeneratingGif] = useState<boolean>(false);
  const [gifDataUrl, setGifDataUrl] = useState<string | null>(null);
  const gifObjectUrlRef = useRef<string | null>(null);
  const gifBlobRef = useRef<Blob | null>(null);
  const [boomerang, setBoomerang] = useState<boolean>(false);
  const [gifSpeed, setGifSpeed] = useState<GifSpeedPreset>('normal');
  const [gifFramed, setGifFramed] = useState<boolean>(true);
  const [exportFormat, setExportFormat] = useState<ExportImageFormat>('png');
  const [busyExport, setBusyExport] = useState<'story' | 'print' | null>(null);
  const [downloadSuccessToast, setDownloadSuccessToast] = useState<string | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setDownloadSuccessToast(msg);
    toastTimeoutRef.current = setTimeout(() => {
      setDownloadSuccessToast(null);
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  // Active viewing layout if multiple layouts exist
  const [activeViewLayoutId, setActiveViewLayoutId] = useState<LayoutId>(
    activeStudioLayoutId || selectedLayoutIds[0] || 'classic4'
  );

  const activeImage = finalImages[activeViewLayoutId] || finalImage;

  // Close GIF modal with Escape
  useEffect(() => {
    if (!showGifModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGifModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGifModal]);

  // GSAP Eject Reveal Animation — plays ONCE on arrival and respects prefers-reduced-motion
  useGSAP(
    () => {
      if (!photoStripRef.current || !activeImage) return;
      if (hasPlayedRevealRef.current) {
        setIsSavingDone(true);
        return;
      }
      hasPlayedRevealRef.current = true;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion) {
        gsap.set(photoStripRef.current, { y: 0, opacity: 1 });
        setIsSavingDone(true);
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          setIsSavingDone(true);
          playSuccessChime();

          import('canvas-confetti')
            .then(({ default: confetti }) => {
              const colors = isHolidayMode
                ? ['#B91C1C', '#1B4332', '#F59E0B', '#FEF3C7']
                : ['#FF6B81', '#1C1917', '#A855F7', '#F59E0B'];
              confetti({
                particleCount: 50,
                spread: 50,
                origin: { y: 0.6 },
                colors,
              });
            })
            .catch(() => {});
        },
      });

      tl.fromTo(
        photoStripRef.current,
        { y: -180, opacity: 0.9 },
        { y: 0, opacity: 1, duration: 2.0, ease: 'power2.out' }
      );
    },
    { dependencies: [activeImage], scope: containerRef }
  );

  const buildTimestampSlug = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  };

  const triggerLinkDownload = (href: string, filename: string) => {
    const link = document.createElement('a');
    link.download = filename;
    link.href = href;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownload = useCallback(
    async (imgUrl?: string | null, layoutName?: string) => {
      const rawUrl = imgUrl || activeImage;
      if (!rawUrl) return;
      try {
        const finalHref = await convertImageFormat(rawUrl, exportFormat);
        const targetLayoutName = layoutName || LAYOUTS[activeViewLayoutId]?.name || activeViewLayoutId;
        const suffix = targetLayoutName ? `-${targetLayoutName.toLowerCase().replace(/\s+/g, '-')}` : '';
        const ext = exportFormat === 'jpg' ? 'jpg' : 'png';
        triggerLinkDownload(finalHref, `kiwalibooth${suffix}-${buildTimestampSlug()}.${ext}`);
        navigator.vibrate?.(12);
        showToast(`Saved ${ext.toUpperCase()} photostrip to your device!`);
      } catch (err) {
        console.error('Export conversion failed:', err);
        showToast('Could not prepare download. Please try again.');
      }
    },
    [activeImage, activeViewLayoutId, exportFormat, showToast]
  );

  useEffect(() => {
    registerDownloadHandler(() => {
      void handleDownload();
    });
    return () => {
      registerDownloadHandler(null);
    };
  }, [handleDownload, registerDownloadHandler]);

  const canNativeShare =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function';

  const handleDownloadAll = async () => {
    const entries = selectedLayoutIds
      .map(lId => ({
        lId,
        url: finalImages[lId] || (lId === activeViewLayoutId ? finalImage : null),
        name: LAYOUTS[lId]?.name || lId,
      }))
      .filter((e): e is { lId: LayoutId; url: string; name: string } => Boolean(e.url));

    if (entries.length === 0) return;
    const ext = exportFormat === 'jpg' ? 'jpg' : 'png';
    const mime = exportFormat === 'jpg' ? 'image/jpeg' : 'image/png';
    const stamp = buildTimestampSlug();

    // On mobile supporting multi-file Web Share, share all cutouts in one native sheet (avoids iOS download throttling)
    if (canNativeShare) {
      try {
        const files = await Promise.all(
          entries.map(async (entry) => {
            const formatted = await convertImageFormat(entry.url, exportFormat);
            const blob = await (await fetch(formatted)).blob();
            const suffix = entry.name.toLowerCase().replace(/\s+/g, '-');
            return new File([blob], `kiwalibooth-${suffix}-${stamp}.${ext}`, { type: mime });
          })
        );
        if (navigator.canShare({ files })) {
          await navigator.share({ files, title: 'Kiwalibooth Cutouts' });
          navigator.vibrate?.(12);
          showToast(`Ready to save all ${files.length} cutouts!`);
          return;
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    // Desktop fallback: staggered downloads
    for (let idx = 0; idx < entries.length; idx++) {
      const entry = entries[idx];
      const formatted = await convertImageFormat(entry.url, exportFormat);
      const suffix = entry.name.toLowerCase().replace(/\s+/g, '-');
      setTimeout(() => {
        triggerLinkDownload(formatted, `kiwalibooth-${suffix}-${stamp}.${ext}`);
      }, idx * 450);
    }
    showToast(`Saving all ${entries.length} cutouts (${ext.toUpperCase()})...`);
  };

  const handleCopy = async () => {
    if (!activeImage) return;
    try {
      const response = await fetch(activeImage);
      const blob = await response.blob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      void handleDownload();
    }
  };

  const handleNativeShare = async () => {
    if (!activeImage) return;
    try {
      const formatted = await convertImageFormat(activeImage, exportFormat);
      const response = await fetch(formatted);
      const blob = await response.blob();
      const targetLayoutName = LAYOUTS[activeViewLayoutId]?.name || activeViewLayoutId;
      const suffix = targetLayoutName ? `-${targetLayoutName.toLowerCase().replace(/\s+/g, '-')}` : '';
      const ext = exportFormat === 'jpg' ? 'jpg' : 'png';
      const file = new File([blob], `kiwalibooth${suffix}.${ext}`, {
        type: exportFormat === 'jpg' ? 'image/jpeg' : 'image/png',
      });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Kiwalibooth Photostrip',
        });
        navigator.vibrate?.(12);
        showToast('Ready to save or share!');
        return;
      }
      void handleDownload();
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      void handleDownload();
    }
  };

  const handleExportStoryCard = async () => {
    if (!activeImage || busyExport) return;
    setBusyExport('story');
    try {
      const storyUrl = await generateStoryShareCard(activeImage, {
        backdropColor: activeTemplate.backgroundColor,
        accentColor: activeTemplate.accentColor,
        isDark: isDarkMode,
        format: exportFormat,
      });
      const ext = exportFormat === 'jpg' ? 'jpg' : 'png';
      const filename = `kiwalibooth-story-9x16-${buildTimestampSlug()}.${ext}`;

      if (canNativeShare) {
        const blob = await (await fetch(storyUrl)).blob();
        const file = new File([blob], filename, {
          type: exportFormat === 'jpg' ? 'image/jpeg' : 'image/png',
        });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title: 'Kiwalibooth Story Card' });
            navigator.vibrate?.(12);
            showToast('Story card ready to post!');
            return;
          } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') return;
          }
        }
      }

      triggerLinkDownload(storyUrl, filename);
      navigator.vibrate?.(12);
      showToast('9:16 Story Card saved! Ready for IG / TikTok.');
    } catch (err) {
      console.error('Story card export failed:', err);
      showToast('Could not generate Story card.');
    } finally {
      setBusyExport(null);
    }
  };

  const handleExportPrintSheet = async () => {
    if (!activeImage || busyExport) return;
    setBusyExport('print');
    try {
      const printUrl = await generatePrintSheet4x6(activeImage, activeViewLayoutId, exportFormat);
      const ext = exportFormat === 'jpg' ? 'jpg' : 'png';
      const filename = `kiwalibooth-print-4x6-${buildTimestampSlug()}.${ext}`;
      triggerLinkDownload(printUrl, filename);
      navigator.vibrate?.(12);
      showToast(
        activeViewLayoutId === 'single'
          ? '4×6" print-ready sheet saved!'
          : '4×6" 2-up print sheet saved! Print & trim down the center line.'
      );
    } catch (err) {
      console.error('4x6 print sheet export failed:', err);
      showToast('Could not generate 4×6 print sheet.');
    } finally {
      setBusyExport(null);
    }
  };

  // Revoke any allocated GIF object URLs on unmount
  useEffect(() => {
    return () => {
      if (gifObjectUrlRef.current) {
        URL.revokeObjectURL(gifObjectUrlRef.current);
        gifObjectUrlRef.current = null;
      }
    };
  }, []);

  const generateGif = useCallback(
    async (opts: { boomerang: boolean; speed: GifSpeedPreset; framed: boolean }) => {
      if (photos.length === 0) return;
      setIsGeneratingGif(true);
      try {
        const { createAnimatedGif } = await import('../utils/gifEncoder');
        const activeLayoutCfg = LAYOUTS[activeViewLayoutId] || LAYOUTS.classic4;
        const firstSlot = activeLayoutCfg.slots[0];
        const slotAspect = firstSlot ? firstSlot.width / firstSlot.height : 4 / 3;
        const caption =
          (dateStamp.stampEnabled && (dateStamp.stampText || dateStamp.customText)) ||
          (dateStamp.dateEnabled && dateStamp.dateText) ||
          'kiwalibooth';

        const frames = [...photos]
          .sort((a, b) => a.slotIndex - b.slotIndex)
          .map(p => ({
            dataUrl: p.dataUrl,
            filter: p.filter,
            filterIntensity: p.filterIntensity ?? 100,
            adjustments: p.adjustments,
            scale: p.scale,
          }));

        const { blob, objectUrl } = await createAnimatedGif(frames, {
          boomerang: opts.boomerang,
          delay: GIF_SPEED_DELAYS[opts.speed],
          aspectRatio: slotAspect,
          frameStyle: opts.framed
            ? {
                backgroundColor: activeTemplate.backgroundColor,
                borderColor: activeTemplate.borderColor,
                textColor: activeTemplate.theme === 'noir' ? '#F8FAFC' : activeTemplate.textColor,
                caption,
              }
            : null,
        });

        if (gifObjectUrlRef.current) {
          URL.revokeObjectURL(gifObjectUrlRef.current);
        }
        gifObjectUrlRef.current = objectUrl;
        gifBlobRef.current = blob;
        setGifDataUrl(objectUrl);
      } catch (err) {
        console.error('GIF generation failed:', err);
      } finally {
        setIsGeneratingGif(false);
      }
    },
    [photos, activeViewLayoutId, activeTemplate, dateStamp]
  );

  const handleOpenGifModal = () => {
    setShowGifModal(true);
    if (!gifDataUrl && photos.length > 0) {
      void generateGif({ boomerang, speed: gifSpeed, framed: gifFramed });
    }
  };

  const handleDownloadGif = () => {
    if (!gifDataUrl) return;
    triggerLinkDownload(gifDataUrl, `kiwalibooth-animated-${buildTimestampSlug()}.gif`);
    navigator.vibrate?.(12);
    showToast('Animated GIF saved!');
  };

  const handleShareGif = async () => {
    if (!gifBlobRef.current) {
      handleDownloadGif();
      return;
    }
    try {
      const file = new File([gifBlobRef.current], `kiwalibooth-animated.gif`, { type: 'image/gif' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Kiwalibooth Animated GIF' });
        navigator.vibrate?.(12);
        showToast('Animated GIF shared!');
        return;
      }
      handleDownloadGif();
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      handleDownloadGif();
    }
  };

  const handleBackToEditor = () => {
    if (isNavigating) return;
    setIsNavigating(true);
    setStep('editor');
  };

  const handleConfirmShootAnother = () => {
    if (gifObjectUrlRef.current) {
      URL.revokeObjectURL(gifObjectUrlRef.current);
      gifObjectUrlRef.current = null;
    }
    gifBlobRef.current = null;
    setShowShootAnotherConfirm(false);
    resetBooth();
    setStep('layout');
  };

  const activeLayoutName = LAYOUTS[activeViewLayoutId]?.name || activeViewLayoutId;
  const activeFileName = `kiwalibooth-${activeLayoutName.toLowerCase().replace(/\s+/g, '-')}.${exportFormat}`;

  return (
    <>
      {/* Temporary Download Successful Toast Alert */}
      {downloadSuccessToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-6 inset-x-0 z-50 flex justify-center pointer-events-none px-4 animate-in fade-in slide-in-from-top-4 duration-300"
        >
          <div className="bg-stone-900/95 dark:bg-stone-100/95 text-white dark:text-stone-900 px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs sm:text-sm font-fredoka font-semibold border border-white/10 dark:border-black/10 backdrop-blur-md">
            <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 dark:text-emerald-600 flex items-center justify-center flex-shrink-0">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
            <span>{downloadSuccessToast}</span>
          </div>
        </div>
      )}

      <div ref={containerRef} className="py-8 px-4 max-w-lg md:max-w-5xl lg:max-w-6xl mx-auto pb-28 sm:pb-8">
        {/* Mobile Header (Hidden on md+) */}
        <div className="md:hidden flex flex-col items-center mb-6 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-theme-soft/50 text-theme-primary dark:bg-stone-800 text-xs font-semibold mb-3 border border-theme-primary/30">
            <Check className="w-3.5 h-3.5" />
            <span>Photostrip Ready</span>
          </div>

          <h2 className="text-3xl font-fredoka font-semibold text-theme-primary text-center mb-1">
            {selectedLayoutIds.length > 1 ? 'Your cutouts are ready' : 'Your photostrip is ready'}
          </h2>
          <p className="text-xs text-black dark:text-stone-300 text-center mb-4 font-sans">
            Rendered client-side with 0 server uploads. Session kept locally for 24h resume.
          </p>

          {/* Multi-Layout Output Selector on Mobile */}
          {selectedLayoutIds.length > 1 && (
            <div className="mb-2 flex flex-col items-center gap-1.5">
              <span className="text-[11px] font-fredoka font-semibold text-stone-500 dark:text-stone-400">
                Select Output to View:
              </span>
              <div className="p-1 bg-stone-100 dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 flex items-center gap-1 flex-wrap justify-center">
                {selectedLayoutIds.map(layoutId => {
                  const isActive = activeViewLayoutId === layoutId;
                  const cfg = LAYOUTS[layoutId];
                  return (
                    <button
                      key={layoutId}
                      onClick={() => setActiveViewLayoutId(layoutId)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-fredoka font-semibold transition-all cursor-pointer ${
                        isActive
                          ? 'soft-btn-coral !p-1.5 !px-3 !text-white font-bold'
                          : 'text-stone-600 dark:text-stone-300 hover:text-black dark:hover:text-white'
                      }`}
                    >
                      {cfg?.name || layoutId}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Responsive Layout: 2-Column Grid on Desktop, Single Column Stack on Mobile */}
        <div className="w-full flex flex-col items-center md:grid md:grid-cols-12 md:gap-8 lg:gap-12 md:items-start">
          {/* Left Column: Photostrip Dispenser & Canvas Preview */}
          <div className="w-full md:col-span-5 lg:col-span-5 flex flex-col items-center">
            <div className="w-72 sm:w-80 md:w-full md:max-w-[340px] bg-white dark:bg-stone-900 border-2 border-b-0 border-theme-primary/30 rounded-t-2xl relative z-20 px-4 pt-3 pb-2.5 flex flex-col items-center gap-2">
              <div className="w-full flex items-center justify-between">
                <div className="font-fredoka font-bold text-base sm:text-lg text-theme-primary tracking-wide text-left flex-shrink-0">
                  Kiwalibooth
                </div>

                <div className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${isSavingDone ? 'bg-theme-primary' : 'bg-amber-400 animate-pulse'}`} />
                  <span className="text-[10px] font-sans font-medium text-black dark:text-stone-300 tracking-wider">
                    {isSavingDone ? 'READY' : 'PRINTING...'}
                  </span>
                </div>
              </div>

              <div className="w-60 sm:w-64 md:w-full md:max-w-[280px] h-2 bg-stone-950 dark:bg-black rounded-full border border-theme-primary/20" />
            </div>

            <div className="w-full overflow-hidden flex justify-center -mt-1 pt-1 relative z-10">
              <div
                ref={photoStripRef}
                className="w-60 sm:w-64 md:w-full md:max-w-[280px] bg-white dark:bg-stone-900 rounded-b-xl overflow-hidden border border-stone-200 dark:border-stone-800"
              >
                {activeImage ? (
                  <img
                    key={activeViewLayoutId}
                    src={activeImage}
                    alt="Saved Photostrip"
                    className="w-full h-auto object-contain block"
                  />
                ) : (
                  <div className="p-8 text-center text-stone-400 text-xs space-y-3">
                    <p>No rendered strip ready yet.</p>
                    <button
                      type="button"
                      onClick={() => setStep('editor')}
                      className="soft-btn-coral text-xs py-2 px-4 cursor-pointer"
                    >
                      Open Studio to Render
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Desktop Header & All Action Controls */}
          <div className="w-full md:col-span-7 lg:col-span-7 flex flex-col items-center md:items-start mt-6 md:mt-0 bg-transparent md:bg-white md:dark:bg-stone-900 md:border md:border-stone-200 md:dark:border-stone-800 md:rounded-2xl md:p-6 lg:p-8">
            {/* Desktop Header */}
            <div className="hidden md:flex flex-col items-start mb-5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-theme-soft/50 text-theme-primary dark:bg-stone-800 text-xs font-semibold mb-3 border border-theme-primary/30">
                <Check className="w-3.5 h-3.5" />
                <span>Photostrip Ready</span>
              </div>

              <h2 className="text-3xl font-fredoka font-semibold text-theme-primary mb-1">
                {selectedLayoutIds.length > 1 ? 'Your cutouts are ready' : 'Your photostrip is ready'}
              </h2>
              <p className="text-xs text-black dark:text-stone-300 font-sans">
                Rendered client-side with 0 server uploads. Session kept locally for 24h resume.
              </p>
            </div>

            {/* Multi-Layout Selector on Desktop */}
            {selectedLayoutIds.length > 1 && (
              <div className="hidden md:flex flex-col items-start gap-1.5 mb-4 w-full">
                <span className="text-[11px] font-fredoka font-semibold text-stone-500 dark:text-stone-400">
                  Select Output to View:
                </span>
                <div className="p-1 bg-stone-100 dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 flex items-center gap-1 flex-wrap">
                  {selectedLayoutIds.map(layoutId => {
                    const isActive = activeViewLayoutId === layoutId;
                    const cfg = LAYOUTS[layoutId];
                    return (
                      <button
                        key={layoutId}
                        onClick={() => setActiveViewLayoutId(layoutId)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-fredoka font-semibold transition-all cursor-pointer ${
                          isActive
                            ? 'soft-btn-coral !p-1.5 !px-3 !text-white font-bold'
                            : 'text-stone-600 dark:text-stone-300 hover:text-black dark:hover:text-white'
                        }`}
                      >
                        {cfg?.name || layoutId}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Action Controls Stack */}
            <div className="w-full flex flex-col gap-3 max-w-sm md:max-w-none">
              {/* Format selector pill (PNG Lossless vs Compact JPG) */}
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800/70 border border-stone-200/80 dark:border-stone-700/80">
                <span className="text-[11px] font-medium text-stone-600 dark:text-stone-300 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-theme-primary" />
                  <span>File Format</span>
                </span>
                <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-stone-200/70 dark:bg-stone-900">
                  {(
                    [
                      { id: 'png', label: 'PNG · Sharp' },
                      { id: 'jpg', label: 'JPG · Light' },
                    ] as const
                  ).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setExportFormat(opt.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                        exportFormat === opt.id
                          ? 'bg-white dark:bg-stone-800 text-theme-primary shadow-xs'
                          : 'text-stone-600 dark:text-stone-400 hover:text-black dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Native Mobile Share Hero Button when Web Share API is available */}
              {canNativeShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  disabled={!activeImage}
                  className="w-full h-12 soft-btn-coral text-xs sm:text-sm px-5 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share / Save to Photos</span>
                </button>
              )}

              {/* Primary Action Row: Copy & Save side-by-side */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 w-full">
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!activeImage}
                  className="h-12 soft-btn-secondary text-xs sm:text-sm px-3 sm:px-5 flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-stone-500" />
                      <span>Copy</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void handleDownload()}
                  disabled={!activeImage}
                  className={`h-12 text-xs sm:text-sm px-3 sm:px-5 flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                    canNativeShare ? 'soft-btn-secondary font-semibold' : 'soft-btn-coral'
                  }`}
                >
                  <Download className="w-4 h-4" />
                  <span>Save {exportFormat.toUpperCase()}</span>
                </button>
              </div>

              {/* Multi-layout "Save / Share All Cutouts" */}
              {selectedLayoutIds.length > 1 && (
                <button
                  type="button"
                  onClick={() => void handleDownloadAll()}
                  className="w-full h-12 rounded-xl bg-theme-soft/40 dark:bg-stone-800 border border-theme-primary/30 text-theme-primary hover:bg-theme-soft/70 dark:hover:bg-stone-700 text-xs sm:text-sm font-fredoka font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-4 h-4" />
                  <span>
                    {canNativeShare
                      ? `Share All ${selectedLayoutIds.length} Cutouts`
                      : `Download All ${selectedLayoutIds.length} Cutouts`}
                  </span>
                </button>
              )}

              {/* Ready-to-Share & Print Suite: 9:16 Story Card + 4x6 Print Sheet */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 w-full">
                <button
                  type="button"
                  onClick={() => void handleExportStoryCard()}
                  disabled={!activeImage || busyExport !== null}
                  className="h-12 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-xs sm:text-sm font-fredoka font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>{busyExport === 'story' ? 'Creating...' : 'Story 9:16'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleExportPrintSheet()}
                  disabled={!activeImage || busyExport !== null}
                  className="h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-xs sm:text-sm font-fredoka font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <Printer className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {busyExport === 'print'
                      ? 'Building...'
                      : activeViewLayoutId === 'single'
                      ? 'Print 4×6"'
                      : '4×6" 2-Up'}
                  </span>
                </button>
              </div>

              {/* Studio Sharing Row: Animated GIF + Real P2P QR Transfer */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 w-full">
                {photos.length > 1 && (
                  <button
                    type="button"
                    onClick={handleOpenGifModal}
                    className="h-12 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50 text-xs sm:text-sm font-fredoka font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Film className="w-4 h-4 text-purple-500" />
                    <span>Animated GIF</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  disabled={!activeImage}
                  className={`h-12 rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 text-xs sm:text-sm font-fredoka font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                    photos.length <= 1 ? 'col-span-2' : ''
                  }`}
                >
                  <Smartphone className="w-4 h-4 text-theme-primary" />
                  <span className="sm:hidden">Share QR</span>
                  <span className="hidden sm:inline">Send to Phone</span>
                </button>
              </div>

              {/* Secondary Navigation Row: Back to Editor (sm+ only) & Shoot Another */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 w-full">
                <button
                  type="button"
                  onClick={handleBackToEditor}
                  disabled={isNavigating}
                  className="hidden sm:flex h-12 px-3 rounded-xl border border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 text-xs sm:text-sm font-medium items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4 text-stone-500" />
                  <span>Back to Editor</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowShootAnotherConfirm(true)}
                  className="h-12 px-3 rounded-xl border border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4 text-stone-500" />
                  <span>Shoot Another</span>
                </button>
              </div>

              {/* Privacy Guarantee Reassurance */}
              <div className="pt-2 flex items-center justify-center md:justify-start gap-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span>Private: processed client-side, stored only on this device</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal before starting fresh */}
      <ConfirmModal
        isOpen={showShootAnotherConfirm}
        title="Start fresh session?"
        message="Wait! Your pictures will not be saved. Download them first or they will be gone forever."
        confirmLabel="Leave & Start Fresh"
        cancelLabel="Stay in Booth"
        onConfirm={handleConfirmShootAnother}
        onCancel={() => setShowShootAnotherConfirm(false)}
      />

      {/* Styled & Framed Animated GIF Modal (Bottom-sheet on mobile) */}
      {showGifModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gif-modal-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
          onClick={() => setShowGifModal(false)}
        >
          <div
            className="relative w-full sm:max-w-sm bg-white dark:bg-stone-900 rounded-t-3xl sm:rounded-2xl border-t sm:border border-stone-200 dark:border-stone-800 p-5 sm:p-6 shadow-2xl flex flex-col items-center text-center max-h-[90dvh] overflow-y-auto"
            style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom, 0px))' }}
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowGifModal(false)}
              aria-label="Close animated GIF dialog"
              className="absolute top-3.5 right-3.5 w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-1">
              <Film className="w-5 h-5 text-purple-500" />
              <h3 id="gif-modal-title" className="font-fredoka font-semibold text-lg text-black dark:text-white">
                Animated Photostrip GIF
              </h3>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400 mb-4 font-sans">
              Styled with your filters &amp; theme across {photos.length} frames
            </p>

            {/* GIF Preview Screen */}
            <div className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-stone-950 mb-4 flex items-center justify-center border border-stone-200 dark:border-stone-700">
              {isGeneratingGif ? (
                <div className="flex flex-col items-center gap-2 text-stone-400 text-xs">
                  <Sparkles className="w-6 h-6 animate-spin text-purple-400" />
                  <span>Encoding styled GIF...</span>
                </div>
              ) : gifDataUrl ? (
                <img src={gifDataUrl} alt="Animated photobooth GIF" className="w-full h-full object-contain" />
              ) : (
                <span className="text-stone-500 text-xs">No preview available</span>
              )}
            </div>

            {/* Speed selector */}
            <div className="w-full flex items-center justify-between bg-stone-50 dark:bg-stone-800/60 p-2 rounded-xl border border-stone-100 dark:border-stone-800 mb-2">
              <span className="text-xs text-stone-700 dark:text-stone-300 font-medium pl-1">Speed</span>
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'fast', label: 'Fast' },
                    { id: 'normal', label: 'Normal' },
                    { id: 'slow', label: 'Slow' },
                  ] as const
                ).map(spd => (
                  <button
                    key={spd.id}
                    type="button"
                    onClick={() => {
                      setGifSpeed(spd.id);
                      void generateGif({ boomerang, speed: spd.id, framed: gifFramed });
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                      gifSpeed === spd.id
                        ? 'bg-purple-600 text-white'
                        : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-700'
                    }`}
                  >
                    {spd.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Theme Border toggle */}
            <div className="w-full flex items-center justify-between bg-stone-50 dark:bg-stone-800/60 p-2.5 rounded-xl border border-stone-100 dark:border-stone-800 mb-2">
              <span className="text-xs text-stone-700 dark:text-stone-300 font-medium flex items-center gap-1.5">
                <Frame className="w-3.5 h-3.5 text-purple-500" />
                <span>Theme Frame Border</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={gifFramed}
                onClick={() => {
                  const next = !gifFramed;
                  setGifFramed(next);
                  void generateGif({ boomerang, speed: gifSpeed, framed: next });
                }}
                className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                  gifFramed ? 'bg-purple-600' : 'bg-stone-300 dark:bg-stone-600'
                }`}
              >
                <span
                  className={`block w-3.5 h-3.5 bg-white rounded-full transition-transform transform ${
                    gifFramed ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Boomerang ping-pong toggle */}
            <div className="w-full flex items-center justify-between bg-stone-50 dark:bg-stone-800/60 p-2.5 rounded-xl border border-stone-100 dark:border-stone-800 mb-4">
              <span className="text-xs text-stone-700 dark:text-stone-300 font-medium flex items-center gap-1.5">
                <Repeat className="w-3.5 h-3.5 text-purple-500" />
                <span>Boomerang Loop</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={boomerang}
                onClick={() => {
                  const next = !boomerang;
                  setBoomerang(next);
                  void generateGif({ boomerang: next, speed: gifSpeed, framed: gifFramed });
                }}
                className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                  boomerang ? 'bg-purple-600' : 'bg-stone-300 dark:bg-stone-600'
                }`}
              >
                <span
                  className={`block w-3.5 h-3.5 bg-white rounded-full transition-transform transform ${
                    boomerang ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Action buttons: Share GIF on mobile + Save GIF */}
            <div className="w-full flex flex-col gap-2">
              {canNativeShare && (
                <button
                  type="button"
                  onClick={() => void handleShareGif()}
                  disabled={isGeneratingGif || !gifDataUrl}
                  className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-fredoka font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    isGeneratingGif || !gifDataUrl ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share Animated GIF</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDownloadGif}
                disabled={isGeneratingGif || !gifDataUrl}
                className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl font-fredoka font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  canNativeShare
                    ? 'soft-btn-secondary'
                    : 'bg-purple-600 hover:bg-purple-700 text-white'
                } ${isGeneratingGif || !gifDataUrl ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <Download className="w-4 h-4" />
                <span>Save Animated GIF (.gif)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lazy-loaded P2P QR Code Share Modal */}
      {showQrModal && (
        <Suspense fallback={null}>
          <QRShareModal
            isOpen={showQrModal}
            onClose={() => setShowQrModal(false)}
            imageUrl={activeImage}
            fileName={activeFileName}
          />
        </Suspense>
      )}
    </>
  );
};
