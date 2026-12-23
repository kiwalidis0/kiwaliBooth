import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Stage,
  Layer,
  Rect,
  Group,
  Image as KonvaImage,
  Text as KonvaText,
  Transformer,
} from 'react-konva';
import type Konva from 'konva';
import { applyFilterToCanvas } from '../../utils/filters';
import { generateTemplateOverlaySvg } from '../../utils/templateGenerator';
import { getFormattedDate } from '../../utils/date';
import { isSafeImageUrl } from '../../utils/validators';
import type {
  FilterType,
  StickerItem,
  LayoutConfig,
  TemplateConfig,
  CapturedPhoto,
  LayoutPhotoAssignments,
  DateStampConfig,
  PhotoAdjustments,
} from '../../types/photobooth';

function useFilteredImage(
  url: string | undefined,
  filter: FilterType,
  adjustments?: PhotoAdjustments,
  filterIntensity = 100
) {
  const [element, setElement] = useState<HTMLCanvasElement | HTMLImageElement | null>(null);

  useEffect(() => {
    if (!url || !isSafeImageUrl(url)) return;

    let isMounted = true;
    const img = new window.Image();
    if (url.startsWith('https://')) {
      img.crossOrigin = 'Anonymous';
    }
    img.src = url;

    img.onload = () => {
      if (!isMounted) return;
      const hasAdj =
        adjustments &&
        (adjustments.brightness !== 0 ||
          adjustments.contrast !== 0 ||
          adjustments.saturation !== 0 ||
          adjustments.warmth !== 0);
      const hasPreset = filter !== 'normal' && filterIntensity > 0;
      if (!hasPreset && !hasAdj) {
        setElement(img);
      } else {
        const filtered = applyFilterToCanvas(img, filter, adjustments, filterIntensity);
        setElement(filtered);
      }
    };

    img.onerror = () => {
      if (!isMounted) return;
      console.warn('Failed to load image for filter');
    };

    return () => {
      isMounted = false;
    };
  }, [url, filter, adjustments, filterIntensity]);

  return url && isSafeImageUrl(url) ? element : null;
}

function useSimpleImage(url: string | undefined | null) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!url || !isSafeImageUrl(url)) return;

    let isMounted = true;
    const img = new window.Image();
    if (url.startsWith('https://')) {
      img.crossOrigin = 'Anonymous';
    }
    img.src = url;
    img.onload = () => {
      if (isMounted) setImage(img);
    };

    return () => {
      isMounted = false;
    };
  }, [url]);

  return url && isSafeImageUrl(url) ? image : null;
}

interface SlotPhotoProps {
  slot: { id: number; x: number; y: number; width: number; height: number; borderRadius: number };
  photo: {
    dataUrl: string;
    filter: FilterType;
    filterIntensity?: number;
    adjustments?: PhotoAdjustments;
    x: number;
    y: number;
    scale: number;
  };
  isSelected: boolean;
  isExporting: boolean;
  isLocked?: boolean;
  isDragOver?: boolean;
  accentColor: string;
  onSelect: () => void;
  onUpdatePosition: (x: number, y: number) => void;
}

const SlotPhotoItem: React.FC<SlotPhotoProps> = ({
  slot,
  photo,
  isSelected,
  isExporting,
  isLocked = false,
  isDragOver = false,
  accentColor,
  onSelect,
  onUpdatePosition,
}) => {
  const filteredImg = useFilteredImage(
    photo?.dataUrl,
    photo?.filter || 'normal',
    photo?.adjustments,
    photo?.filterIntensity ?? 100
  );

  const rawWidth = (filteredImg as HTMLImageElement)?.naturalWidth || filteredImg?.width || 800;
  const rawHeight = (filteredImg as HTMLImageElement)?.naturalHeight || filteredImg?.height || 600;
  const imgWidth = Math.max(1, rawWidth);
  const imgHeight = Math.max(1, rawHeight);

  // Minimum scale to cover slot
  const scaleCover = Math.max(slot.width / imgWidth, slot.height / imgHeight);
  const currentScaleMultiplier = Math.max(1, photo?.scale || 1);
  const totalScale = scaleCover * currentScaleMultiplier;

  const currentWidth = imgWidth * totalScale;
  const currentHeight = imgHeight * totalScale;

  const baseOffsetX = (currentWidth - slot.width) / 2;
  const baseOffsetY = (currentHeight - slot.height) / 2;

  // Clamping bounds
  const minGroupX = slot.width - currentWidth;
  const maxGroupX = 0;
  const minGroupY = slot.height - currentHeight;
  const maxGroupY = 0;

  const rawGroupX = -baseOffsetX + (photo?.x || 0);
  const rawGroupY = -baseOffsetY + (photo?.y || 0);
  const currentGroupX = Math.min(maxGroupX, Math.max(minGroupX, rawGroupX));
  const currentGroupY = Math.min(maxGroupY, Math.max(minGroupY, rawGroupY));

  return (
    <Group
      x={slot.x}
      y={slot.y}
      onClick={onSelect}
      onTap={onSelect}
      clipFunc={(ctx) => {
        const r = slot.borderRadius || 0;
        const w = slot.width;
        const h = slot.height;
        ctx.beginPath();
        ctx.moveTo(r, 0);
        ctx.lineTo(w - r, 0);
        ctx.quadraticCurveTo(w, 0, w, r);
        ctx.lineTo(w, h - r);
        ctx.quadraticCurveTo(w, h, w - r, h);
        ctx.lineTo(r, h);
        ctx.quadraticCurveTo(0, h, 0, h - r);
        ctx.lineTo(0, r);
        ctx.quadraticCurveTo(0, 0, r, 0);
        ctx.closePath();
      }}
    >
      <Rect width={slot.width} height={slot.height} fill="#F5F5F4" />

      {filteredImg && (
        <KonvaImage
          image={filteredImg}
          x={currentGroupX}
          y={currentGroupY}
          width={currentWidth}
          height={currentHeight}
          draggable={!isLocked}
          dragBoundFunc={(pos) => {
            const clampedAbsX = Math.min(slot.x + maxGroupX, Math.max(slot.x + minGroupX, pos.x));
            const clampedAbsY = Math.min(slot.y + maxGroupY, Math.max(slot.y + minGroupY, pos.y));
            return { x: clampedAbsX, y: clampedAbsY };
          }}
          onDragEnd={(e) => {
            const clampedRelX = Math.min(maxGroupX, Math.max(minGroupX, e.target.x()));
            const clampedRelY = Math.min(maxGroupY, Math.max(minGroupY, e.target.y()));
            e.target.position({ x: clampedRelX, y: clampedRelY });
            const newX = clampedRelX + baseOffsetX;
            const newY = clampedRelY + baseOffsetY;
            onUpdatePosition(newX, newY);
          }}
        />
      )}

      {/* Selected slot border - STRICTLY hidden during export */}
      {!isExporting && isSelected && !isDragOver && (
        <Rect
          width={slot.width}
          height={slot.height}
          stroke={accentColor}
          strokeWidth={3}
          cornerRadius={slot.borderRadius}
          listening={false}
        />
      )}

      {/* Drop Target Highlight Ring when dragging a photo over this slot */}
      {!isExporting && isDragOver && (
        <Rect
          width={slot.width}
          height={slot.height}
          stroke={accentColor}
          strokeWidth={4}
          dash={[10, 6]}
          fill={`${accentColor}38`}
          cornerRadius={slot.borderRadius}
          listening={false}
        />
      )}
    </Group>
  );
};

const KonvaStickerItem: React.FC<{
  sticker: StickerItem;
  posX: number;
  posY: number;
  isSelected: boolean;
  isExporting: boolean;
  accentColor: string;
  onSelect: () => void;
  onUpdate: (updates: Partial<StickerItem>) => void;
}> = ({ sticker, posX, posY, isSelected, isExporting, accentColor, onSelect, onUpdate }) => {
  const customImg = useSimpleImage(sticker.imageUrl);
  const groupRef = useRef<Konva.Group>(null);
  const trRef = useRef<Konva.Transformer>(null);

  useEffect(() => {
    if (isSelected && !isExporting && trRef.current && groupRef.current) {
      trRef.current.nodes([groupRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected, isExporting]);

  const flipScaleX = sticker.flipX ? -1 : 1;

  return (
    <>
      <Group
        ref={groupRef}
        x={posX}
        y={posY}
        rotation={sticker.rotation || 0}
        draggable
        onClick={onSelect}
        onTap={onSelect}
        onDragEnd={(e) => {
          onUpdate({ x: e.target.x(), y: e.target.y() });
        }}
        onTransformEnd={() => {
          const node = groupRef.current;
          if (!node) return;
          const scaleX = Math.abs(node.scaleX());
          node.scaleX(1);
          node.scaleY(1);
          onUpdate({
            x: node.x(),
            y: node.y(),
            scale: Math.max(0.3, Math.min(3.5, sticker.scale * scaleX)),
            rotation: Math.round(node.rotation()),
          });
        }}
      >
        {sticker.imageUrl ? (
          customImg ? (
            <KonvaImage
              image={customImg}
              width={90 * sticker.scale}
              height={90 * sticker.scale}
              offsetX={(90 * sticker.scale) / 2}
              offsetY={(90 * sticker.scale) / 2}
              scaleX={flipScaleX}
            />
          ) : null
        ) : sticker.emoji ? (
          <KonvaText
            text={sticker.emoji}
            fontSize={38 * sticker.scale}
            offsetX={(38 * sticker.scale) / 2}
            offsetY={(38 * sticker.scale) / 2}
            scaleX={flipScaleX}
            align="center"
            verticalAlign="middle"
          />
        ) : null}
      </Group>

      {!isExporting && isSelected && (
        <Transformer
          ref={trRef}
          rotateEnabled={true}
          keepRatio={true}
          rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
          enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
          boundBoxFunc={(oldBox, newBox) => {
            if (Math.abs(newBox.width) < 20 || Math.abs(newBox.height) < 20) {
              return oldBox;
            }
            return newBox;
          }}
          borderStroke={accentColor}
          borderStrokeWidth={2.5}
          borderDash={[4, 4]}
          anchorStroke={accentColor}
          anchorStrokeWidth={2.5}
          anchorFill="#FFFFFF"
          anchorSize={24}
          hitStrokeWidth={16}
          anchorCornerRadius={6}
          rotateAnchorOffset={32}
        />
      )}
    </>
  );
};

export interface PhotostripStageProps {
  layout: LayoutConfig;
  /** When exporting an offscreen secondary layout, pass the active editing layout so sticker coords scale cleanly */
  sourceLayout?: LayoutConfig;
  template: TemplateConfig;
  customOverlayUrl?: string | null;
  photos: CapturedPhoto[];
  layoutPhotoAssignments: LayoutPhotoAssignments;
  dateStamp: DateStampConfig;
  stickers: StickerItem[];
  isExporting: boolean;
  accentColor?: string;
  selectedSlotIndex?: number;
  selectedStickerId?: string | null;
  hoveredSlotId?: number | null;
  onSelectSlot?: (slotId: number) => void;
  onUpdatePhotoPosition?: (photoIndex: number, x: number, y: number) => void;
  onSelectSticker?: (id: string) => void;
  onUpdateSticker?: (id: string, updates: Partial<StickerItem>) => void;
  onDeselectAll?: () => void;
}

export const PhotostripStage = React.forwardRef<Konva.Stage, PhotostripStageProps>(
  (
    {
      layout,
      sourceLayout,
      template,
      customOverlayUrl,
      photos,
      layoutPhotoAssignments,
      dateStamp,
      stickers,
      isExporting,
      accentColor = '#FF6B81',
      selectedSlotIndex,
      selectedStickerId,
      hoveredSlotId,
      onSelectSlot,
      onUpdatePhotoPosition,
      onSelectSticker,
      onUpdateSticker,
      onDeselectAll,
    },
    ref
  ) => {
    const overlaySvgUrl = useMemo(
      () => generateTemplateOverlaySvg(layout, template),
      [layout, template]
    );
    const overlaySvgImage = useSimpleImage(overlaySvgUrl);
    const customOverlayImage = useSimpleImage(customOverlayUrl);

    // Safety lock: lock slot photos while any sticker is active/transforming
    const isPhotoLocked = Boolean(selectedStickerId);

    const stickerScaleX = sourceLayout && sourceLayout.width > 0 ? layout.width / sourceLayout.width : 1;
    const stickerScaleY = sourceLayout && sourceLayout.height > 0 ? layout.height / sourceLayout.height : 1;

    return (
      <Stage
        ref={ref}
        width={layout.width}
        height={layout.height}
        onMouseDown={(e) => {
          if (e.target === e.target.getStage() && onDeselectAll) {
            onDeselectAll();
          }
        }}
        onTouchStart={(e) => {
          if (e.target === e.target.getStage() && onDeselectAll) {
            onDeselectAll();
          }
        }}
      >
        {/* LAYER 1: Background & Photos */}
        <Layer>
          <Rect width={layout.width} height={layout.height} fill={template.backgroundColor} />

          {layout.slots.map((slot) => {
            const assignedPhotoIndex = layoutPhotoAssignments[layout.id]?.[slot.id] ?? slot.id;
            const photo =
              photos.find(p => p.slotIndex === assignedPhotoIndex) ||
              photos[slot.id % (photos.length || 1)] || {
                id: `p-${slot.id}`,
                slotIndex: slot.id,
                dataUrl: '',
                filter: 'normal' as FilterType,
                filterIntensity: 100,
                x: 0,
                y: 0,
                scale: 1,
                rotation: 0,
                originalWidth: 800,
                originalHeight: 600,
              };

            return (
              <SlotPhotoItem
                key={`${layout.id}-slot-${slot.id}`}
                slot={slot}
                photo={photo}
                isSelected={!isExporting && selectedSlotIndex === slot.id}
                isExporting={isExporting}
                isLocked={isPhotoLocked}
                isDragOver={!isExporting && hoveredSlotId === slot.id}
                accentColor={accentColor}
                onSelect={() => onSelectSlot?.(slot.id)}
                onUpdatePosition={(x, y) => onUpdatePhotoPosition?.(assignedPhotoIndex, x, y)}
              />
            );
          })}
        </Layer>

        {/* LAYER 2: Template Overlay Borders, Built-in SVG Artwork & Optional Custom PNG Frame Overlay */}
        <Layer listening={false}>
          {layout.slots.map((slot) => (
            <Rect
              key={`border-${slot.id}`}
              x={slot.x}
              y={slot.y}
              width={slot.width}
              height={slot.height}
              stroke={template.borderColor}
              strokeWidth={1.5}
              cornerRadius={slot.borderRadius}
            />
          ))}

          {overlaySvgImage && (
            <KonvaImage
              image={overlaySvgImage}
              width={layout.width}
              height={layout.height}
            />
          )}

          {customOverlayImage && (
            <KonvaImage
              image={customOverlayImage}
              width={layout.width}
              height={layout.height}
            />
          )}
        </Layer>

        {/* LAYER 3: Elevated Date & Memory Stamp (Stacked) & Draggable Rotatable Stickers */}
        <Layer>
          {dateStamp.enabled &&
            (() => {
              const hasStamp =
                (dateStamp.stampEnabled ?? false) && Boolean(dateStamp.stampText || dateStamp.customText);
              const hasDate = (dateStamp.dateEnabled ?? true) && Boolean(dateStamp.dateText);
              const layoutScale = layout.width > 600 ? 1.15 : 1;
              const stampFontSize = Math.round(
                (dateStamp.stampFontSize || dateStamp.fontSize || 26) * layoutScale
              );
              const dateFontSize = Math.round((dateStamp.dateFontSize || 16) * layoutScale);
              const stampTextVal = (dateStamp.stampText || dateStamp.customText || '').trim();
              const dateTextVal = (dateStamp.dateText || getFormattedDate(dateStamp.format)).trim();

              if (!hasStamp && !hasDate) return null;

              const lastSlot = layout.slots[layout.slots.length - 1];
              const slotBottom = lastSlot ? lastSlot.y + lastSlot.height : layout.height - 180;
              const watermarkClearance = 48;
              const usableChinTop = slotBottom + 14;
              const usableChinHeight = Math.max(40, layout.height - watermarkClearance - usableChinTop);
              const horizontalInset = template.category === 'holiday' ? 92 : 24;
              const textWidth = layout.width - horizontalInset * 2;

              if (hasStamp && hasDate) {
                const gap = Math.max(8, Math.round(usableChinHeight * 0.08));
                const totalBlockHeight = stampFontSize + gap + dateFontSize;
                const startY = usableChinTop + Math.max(0, (usableChinHeight - totalBlockHeight) / 2);
                const dateY = startY + stampFontSize + gap;
                return (
                  <Group>
                    <KonvaText
                      x={horizontalInset}
                      y={startY}
                      width={textWidth}
                      text={stampTextVal}
                      fontFamily={dateStamp.font}
                      fontSize={stampFontSize}
                      fontStyle="bold"
                      fill={dateStamp.color}
                      align="center"
                      letterSpacing={1.2}
                    />
                    <KonvaText
                      x={horizontalInset}
                      y={dateY}
                      width={textWidth}
                      text={dateTextVal}
                      fontFamily="monospace"
                      fontSize={dateFontSize}
                      fontStyle="normal"
                      fill={dateStamp.color}
                      opacity={0.85}
                      align="center"
                      letterSpacing={1.8}
                    />
                  </Group>
                );
              }

              if (hasStamp) {
                const stampY = usableChinTop + Math.max(0, (usableChinHeight - stampFontSize) / 2);
                return (
                  <KonvaText
                    x={horizontalInset}
                    y={stampY}
                    width={textWidth}
                    text={stampTextVal}
                    fontFamily={dateStamp.font}
                    fontSize={stampFontSize}
                    fontStyle="bold"
                    fill={dateStamp.color}
                    align="center"
                    letterSpacing={1.2}
                  />
                );
              }

              const dateY = usableChinTop + Math.max(0, (usableChinHeight - dateFontSize) / 2);
              return (
                <KonvaText
                  x={horizontalInset}
                  y={dateY}
                  width={textWidth}
                  text={dateTextVal}
                  fontFamily="monospace"
                  fontSize={dateFontSize}
                  fontStyle="normal"
                  fill={dateStamp.color}
                  align="center"
                  letterSpacing={1.8}
                />
              );
            })()}

          {stickers.map((sticker) => (
            <KonvaStickerItem
              key={sticker.id}
              sticker={sticker}
              posX={sticker.x * stickerScaleX}
              posY={sticker.y * stickerScaleY}
              isSelected={!isExporting && selectedStickerId === sticker.id}
              isExporting={isExporting}
              accentColor={accentColor}
              onSelect={() => onSelectSticker?.(sticker.id)}
              onUpdate={(updates) => onUpdateSticker?.(sticker.id, updates)}
            />
          ))}
        </Layer>
      </Stage>
    );
  }
);
PhotostripStage.displayName = 'PhotostripStage';
