import React, { useEffect, useState, useRef } from 'react';
import { Download, Share2, Smartphone, X, Loader2, AlertCircle, Check } from 'lucide-react';
import {
  startP2PReceiver,
  type ReceiverStatus,
  type ReceivedFile,
} from '../utils/p2pTransfer';

interface ReceiveShareOverlayProps {
  roomToken: string;
  onClose: () => void;
}

export const ReceiveShareOverlay: React.FC<ReceiveShareOverlayProps> = ({ roomToken, onClose }) => {
  const [status, setStatus] = useState<ReceiverStatus>('connecting');
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [receivedFile, setReceivedFile] = useState<ReceivedFile | null>(null);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | null = null;

    startP2PReceiver({
      roomToken,
      onStatus: (nextStatus, detail) => {
        if (cancelled) return;
        setStatus(nextStatus);
        if (detail) setErrorDetail(detail);
      },
      onProgress: (pct) => {
        if (!cancelled) setProgress(pct);
      },
      onFile: (file) => {
        if (cancelled) {
          URL.revokeObjectURL(file.objectUrl);
          return;
        }
        if (objectUrlRef.current) {
          URL.revokeObjectURL(objectUrlRef.current);
        }
        objectUrlRef.current = file.objectUrl;
        setReceivedFile(file);
      },
    }).then((handle) => {
      if (cancelled) {
        handle.close();
      } else {
        cleanup = handle.close;
      }
    });

    return () => {
      cancelled = true;
      cleanup?.();
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, [roomToken]);

  const canNativeShare =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function';

  const handleDownload = () => {
    if (!receivedFile) return;
    const link = document.createElement('a');
    link.download = receivedFile.fileName;
    link.href = receivedFile.objectUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleShare = async () => {
    if (!receivedFile) return;
    try {
      const file = new File([receivedFile.blob], receivedFile.fileName, {
        type: receivedFile.mimeType,
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Kiwalibooth Photostrip',
        });
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2500);
        return;
      }
      handleDownload();
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      handleDownload();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Receive Photostrip Transfer"
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
    >
      <div
        className="relative w-full sm:max-w-md bg-white dark:bg-stone-900 rounded-t-3xl sm:rounded-2xl border-t sm:border border-stone-200 dark:border-stone-800 p-5 sm:p-6 shadow-2xl flex flex-col items-center text-center max-h-[92dvh] overflow-y-auto"
        style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close transfer screen"
          className="absolute top-3.5 right-3.5 w-10 h-10 rounded-full flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-1">
          <Smartphone className="w-5 h-5 text-theme-primary" />
          <h3 className="font-fredoka font-semibold text-lg text-black dark:text-white">
            {receivedFile ? 'Your Photostrip Arrived!' : 'Receiving Photostrip'}
          </h3>
        </div>

        {(status === 'connecting' || status === 'receiving') && (
          <div className="w-full py-10 flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 text-theme-primary animate-spin" />
            <p className="text-xs text-stone-600 dark:text-stone-300">
              {status === 'connecting'
                ? 'Connecting to the booth device… Keep the QR dialog open on the sender.'
                : `Receiving image directly (${progress}%)…`}
            </p>
            {status === 'receiving' && (
              <div className="w-full max-w-xs h-2 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                <div
                  className="h-full bg-theme-primary transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}
          </div>
        )}

        {status === 'error' && (
          <div className="w-full py-8 flex flex-col items-center gap-2.5">
            <AlertCircle className="w-8 h-8 text-amber-500" />
            <p className="text-xs text-stone-600 dark:text-stone-300 max-w-xs">
              {errorDetail || 'Could not reach the sending device. Make sure the QR code dialog is still open.'}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 soft-btn-secondary text-xs py-2 px-5 cursor-pointer"
            >
              Open Kiwalibooth Instead
            </button>
          </div>
        )}

        {receivedFile && (
          <div className="w-full flex flex-col items-center mt-3 gap-4">
            <div className="w-56 max-h-[52dvh] rounded-xl overflow-hidden border border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-950 shadow-lg">
              <img
                src={receivedFile.objectUrl}
                alt="Transferred photostrip"
                className="w-full h-auto max-h-[52dvh] object-contain block"
              />
            </div>

            <div className="w-full flex flex-col gap-2">
              {canNativeShare && (
                <button
                  type="button"
                  onClick={handleShare}
                  className="w-full min-h-[46px] soft-btn-coral text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share / Save to Photos</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDownload}
                className={`w-full min-h-[46px] text-sm flex items-center justify-center gap-2 cursor-pointer ${
                  canNativeShare ? 'soft-btn-secondary' : 'soft-btn-coral'
                }`}
              >
                {savedNotice ? <Check className="w-4 h-4 text-emerald-500" /> : <Download className="w-4 h-4" />}
                <span>{savedNotice ? 'Saved!' : 'Download Image'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
