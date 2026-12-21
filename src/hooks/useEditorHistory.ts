import { useState, useEffect, useRef, useCallback } from 'react';
import type {
  CapturedPhoto,
  StickerItem,
  DateStampConfig,
  LayoutPhotoAssignments,
} from '../types/photobooth';

export interface EditorHistorySnapshot {
  photos: CapturedPhoto[];
  stickers: StickerItem[];
  dateStamp: DateStampConfig;
  selectedTemplateId: string;
  layoutPhotoAssignments: LayoutPhotoAssignments;
}

interface UseEditorHistoryOptions {
  current: EditorHistorySnapshot;
  onApply: (snapshot: EditorHistorySnapshot) => void;
  debounceMs?: number;
  maxEntries?: number;
}

function buildSnapshotSignature(snap: EditorHistorySnapshot): string {
  // Fast structural signature excluding raw base64 dataUrl payloads so comparisons stay O(1)
  const photoSig = snap.photos.map(p => ({
    id: p.id,
    slotIndex: p.slotIndex,
    filter: p.filter,
    filterIntensity: p.filterIntensity ?? 100,
    adjustments: p.adjustments,
    x: p.x,
    y: p.y,
    scale: p.scale,
    rotation: p.rotation,
  }));
  const stickerSig = snap.stickers.map(s => ({
    id: s.id,
    emoji: s.emoji,
    hasImg: Boolean(s.imageUrl),
    x: Math.round(s.x),
    y: Math.round(s.y),
    scale: Number(s.scale.toFixed(2)),
    rotation: Math.round(s.rotation),
    flipX: Boolean(s.flipX),
  }));
  return JSON.stringify({
    photoSig,
    stickerSig,
    dateStamp: snap.dateStamp,
    selectedTemplateId: snap.selectedTemplateId,
    layoutPhotoAssignments: snap.layoutPhotoAssignments,
  });
}

function cloneSnapshot(snap: EditorHistorySnapshot): EditorHistorySnapshot {
  return {
    photos: snap.photos.map(p => ({
      ...p,
      adjustments: p.adjustments ? { ...p.adjustments } : undefined,
    })),
    stickers: snap.stickers.map(s => ({ ...s })),
    dateStamp: { ...snap.dateStamp },
    selectedTemplateId: snap.selectedTemplateId,
    layoutPhotoAssignments: Object.fromEntries(
      Object.entries(snap.layoutPhotoAssignments).map(([k, v]) => [k, [...v]])
    ) as LayoutPhotoAssignments,
  };
}

/**
 * Debounced Undo/Redo history stack for the Studio editor.
 * Captures snapshots across photos, stickers, stamps, frames, and slot assignments
 * without flooding the stack during slider drags.
 */
export function useEditorHistory({
  current,
  onApply,
  debounceMs = 280,
  maxEntries = 30,
}: UseEditorHistoryOptions) {
  const [stack, setStack] = useState<EditorHistorySnapshot[]>(() => [cloneSnapshot(current)]);
  const [index, setIndex] = useState<number>(0);

  const lastRecordedSigRef = useRef<string>(buildSnapshotSignature(current));
  const isApplyingRef = useRef<boolean>(false);
  const indexRef = useRef<number>(0);
  const stackRef = useRef<EditorHistorySnapshot[]>(stack);

  useEffect(() => {
    indexRef.current = index;
    stackRef.current = stack;
  }, [index, stack]);

  const currentSig = buildSnapshotSignature(current);

  useEffect(() => {
    if (isApplyingRef.current) {
      isApplyingRef.current = false;
      lastRecordedSigRef.current = currentSig;
      return;
    }

    if (currentSig === lastRecordedSigRef.current) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (isApplyingRef.current) return;
      const nextSnap = cloneSnapshot(current);
      const nextSig = buildSnapshotSignature(nextSnap);
      if (nextSig === lastRecordedSigRef.current) return;

      lastRecordedSigRef.current = nextSig;
      setStack(prev => {
        const sliced = prev.slice(0, indexRef.current + 1);
        const appended = [...sliced, nextSnap];
        const trimmed =
          appended.length > maxEntries
            ? appended.slice(appended.length - maxEntries)
            : appended;
        const nextIdx = trimmed.length - 1;
        indexRef.current = nextIdx;
        setIndex(nextIdx);
        return trimmed;
      });
    }, debounceMs);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSig, debounceMs, maxEntries]);

  const canUndo = index > 0;
  const canRedo = index < stack.length - 1;

  const undo = useCallback(() => {
    const curIdx = indexRef.current;
    if (curIdx <= 0) return;
    const targetIdx = curIdx - 1;
    const target = stackRef.current[targetIdx];
    if (!target) return;

    isApplyingRef.current = true;
    indexRef.current = targetIdx;
    lastRecordedSigRef.current = buildSnapshotSignature(target);
    setIndex(targetIdx);
    onApply(cloneSnapshot(target));
  }, [onApply]);

  const redo = useCallback(() => {
    const curIdx = indexRef.current;
    if (curIdx >= stackRef.current.length - 1) return;
    const targetIdx = curIdx + 1;
    const target = stackRef.current[targetIdx];
    if (!target) return;

    isApplyingRef.current = true;
    indexRef.current = targetIdx;
    lastRecordedSigRef.current = buildSnapshotSignature(target);
    setIndex(targetIdx);
    onApply(cloneSnapshot(target));
  }, [onApply]);

  return {
    canUndo,
    canRedo,
    undo,
    redo,
    historyIndex: index,
    historyLength: stack.length,
  };
}
