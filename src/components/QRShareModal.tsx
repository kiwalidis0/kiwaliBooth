import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { X, Copy, Check, Share2, Smartphone, Wifi, CheckCircle2, AlertCircle } from 'lucide-react';
import { startP2PSender, type SenderStatus } from '../utils/p2pTransfer';

interface QRShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string | null;
  fileName?: string;
}

const QRShareModalBody: React.FC<{
  onClose: () => void;
  imageUrl: string | null;
  fileName: string;
}> = ({ onClose, imageUrl, fileName }) => {
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<SenderStatus>('waiting');
  const [statusDetail, setStatusDetail] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const closeSenderRef = useRef<(() => void) | null>(null);

  // Close with Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Start ephemeral P2P WebRTC sender room + generate QR code for it while mounted
  useEffect(() => {
    if (!imageUrl) return;

    let cancelled = false;

    startP2PSender({
      imageDataUrl: imageUrl,
      fileName,
      onStatus: (nextStatus, detail) => {
        if (cancelled) return;
        setStatus(nextStatus);
        setStatusDetail(detail || null);
      },
      onProgress: (pct) => {
        if (!cancelled) setProgress(pct);
      },
    }).then((session) => {
      if (cancelled) {
        session.close();
        return;
      }
      closeSenderRef.current = session.close;
      setShareUrl(session.shareUrl);

      QRCode.toDataURL(session.shareUrl, {
        width: 260,
        margin: 2,
        color: {
          dark: '#1c1917',
          light: '#ffffff',
        },
      })
        .then(url => {
          if (!cancelled) setQrCodeUrl(url);
        })
        .catch(err => console.warn('QR generation error:', err));
    });

    return () => {
      cancelled = true;
      closeSenderRef.current?.();
      closeSenderRef.current = null;
    };
  }, [imageUrl, fileName]);

  const handleCopyImage = async () => {
    if (!imageUrl) return;
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      await navigator.clipboard.write([new ClipboardItem({ [blob.type || 'image/png']: blob })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      if (shareUrl) {
        navigator.clipboard.writeText(shareUrl).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    }
  };

  const handleNativeShare = async () => {
    if (!imageUrl || !navigator.share) return;
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const file = new File([blob], fileName, { type: blob.type || 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'My Kiwalibooth Photo Strip',
        });
      } else if (shareUrl) {
        await navigator.share({
          title: 'Kiwalibooth Photo Strip',
          url: shareUrl,
        });
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        console.warn('Native share failed:', err);
      }
    }
  };

  const hasNativeShare = typeof navigator !== 'undefined' && !!navigator.share;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-share-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full sm:max-w-sm bg-white dark:bg-stone-900 rounded-t-3xl sm:rounded-2xl border-t sm:border border-stone-200 dark:border-stone-800 p-5 sm:p-6 shadow-2xl flex flex-col items-center text-center max-h-[90dvh] overflow-y-auto"
        style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom, 0px))' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close QR share dialog"
          className="absolute top-3.5 right-3.5 w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title */}
        <div className="flex items-center gap-2 mb-1">
          <Smartphone className="w-5 h-5 text-theme-primary" />
          <h3 id="qr-share-title" className="font-fredoka font-semibold text-lg text-black dark:text-white">
            Send to Phone
          </h3>
        </div>
        <p className="text-xs text-stone-500 dark:text-stone-400 mb-4">
          Scan with your phone camera to transfer this photostrip directly (keep this window open).
        </p>

        {/* QR Code Container */}
        <div className="bg-white p-3 rounded-2xl border border-stone-200 dark:border-stone-700 mb-3 flex items-center justify-center relative">
          {qrCodeUrl ? (
            <img src={qrCodeUrl} alt="Scan QR code to receive photostrip" className="w-48 h-48 rounded-lg" />
          ) : (
            <div className="w-48 h-48 flex items-center justify-center text-stone-400 text-xs">
              Preparing transfer QR...
            </div>
          )}
        </div>

        {/* Live P2P Transfer Status */}
        <div className="w-full mb-3.5">
          {status === 'waiting' && (
            <div className="inline-flex items-center gap-1.5 text-[11px] text-stone-600 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 px-3 py-1 rounded-full">
              <Wifi className="w-3.5 h-3.5 text-theme-primary animate-pulse" />
              <span>Waiting for phone to scan…</span>
            </div>
          )}
          {(status === 'connected' || status === 'sending') && (
            <div className="space-y-1.5 px-2">
              <div className="text-[11px] font-medium text-theme-primary">
                Phone connected — sending photostrip ({progress}%)
              </div>
              <div className="w-full h-1.5 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                <div
                  className="h-full bg-theme-primary transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
          {status === 'sent' && (
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Transferred! Another phone can still scan.</span>
            </div>
          )}
          {status === 'error' && (
            <div className="inline-flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-1 rounded-full">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{statusDetail || 'Direct transfer unavailable — use Share or Copy below.'}</span>
            </div>
          )}
        </div>

        {/* Privacy note */}
        <div className="text-[10.5px] text-stone-500 dark:text-stone-400 bg-stone-50 dark:bg-stone-800/60 px-3 py-1.5 rounded-xl mb-4 font-sans leading-snug">
          Encrypted device-to-device WebRTC transfer — zero cloud photo storage. Closes automatically when you dismiss this dialog.
        </div>

        {/* Action Buttons */}
        <div className="w-full flex flex-col gap-2">
          {hasNativeShare && (
            <button
              onClick={handleNativeShare}
              className="w-full min-h-[42px] soft-btn-coral py-2.5 px-4 text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Share / AirDrop</span>
            </button>
          )}

          <button
            onClick={handleCopyImage}
            className="w-full min-h-[42px] soft-btn-secondary py-2 px-4 text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Image</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export const QRShareModal: React.FC<QRShareModalProps> = ({
  isOpen,
  onClose,
  imageUrl,
  fileName = 'kiwalibooth-strip.png',
}) => {
  if (!isOpen) return null;

  return (
    <QRShareModalBody
      key={`${fileName}-${imageUrl?.length || 0}`}
      onClose={onClose}
      imageUrl={imageUrl}
      fileName={fileName}
    />
  );
};
