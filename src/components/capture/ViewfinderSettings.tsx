import React, { useRef, useEffect } from 'react';
import {
  Settings2,
  FlipHorizontal,
  RefreshCw,
  Smartphone,
  RectangleHorizontal,
  Grid3X3,
  X,
  Volume2,
  VolumeX,
  MoonStar,
  Flashlight,
  Ghost,
  Zap,
  Crop,
} from 'lucide-react';
import type { CameraFacingMode } from '../../types/photobooth';

export type FrontFlashMode = 'off' | 'auto' | 'on';

interface ViewfinderSettingsProps {
  isMirrored: boolean;
  onToggleMirror: () => void;
  cameraFacingMode: CameraFacingMode;
  onFlipCamera: () => void;
  isLandscape: boolean;
  onToggleOrientation: () => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  showCropGuide?: boolean;
  onToggleCropGuide?: () => void;
  showPoseGhost?: boolean;
  hasPoseGhostSource?: boolean;
  onTogglePoseGhost?: () => void;
  frontFlashMode?: FrontFlashMode;
  onCycleFrontFlash?: () => void;
  isMuted?: boolean;
  onToggleMute?: () => void;
  boostEnabled?: boolean;
  onToggleBoost?: () => void;
  hasTorch?: boolean;
  torchOn?: boolean;
  onToggleTorch?: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  placement?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
  hideOrientationToggle?: boolean;
}

/**
 * Collapsed viewfinder settings — single gear button that opens
 * a comfortable labeled menu (Mirror / Front-Back / Wide Frame / Crop Guide / Pose Ghost / Screen Flash / Grid / Boost / Audio).
 */
export const ViewfinderSettings: React.FC<ViewfinderSettingsProps> = ({
  isMirrored,
  onToggleMirror,
  cameraFacingMode,
  onFlipCamera,
  isLandscape,
  onToggleOrientation,
  showGrid,
  onToggleGrid,
  showCropGuide,
  onToggleCropGuide,
  showPoseGhost,
  hasPoseGhostSource,
  onTogglePoseGhost,
  frontFlashMode,
  onCycleFrontFlash,
  isMuted,
  onToggleMute,
  boostEnabled,
  onToggleBoost,
  hasTorch,
  torchOn,
  onToggleTorch,
  open,
  onOpenChange,
  placement = 'top-right',
  hideOrientationToggle = false,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        onOpenChange(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onOpenChange]);

  const buzz = () => navigator.vibrate?.(10);

  const rows = [
    {
      id: 'mirror',
      icon: <FlipHorizontal className="w-4 h-4" />,
      label: 'Mirror',
      hint: isMirrored ? 'On' : 'Off',
      active: isMirrored,
      action: onToggleMirror,
    },
    {
      id: 'flip',
      icon: <RefreshCw className="w-4 h-4" />,
      label: cameraFacingMode === 'user' ? 'Back camera' : 'Front camera',
      hint: cameraFacingMode === 'user' ? 'Front' : 'Back',
      active: false,
      action: onFlipCamera,
    },
    ...(!hideOrientationToggle
      ? [
          {
            id: 'orient',
            icon: isLandscape ? (
              <RectangleHorizontal className="w-4 h-4" />
            ) : (
              <Smartphone className="w-4 h-4" />
            ),
            label: 'Wide frame',
            hint: isLandscape ? 'On' : 'Off',
            active: isLandscape,
            action: onToggleOrientation,
          },
        ]
      : []),
    ...(onToggleCropGuide
      ? [
          {
            id: 'crop-guide',
            icon: <Crop className="w-4 h-4" />,
            label: 'Slot crop guide',
            hint: showCropGuide ? 'On' : 'Off',
            active: Boolean(showCropGuide),
            action: onToggleCropGuide,
          },
        ]
      : []),
    {
      id: 'grid',
      icon: <Grid3X3 className="w-4 h-4" />,
      label: 'Grid',
      hint: showGrid ? 'On' : 'Off',
      active: showGrid,
      action: onToggleGrid,
    },
    ...(hasPoseGhostSource && onTogglePoseGhost
      ? [
          {
            id: 'pose-ghost',
            icon: <Ghost className="w-4 h-4" />,
            label: 'Pose ghost',
            hint: showPoseGhost ? 'On' : 'Off',
            active: Boolean(showPoseGhost),
            action: onTogglePoseGhost,
          },
        ]
      : []),
    ...(cameraFacingMode === 'user' && onCycleFrontFlash
      ? [
          {
            id: 'front-flash',
            icon: <Zap className="w-4 h-4" />,
            label: 'Screen flash',
            hint:
              frontFlashMode === 'on'
                ? 'On'
                : frontFlashMode === 'auto'
                ? 'Auto'
                : 'Off',
            active: frontFlashMode === 'on' || frontFlashMode === 'auto',
            action: onCycleFrontFlash,
          },
        ]
      : []),
    ...(onToggleBoost
      ? [
          {
            id: 'boost',
            icon: <MoonStar className="w-4 h-4" />,
            label: 'Low-light boost',
            hint: boostEnabled ? 'On' : 'Off',
            active: Boolean(boostEnabled),
            action: onToggleBoost,
          },
        ]
      : []),
    ...(hasTorch && onToggleTorch
      ? [
          {
            id: 'torch',
            icon: <Flashlight className="w-4 h-4" />,
            label: 'Flashlight',
            hint: torchOn ? 'On' : 'Off',
            active: Boolean(torchOn),
            action: onToggleTorch,
          },
        ]
      : []),
    ...(onToggleMute
      ? [
          {
            id: 'sound',
            icon: isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />,
            label: 'Shutter audio',
            hint: isMuted ? 'Muted' : 'On',
            active: !isMuted,
            action: onToggleMute,
          },
        ]
      : []),
  ];

  return (
    <div ref={rootRef} className="relative">
      <button
        onClick={() => {
          onOpenChange(!open);
          buzz();
        }}
        aria-expanded={open}
        aria-label="Viewfinder settings"
        title="Viewfinder settings"
        className={[
          'w-11 h-11 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border transition-all cursor-pointer select-none active:scale-95',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
          open
            ? 'bg-theme-primary text-white border-theme-primary'
            : 'bg-white/10 text-white/90 border-white/15 hover:bg-white/15 hover:text-white',
        ].join(' ')}
      >
        {open ? <X className="w-4 h-4" /> : <Settings2 className="w-4 h-4" />}
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute w-60 sm:w-64 rounded-2xl border border-white/20 bg-black/90 backdrop-blur-xl p-1.5 space-y-1 max-h-[85svh] overflow-y-auto z-50 ${
            placement === 'bottom-left'
              ? 'left-0 bottom-11'
              : placement === 'bottom-right'
              ? 'right-0 bottom-11'
              : placement === 'top-left'
              ? 'left-0 top-11'
              : 'right-0 top-11'
          }`}
        >
          {rows.map(row => (
            <button
              key={row.id}
              role="menuitemcheckbox"
              aria-checked={row.active}
              onClick={() => {
                row.action();
                buzz();
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left text-white/90 hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <span
                className={[
                  'w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors',
                  row.active ? 'bg-theme-primary text-white' : 'bg-white/10 text-white/80',
                ].join(' ')}
              >
                {row.icon}
              </span>
              <span className="flex-1 min-w-0 block text-xs font-semibold leading-tight truncate">
                {row.label}{' '}
                <span className="font-normal text-white/50">· {row.hint}</span>
              </span>
              <span
                className={[
                  'relative w-7 h-4 rounded-full transition-colors shrink-0',
                  row.active ? 'bg-theme-primary' : 'bg-white/20',
                ].join(' ')}
              >
                <span
                  className={[
                    'absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all',
                    row.active ? 'left-3.5' : 'left-0.5',
                  ].join(' ')}
                />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
