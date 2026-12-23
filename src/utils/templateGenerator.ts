import type { LayoutConfig, TemplateConfig } from '../types/photobooth';
import { isValidHexColor } from './validators';
import { renderHolidayAnimalFrame } from './holidayAnimalFrames';

/**
 * Builds an SVG <mask> that exposes the entire paper strip EXCEPT the photo slots,
 * used for background paper patterns/textures that stay strictly behind the frame window.
 * Bold foreground purikura props are drawn OUTSIDE this mask so they intentionally overlap photo edges.
 */
function buildPaperMask(layout: LayoutConfig, maskId: string): string {
  const { width, height, slots } = layout;
  const cutouts = slots
    .map(
      (slot) =>
        `<rect x="${slot.x}" y="${slot.y}" width="${slot.width}" height="${slot.height}" rx="${slot.borderRadius}" ry="${slot.borderRadius}" fill="black" />`
    )
    .join('');

  return `
    <mask id="${maskId}">
      <rect x="0" y="0" width="${width}" height="${height}" fill="white" />
      ${cutouts}
    </mask>
  `;
}

function getSlotGapMidpoints(layout: LayoutConfig): number[] {
  const midpoints: number[] = [];
  for (let i = 0; i < layout.slots.length - 1; i++) {
    const current = layout.slots[i];
    const next = layout.slots[i + 1];
    midpoints.push((current.y + current.height + next.y) / 2);
  }
  return midpoints;
}

/**
 * Bold retro purikura 4-point sparkle with crisp dark outline.
 */
function drawPurikuraSparkle(cx: number, cy: number, r: number, fill: string, stroke: string): string {
  return `
    <path
      d="M ${cx} ${cy - r} Q ${cx} ${cy} ${cx + r} ${cy} Q ${cx} ${cy} ${cx} ${cy + r} Q ${cx} ${cy} ${cx - r} ${cy} Q ${cx} ${cy} ${cx} ${cy - r} Z"
      fill="${fill}"
      stroke="${stroke}"
      stroke-width="3"
      stroke-linejoin="round"
    />
  `;
}

/**
 * Bold snow-capped illustrated Christmas tree with chunky outlines & glowing ornaments.
 */
function drawChunkyPineTree(
  cx: number,
  baseY: number,
  scale: number,
  pineFill: string,
  outline: string,
  withOrnaments: boolean
): string {
  const ornaments = withOrnaments
    ? `
      <circle cx="-16" cy="-36" r="6.5" fill="#EF4444" stroke="${outline}" stroke-width="2.4" />
      <circle cx="-18" cy="-38" r="2" fill="#FFFFFF" />
      <circle cx="17" cy="-24" r="6.5" fill="#FBBF24" stroke="${outline}" stroke-width="2.4" />
      <circle cx="15" cy="-26" r="2" fill="#FFFFFF" />
      <circle cx="6" cy="-58" r="5.5" fill="#EF4444" stroke="${outline}" stroke-width="2.4" />
      <circle cx="-18" cy="-14" r="5.5" fill="#38BDF8" stroke="${outline}" stroke-width="2.4" />
      <circle cx="22" cy="-8" r="5.5" fill="#F472B6" stroke="${outline}" stroke-width="2.4" />
      <!-- Big gold topper star -->
      <path d="M 0 -114 L 5 -99 L 20 -99 L 8 -90 L 13 -75 L 0 -84 L -13 -75 L -8 -90 L -20 -99 L -5 -99 Z" fill="#FDE047" stroke="${outline}" stroke-width="2.8" stroke-linejoin="round" />
    `
    : '';

  return `
    <g transform="translate(${cx.toFixed(1)}, ${baseY.toFixed(1)}) scale(${scale})">
      <!-- Trunk -->
      <rect x="-10" y="-12" width="20" height="18" rx="4" fill="#92400E" stroke="${outline}" stroke-width="3.4" />
      <!-- Bottom tier -->
      <path d="M 0 -48 L -48 2 Q -22 -6 0 -1 Q 22 -6 48 2 Z" fill="${pineFill}" stroke="${outline}" stroke-width="3.6" stroke-linejoin="round" />
      <!-- Middle tier -->
      <path d="M 0 -74 L -38 -26 Q -16 -34 0 -29 Q 16 -34 38 -26 Z" fill="${pineFill}" stroke="${outline}" stroke-width="3.6" stroke-linejoin="round" />
      <!-- Top tier -->
      <path d="M 0 -98 L -28 -54 Q -12 -60 0 -56 Q 12 -60 28 -54 Z" fill="${pineFill}" stroke="${outline}" stroke-width="3.6" stroke-linejoin="round" />
      <!-- Chunky snow caps -->
      <path d="M 0 -98 L -17 -70 Q -8 -63 0 -69 Q 8 -63 17 -70 Z" fill="#FFFFFF" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round" />
      <path d="M -31 -40 Q -21 -32 -13 -40 L -22 -50 Z" fill="#FFFFFF" />
      <path d="M 31 -40 Q 21 -32 13 -40 L 22 -50 Z" fill="#FFFFFF" />
      ${ornaments}
    </g>
  `;
}

/**
 * Bold holly leaf & red berries cluster.
 */
function drawChunkyHolly(cx: number, cy: number, scale: number, rotateDeg: number): string {
  return `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rotateDeg}) scale(${scale})">
      <path d="M 0 0 C -16 -20 -38 -18 -46 -4 C -34 5 -38 16 -26 24 C -14 16 -6 16 0 7 Z" fill="#16A34A" stroke="#14532D" stroke-width="3.4" stroke-linejoin="round" />
      <path d="M 0 0 C 16 -20 38 -18 46 -4 C 34 5 38 16 26 24 C 14 16 6 16 0 7 Z" fill="#15803D" stroke="#14532D" stroke-width="3.4" stroke-linejoin="round" />
      <circle cx="0" cy="-2" r="9.5" fill="#EF4444" stroke="#7F1D1D" stroke-width="3" />
      <circle cx="-9.5" cy="9" r="8.5" fill="#DC2626" stroke="#7F1D1D" stroke-width="3" />
      <circle cx="9.5" cy="9" r="8.5" fill="#EF4444" stroke="#7F1D1D" stroke-width="3" />
      <circle cx="-2.5" cy="-5" r="2.8" fill="#FFFFFF" />
      <circle cx="7" cy="6" r="2.4" fill="#FFFFFF" />
    </g>
  `;
}

/**
 * Creates a clean SVG overlay data URL for built-in template decorations.
 * Holiday templates feature bold, oversized retro purikura foreground props
 * that playfully overlap photo edges and corners while keeping faces & chin text clear.
 */
export function generateTemplateOverlaySvg(layout: LayoutConfig, template: TemplateConfig): string {
  const { width, height, slots } = layout;
  const firstSlot = slots[0];
  const lastSlot = slots[slots.length - 1];
  const middleSlots = slots.length > 2 ? slots.slice(1, -1) : [];
  const gapMidpoints = getSlotGapMidpoints(layout);

  let brandColor = '#1C1917';
  if (template.theme === 'noir') {
    brandColor = '#94A3B8';
  } else if (template.theme === 'pastel') {
    brandColor = '#A855F7';
  } else if (template.theme === 'filmstrip') {
    brandColor = '#F59E0B';
  } else if (template.theme === 'polaroid') {
    brandColor = '#78716C';
  } else if (template.theme === 'doodles') {
    brandColor = '#F472B6';
  } else if (template.theme === 'retro90') {
    brandColor = '#C45E3D';
  } else if (template.theme === 'holiday-pine') {
    brandColor = '#14532D';
  } else if (template.theme === 'holiday-crimson') {
    brandColor = '#FDE68A';
  } else if (template.theme === 'holiday-frost') {
    brandColor = '#1E3A5F';
  } else if (template.theme === 'holiday-candycane') {
    brandColor = '#991B1B';
  } else if (template.theme === 'nye-midnight') {
    brandColor = '#FDE047';
  } else if (template.theme === 'nye-champagne') {
    brandColor = '#854D0E';
  } else if (template.theme === 'custom') {
    const customAccent = template.accentColor || template.textColor;
    brandColor = isValidHexColor(customAccent) ? customAccent : '#1C1917';
  }

  if (!isValidHexColor(brandColor)) {
    brandColor = '#1C1917';
  }

  let defs = '';
  let themeExtras = '';

  const animalFrame = renderHolidayAnimalFrame(template.theme, layout);
  if (animalFrame) {
    defs = animalFrame.defs;
    themeExtras = animalFrame.extras;
    brandColor = animalFrame.brandColor;
  } else if (template.theme === 'filmstrip') {
    const sprocketWidth = 14;
    const sprocketHeight = 22;
    const sprocketStep = 42;
    const leftMargin = 12;
    const rightMargin = width - leftMargin - sprocketWidth;

    const count = Math.floor((height - 30) / sprocketStep);
    let sprocketsSvg = '';

    for (let i = 0; i < count; i++) {
      const sy = 24 + i * sprocketStep;
      sprocketsSvg += `<rect x="${leftMargin}" y="${sy}" width="${sprocketWidth}" height="${sprocketHeight}" rx="4" fill="#2A2A32" />`;
      sprocketsSvg += `<rect x="${rightMargin}" y="${sy}" width="${sprocketWidth}" height="${sprocketHeight}" rx="4" fill="#2A2A32" />`;
    }

    themeExtras = `
      <g id="sprockets">
        ${sprocketsSvg}
        <text x="32" y="16" font-family="monospace" font-size="10" fill="#F59E0B" font-weight="bold" opacity="0.8">&gt; 24A</text>
        <text x="${width - 90}" y="16" font-family="monospace" font-size="10" fill="#F59E0B" font-weight="bold" opacity="0.8">K-400 - ISO400</text>
        <text x="32" y="${height - 8}" font-family="monospace" font-size="10" fill="#F59E0B" font-weight="bold" opacity="0.8">SAFETY FILM</text>
        <text x="${width - 70}" y="${height - 8}" font-family="monospace" font-size="10" fill="#F59E0B" font-weight="bold" opacity="0.8">25 &gt;&gt;</text>
      </g>
    `;
  } else if (template.theme === 'doodles') {
    themeExtras = `
      <g id="doodles" fill="#F472B6" opacity="0.75">
        <path d="M 28 20 Q 32 28 40 28 Q 32 28 28 36 Q 24 28 16 28 Q 24 28 28 20 Z" />
        <path d="M ${width - 32} 24 Q ${width - 28} 32 ${width - 20} 32 Q ${width - 28} 32 ${width - 32} 40 Q ${width - 36} 32 ${width - 44} 32 Q ${width - 36} 32 ${width - 32} 24 Z" />
        <circle cx="48" cy="22" r="3" />
        <circle cx="${width - 50}" cy="38" r="3" />
      </g>
    `;
  } else if (template.theme === 'holiday-pine') {
    // ─────────────────────────────────────────────────────────────────────────
    // 1. NORDIC PINE — Bold Lush Pine Forest, Giant Hanging Baubles & Fairy Lights
    // ─────────────────────────────────────────────────────────────────────────
    defs = `
      ${buildPaperMask(layout, 'mask-pine')}
      <pattern id="pine-grid" width="26" height="26" patternUnits="userSpaceOnUse">
        <circle cx="13" cy="13" r="2.2" fill="#15803D" opacity="0.16" />
      </pattern>
    `;

    const topY = firstSlot ? firstSlot.y : 56;
    const topLeftX = firstSlot ? firstSlot.x : 50;
    const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
    const botBaseY = lastSlot ? lastSlot.y + lastSlot.height + 24 : height - 110;
    const botLeftX = lastSlot ? lastSlot.x : 50;
    const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;

    const topGarlandOverlap = `
      <g id="pine-top-foreground">
        <!-- Deep lush evergreen garland draping boldly 52px into top edge of photo 1 -->
        <path
          d="M 0 ${topY + 34} Q ${width * 0.22} ${topY + 66} ${width * 0.5} ${topY + 26} Q ${width * 0.78} ${topY + 66} ${width} ${topY + 34} L ${width} 0 L 0 0 Z"
          fill="#15803D"
          stroke="#14532D"
          stroke-width="4.5"
          stroke-linejoin="round"
        />
        <path
          d="M 16 ${topY + 18} Q ${width * 0.22} ${topY + 50} ${width * 0.5} ${topY + 12} Q ${width * 0.78} ${topY + 50} ${width - 16} ${topY + 18}"
          fill="none"
          stroke="#4ADE80"
          stroke-width="4"
          stroke-dasharray="14 12"
          stroke-linecap="round"
          opacity="0.75"
        />
        <!-- Bold fairy light cord + glowing oversized bulbs -->
        <path d="M 12 ${topY + 16} Q ${width * 0.25} ${topY + 58} ${width * 0.5} ${topY + 24} Q ${width * 0.75} ${topY + 58} ${width - 12} ${topY + 16}" fill="none" stroke="#14532D" stroke-width="3.2" />
        <circle cx="${width * 0.17}" cy="${topY + 40}" r="11" fill="#FDE047" stroke="#78350F" stroke-width="3" />
        <circle cx="${width * 0.17 - 3}" cy="${topY + 37}" r="3" fill="#FFFFFF" />
        <circle cx="${width * 0.34}" cy="${topY + 43}" r="11" fill="#EF4444" stroke="#7F1D1D" stroke-width="3" />
        <circle cx="${width * 0.34 - 3}" cy="${topY + 40}" r="3" fill="#FFFFFF" />
        <circle cx="${width * 0.66}" cy="${topY + 43}" r="11" fill="#38BDF8" stroke="#0C4A6E" stroke-width="3" />
        <circle cx="${width * 0.66 - 3}" cy="${topY + 40}" r="3" fill="#FFFFFF" />
        <circle cx="${width * 0.83}" cy="${topY + 40}" r="11" fill="#FDE047" stroke="#78350F" stroke-width="3" />
        <circle cx="${width * 0.83 - 3}" cy="${topY + 37}" r="3" fill="#FFFFFF" />

        <!-- Giant glossy baubles dangling deep into top corners of photo 1 -->
        <line x1="${topLeftX + 44}" y1="${topY + 36}" x2="${topLeftX + 44}" y2="${topY + 86}" stroke="#B45309" stroke-width="3.2" />
        <rect x="${topLeftX + 34}" y="${topY + 78}" width="20" height="12" rx="3" fill="#FBBF24" stroke="#78350F" stroke-width="2.6" />
        <circle cx="${topLeftX + 44}" cy="${topY + 114}" r="30" fill="#DC2626" stroke="#7F1D1D" stroke-width="4" />
        <path d="M ${topLeftX + 16} ${topY + 112} Q ${topLeftX + 44} ${topY + 128} ${topLeftX + 72} ${topY + 112}" fill="none" stroke="#FDE047" stroke-width="5" />
        <circle cx="${topLeftX + 33}" cy="${topY + 102}" r="7" fill="#FFFFFF" opacity="0.9" />

        <line x1="${topRightX - 44}" y1="${topY + 36}" x2="${topRightX - 44}" y2="${topY + 74}" stroke="#B45309" stroke-width="3.2" />
        <rect x="${topRightX - 54}" y="${topY + 66}" width="20" height="12" rx="3" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.6" />
        <circle cx="${topRightX - 44}" cy="${topY + 100}" r="26" fill="#FBBF24" stroke="#78350F" stroke-width="4" />
        <circle cx="${topRightX - 53}" cy="${topY + 90}" r="6" fill="#FFFFFF" opacity="0.9" />
        ${drawChunkyHolly(width / 2, topY + 22, 1.35, 0)}
      </g>
    `;

    // Bold holly clusters bridging between every photo slot
    const gapBridges = gapMidpoints
      .map(
        (gy, idx) => `
        ${drawChunkyHolly(idx % 2 === 0 ? topLeftX + 26 : topRightX - 26, gy, 1.05, idx % 2 === 0 ? -16 : 16)}
        ${drawPurikuraSparkle(idx % 2 === 0 ? topRightX - 24 : topLeftX + 24, gy, 20, '#FDE047', '#78350F')}
      `
      )
      .join('');

    const middleTouches = middleSlots
      .map((slot, idx) =>
        idx % 2 === 0
          ? drawPurikuraSparkle(slot.x + 20, slot.y + slot.height - 24, 18, '#FBBF24', '#78350F')
          : drawPurikuraSparkle(slot.x + slot.width - 20, slot.y + slot.height - 24, 18, '#FBBF24', '#78350F')
      )
      .join('');

    // GIANT layered snowy pine forest rising boldly ~150px over bottom-left & bottom-right of last photo
    const bottomTreesOverlap = `
      <g id="pine-bottom-trees">
        ${drawChunkyPineTree(botLeftX + 106, botBaseY - 4, 1.12, '#166534', '#14532D', false)}
        ${drawChunkyPineTree(botLeftX + 36, botBaseY + 10, 1.52, '#15803D', '#14532D', true)}
        ${drawChunkyPineTree(botRightX - 106, botBaseY - 4, 1.12, '#166534', '#14532D', false)}
        ${drawChunkyPineTree(botRightX - 36, botBaseY + 10, 1.52, '#15803D', '#14532D', true)}
      </g>
    `;

    const slotBorders = slots
      .map(
        (s) =>
          `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="${s.borderRadius}" fill="none" stroke="#14532D" stroke-width="4" />`
      )
      .join('');

    themeExtras = `
      <g id="holiday-pine">
        <g mask="url(#mask-pine)">
          <rect x="0" y="0" width="${width}" height="${height}" fill="url(#pine-grid)" />
        </g>
        <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="14" fill="none" stroke="#14532D" stroke-width="4" />
        ${slotBorders}
        ${topGarlandOverlap}
        ${gapBridges}
        ${middleTouches}
        ${bottomTreesOverlap}
      </g>
    `;
  } else if (template.theme === 'holiday-crimson') {
    // ─────────────────────────────────────────────────────────────────────────
    // 2. CRIMSON HOLIDAY — Giant Oversized Satin Bow & Towering Gift Pile
    // ─────────────────────────────────────────────────────────────────────────
    defs = `
      ${buildPaperMask(layout, 'mask-crimson')}
      <pattern id="crimson-plaid" width="44" height="44" patternUnits="userSpaceOnUse">
        <rect width="44" height="44" fill="#7F1D1D" />
        <rect x="0" y="0" width="22" height="44" fill="#991B1B" opacity="0.55" />
        <rect x="0" y="0" width="44" height="22" fill="#6B1418" opacity="0.5" />
        <line x1="11" y1="0" x2="11" y2="44" stroke="#FBBF24" stroke-width="1.6" opacity="0.35" />
        <line x1="0" y1="11" x2="44" y2="11" stroke="#FBBF24" stroke-width="1.6" opacity="0.35" />
      </pattern>
    `;

    const topY = firstSlot ? firstSlot.y : 56;
    const topLeftX = firstSlot ? firstSlot.x : 50;
    const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
    const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
    const botLeftX = lastSlot ? lastSlot.x : 50;
    const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;

    const drawGiftBox = (x: number, y: number, w: number, h: number, boxFill: string, ribbonFill: string, rot: number) => `
      <g transform="translate(${x}, ${y}) rotate(${rot})">
        <rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="10" fill="${boxFill}" stroke="#450A0A" stroke-width="4" />
        <rect x="${-w / 2 - 6}" y="${-h - 12}" width="${w + 12}" height="20" rx="7" fill="${boxFill}" stroke="#450A0A" stroke-width="4" />
        <rect x="-10" y="${-h - 12}" width="20" height="${h + 12}" fill="${ribbonFill}" stroke="#450A0A" stroke-width="3" />
        <path d="M 0 ${-h - 12} C -20 ${-h - 38} -42 ${-h - 20} -18 ${-h - 8} Z" fill="${ribbonFill}" stroke="#450A0A" stroke-width="3.2" stroke-linejoin="round" />
        <path d="M 0 ${-h - 12} C 20 ${-h - 38} 42 ${-h - 20} 18 ${-h - 8} Z" fill="${ribbonFill}" stroke="#450A0A" stroke-width="3.2" stroke-linejoin="round" />
      </g>
    `;

    const slotBorders = slots
      .map(
        (s) => `
          <rect x="${s.x - 5}" y="${s.y - 5}" width="${s.width + 10}" height="${s.height + 10}" rx="${s.borderRadius + 4}" fill="none" stroke="#FEF3C7" stroke-width="5.5" />
          <rect x="${s.x - 5}" y="${s.y - 5}" width="${s.width + 10}" height="${s.height + 10}" rx="${s.borderRadius + 4}" fill="none" stroke="#450A0A" stroke-width="2" />
        `
      )
      .join('');

    const gapBridges = gapMidpoints
      .map(
        (gy) => `
        <g transform="translate(${width / 2}, ${gy.toFixed(1)})">
          ${drawPurikuraSparkle(0, 0, 22, '#FDE047', '#450A0A')}
          ${drawPurikuraSparkle(-185, 0, 16, '#FEF3C7', '#450A0A')}
          ${drawPurikuraSparkle(185, 0, 16, '#FEF3C7', '#450A0A')}
        </g>
      `
      )
      .join('');

    const middleTouches = middleSlots
      .map((slot, idx) =>
        idx % 2 === 0
          ? drawPurikuraSparkle(slot.x + 22, slot.y + 26, 22, '#FDE047', '#450A0A')
          : drawPurikuraSparkle(slot.x + slot.width - 22, slot.y + 26, 22, '#FDE047', '#450A0A')
      )
      .join('');

    themeExtras = `
      <g id="holiday-crimson">
        <g mask="url(#mask-crimson)">
          <rect x="0" y="0" width="${width}" height="${height}" fill="url(#crimson-plaid)" />
          <rect x="${width / 2 - 22}" y="0" width="44" height="${botY + 12}" fill="#FBBF24" stroke="#78350F" stroke-width="3" />
          <rect x="0" y="${topY - 30}" width="${width}" height="28" fill="#FBBF24" stroke="#78350F" stroke-width="3" />
        </g>
        <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="14" fill="none" stroke="#FBBF24" stroke-width="4" />
        ${slotBorders}
        <!-- TOP OVERLAP: GIANT sculpted satin bow (200px wide!) with tails draping 85px into photo 1 -->
        <g transform="translate(${width / 2}, ${topY + 4})">
          <path d="M -18 12 C -42 42 -68 68 -88 78 L -66 44 L -48 72 C -30 50 -16 30 -6 12 Z" fill="#F59E0B" stroke="#450A0A" stroke-width="4" stroke-linejoin="round" />
          <path d="M 18 12 C 42 42 68 68 88 78 L 66 44 L 48 72 C 30 50 16 30 6 12 Z" fill="#F59E0B" stroke="#450A0A" stroke-width="4" stroke-linejoin="round" />
          <path d="M 0 0 C -38 -48 -108 -36 -94 10 C -82 38 -26 26 0 10 Z" fill="#FBBF24" stroke="#450A0A" stroke-width="4.2" stroke-linejoin="round" />
          <path d="M 0 0 C 38 -48 108 -36 94 10 C 82 38 26 26 0 10 Z" fill="#FBBF24" stroke="#450A0A" stroke-width="4.2" stroke-linejoin="round" />
          <ellipse cx="0" cy="6" rx="20" ry="17" fill="#FDE047" stroke="#450A0A" stroke-width="4.2" />
          <ellipse cx="-6" cy="0" rx="6" ry="4" fill="#FFFFFF" opacity="0.9" />
        </g>
        ${drawPurikuraSparkle(topLeftX + 26, topY + 32, 26, '#FDE047', '#450A0A')}
        ${drawPurikuraSparkle(topRightX - 26, topY + 32, 26, '#FDE047', '#450A0A')}
        ${gapBridges}
        ${middleTouches}
        <!-- BOTTOM OVERLAP: Towering stacked holiday gift boxes rising high over bottom corners -->
        ${drawGiftBox(botLeftX + 44, botY + 20, 92, 82, '#16A34A', '#FBBF24', -9)}
        ${drawGiftBox(botLeftX + 114, botY + 24, 62, 54, '#FEF3C7', '#DC2626', 8)}
        ${drawGiftBox(botRightX - 44, botY + 20, 92, 82, '#FEF3C7', '#DC2626', 9)}
        ${drawGiftBox(botRightX - 114, botY + 24, 62, 54, '#16A34A', '#FBBF24', -8)}
      </g>
    `;
  } else if (template.theme === 'holiday-frost') {
    // ─────────────────────────────────────────────────────────────────────────
    // 3. FROSTED SNOWFALL — Left-Middle Snowman -> Bottom-Right Snowy Pines
    // ─────────────────────────────────────────────────────────────────────────
    defs = `
      ${buildPaperMask(layout, 'mask-frost')}
      <linearGradient id="frost-sky" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#93C5FD" />
        <stop offset="50%" stop-color="#E0F2FE" />
        <stop offset="100%" stop-color="#BAE6FD" />
      </linearGradient>
    `;

    const ws = width / 600;
    const heroMul = ws > 1 ? 1.12 : 1;
    const topY = firstSlot ? firstSlot.y : 56;
    const topLeftX = firstSlot ? firstSlot.x : 50;
    const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
    const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
    const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;
    const heroGapIndex = gapMidpoints.length === 0 ? -1 : gapMidpoints.length === 2 ? 0 : Math.floor(gapMidpoints.length / 2);
    const midHeroY =
      heroGapIndex >= 0
        ? gapMidpoints[heroGapIndex]
        : topY + (firstSlot ? firstSlot.height * 0.44 : 310);

    const drawChunkySnowflake = (cx: number, cy: number, r: number) => `
      <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)})">
        <g stroke="#1D4ED8" stroke-width="${Math.max(5.5, r * 0.16).toFixed(1)}" stroke-linecap="round">
          <line x1="0" y1="${-r}" x2="0" y2="${r}" />
          <line x1="${-r}" y1="0" x2="${r}" y2="0" />
          <line x1="${(-r * 0.7).toFixed(1)}" y1="${(-r * 0.7).toFixed(1)}" x2="${(r * 0.7).toFixed(1)}" y2="${(r * 0.7).toFixed(1)}" />
          <line x1="${(r * 0.7).toFixed(1)}" y1="${(-r * 0.7).toFixed(1)}" x2="${(-r * 0.7).toFixed(1)}" y2="${(r * 0.7).toFixed(1)}" />
          <path d="M ${(-r * 0.24).toFixed(1)} ${(-r * 0.72).toFixed(1)} L 0 ${(-r * 0.52).toFixed(1)} L ${(r * 0.24).toFixed(1)} ${(-r * 0.72).toFixed(1)}" fill="none" />
          <path d="M ${(-r * 0.24).toFixed(1)} ${(r * 0.72).toFixed(1)} L 0 ${(r * 0.52).toFixed(1)} L ${(r * 0.24).toFixed(1)} ${(r * 0.72).toFixed(1)}" fill="none" />
          <path d="M ${(-r * 0.72).toFixed(1)} ${(-r * 0.24).toFixed(1)} L ${(-r * 0.52).toFixed(1)} 0 L ${(-r * 0.72).toFixed(1)} ${(r * 0.24).toFixed(1)}" fill="none" />
          <path d="M ${(r * 0.72).toFixed(1)} ${(-r * 0.24).toFixed(1)} L ${(r * 0.52).toFixed(1)} 0 L ${(r * 0.72).toFixed(1)} ${(r * 0.24).toFixed(1)}" fill="none" />
        </g>
        <g stroke="#FFFFFF" stroke-width="${Math.max(2.4, r * 0.068).toFixed(1)}" stroke-linecap="round">
          <line x1="0" y1="${-r}" x2="0" y2="${r}" />
          <line x1="${-r}" y1="0" x2="${r}" y2="0" />
          <line x1="${(-r * 0.7).toFixed(1)}" y1="${(-r * 0.7).toFixed(1)}" x2="${(r * 0.7).toFixed(1)}" y2="${(r * 0.7).toFixed(1)}" />
          <line x1="${(r * 0.7).toFixed(1)}" y1="${(-r * 0.7).toFixed(1)}" x2="${(-r * 0.7).toFixed(1)}" y2="${(r * 0.7).toFixed(1)}" />
        </g>
        <circle cx="0" cy="0" r="${(r * 0.24).toFixed(1)}" fill="#E0F2FE" stroke="#1D4ED8" stroke-width="2.4" />
      </g>
    `;

    // Sculpted cartoon icicles framing top of photo 1 (deeper at corners, clear over center face)
    const icicleSpan = topRightX - topLeftX;
    const icicleCols = 9;
    const stepW = icicleSpan / icicleCols;
    let icicleDrips = `M ${topLeftX - 18} ${topY - 26} H ${topRightX + 18} V ${topY + 14} `;
    for (let i = icicleCols; i >= 0; i--) {
      const ix = topLeftX + i * stepW;
      const edgeDist = Math.min(i, icicleCols - i);
      const drop = edgeDist === 0 ? 84 : edgeDist === 1 ? 66 : edgeDist === 2 ? 48 : i % 2 === 0 ? 32 : 42;
      const midX = Math.max(topLeftX - 18, ix - stepW * 0.5);
      icicleDrips += `Q ${ix.toFixed(1)} ${(topY + drop).toFixed(1)} ${midX.toFixed(1)} ${topY + 14} `;
    }
    icicleDrips += 'Z';

    // Hero Snowman anchored Left-Middle (diagonal counterpart to bottom-right snowy pines)
    const snowmanScale = 1.98 * heroMul;
    const snowmanOverlap = `
      <g transform="translate(${(topLeftX + 56 * ws).toFixed(1)}, ${(midHeroY + 54 * heroMul).toFixed(1)}) rotate(-4) scale(${snowmanScale.toFixed(2)})">
        <!-- Cozy waving twig arms with mittens -->
        <path d="M -23 -30 L -34 -40 M -29 -35 L -32 -43" fill="none" stroke="#78350F" stroke-width="3.1" stroke-linecap="round" />
        <circle cx="-35" cy="-41" r="4.6" fill="#EF4444" stroke="#7F1D1D" stroke-width="1.8" />
        <path d="M 23 -30 L 35 -42 M 30 -36 L 34 -45" fill="none" stroke="#78350F" stroke-width="3.1" stroke-linecap="round" />
        <circle cx="36" cy="-43" r="4.6" fill="#EF4444" stroke="#7F1D1D" stroke-width="1.8" />
        <!-- Snowman body & buttons -->
        <circle cx="0" cy="-22" r="30" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="2.6" />
        <circle cx="0" cy="-28" r="3.1" fill="#1E3A5F" />
        <circle cx="0" cy="-16" r="3.1" fill="#1E3A5F" />
        <!-- Head -->
        <circle cx="0" cy="-64" r="22" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="2.6" />
        <!-- Striped red scarf -->
        <rect x="-21" y="-48" width="42" height="11" rx="5.5" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.2" />
        <line x1="-8" y1="-47" x2="-8" y2="-38" stroke="#FFFFFF" stroke-width="3" />
        <line x1="6" y1="-47" x2="6" y2="-38" stroke="#FFFFFF" stroke-width="3" />
        <path d="M 10 -42 L 22 -20 L 10 -18 L 2 -40 Z" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.2" stroke-linejoin="round" />
        <!-- Face -->
        <circle cx="-8" cy="-68" r="3.3" fill="#1E3A5F" />
        <circle cx="-9" cy="-69" r="1.2" fill="#FFFFFF" />
        <circle cx="8" cy="-68" r="3.3" fill="#1E3A5F" />
        <circle cx="7" cy="-69" r="1.2" fill="#FFFFFF" />
        <ellipse cx="-14" cy="-60" rx="4.6" ry="2.8" fill="#FDA4AF" opacity="0.9" />
        <ellipse cx="14" cy="-60" rx="4.6" ry="2.8" fill="#FDA4AF" opacity="0.9" />
        <polygon points="0,-64 19,-60 0,-55.5" fill="#F97316" stroke="#9A3412" stroke-width="1.8" stroke-linejoin="round" />
        <path d="M -7 -54 Q 0 -48 7 -54" fill="none" stroke="#1E3A5F" stroke-width="2.1" stroke-linecap="round" />
        <!-- Knit winter beanie -->
        <path d="M -20 -78 C -18 -102 18 -102 20 -78 Z" fill="#2563EB" stroke="#1E3A5F" stroke-width="2.4" />
        <path d="M -17 -86 H 17" stroke="#93C5FD" stroke-width="4" />
        <rect x="-22" y="-82" width="44" height="9.5" rx="4.5" fill="#93C5FD" stroke="#1E3A5F" stroke-width="2.3" />
        <circle cx="0" cy="-100" r="7.8" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="2.3" />
      </g>
    `;

    const slotBorders = slots
      .map(
        (s) =>
          `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="${s.borderRadius}" fill="none" stroke="#1E3A5F" stroke-width="4" />`
      )
      .join('');

    const otherGapFlakes = gapMidpoints
      .map((gy, idx) =>
        idx === heroGapIndex
          ? drawChunkySnowflake(topRightX - 20 * ws, gy, 32 * ws)
          : drawChunkySnowflake(idx % 2 === 0 ? topRightX - 20 * ws : topLeftX + 20 * ws, gy, 34 * ws)
      )
      .join('');

    themeExtras = `
      <g id="holiday-frost">
        <g mask="url(#mask-frost)">
          <rect x="0" y="0" width="${width}" height="${height}" fill="url(#frost-sky)" />
          <path d="M 0 ${height - 92} Q ${width * 0.25} ${height - 124} ${width * 0.5} ${height - 88} T ${width} ${height - 94} V ${height} H 0 Z" fill="#FFFFFF" opacity="0.94" />
        </g>
        <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="16" fill="none" stroke="#1E3A5F" stroke-width="4.2" />
        ${slotBorders}
        <path d="${icicleDrips}" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="3.6" stroke-linejoin="round" />
        ${drawChunkySnowflake(topRightX - 30 * ws, topY + 38 * ws, 44 * ws)}
        ${drawChunkySnowflake(topLeftX + 24 * ws, topY + 28 * ws, 28 * ws)}
        ${otherGapFlakes}
        <!-- DIAGONAL HEROES: Left-Middle Snowman -> Bottom-Right Snowy Pines -->
        ${snowmanOverlap}
        ${drawChunkyPineTree(botRightX - 88 * ws, botY + 12 * heroMul, 1.32 * heroMul, '#38BDF8', '#1E3A5F', false)}
        ${drawChunkyPineTree(botRightX - 30 * ws, botY + 22 * heroMul, 1.94 * heroMul, '#0284C7', '#1E3A5F', true)}
      </g>
    `;
  } else if (template.theme === 'holiday-candycane') {
    // ─────────────────────────────────────────────────────────────────────────
    // 4. CANDY CANE VINTAGE — Left-Middle Gingerbread -> Bottom-Right Cottage
    // ─────────────────────────────────────────────────────────────────────────
    const rim = 16;
    const ws = width / 600;
    const heroMul = ws > 1 ? 1.12 : 1;
    defs = `
      ${buildPaperMask(layout, 'mask-candycane')}
      <pattern id="peppermint-stripes" width="32" height="32" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="32" height="32" fill="#FFFDF7" />
        <rect width="13" height="32" fill="#DC2626" />
        <rect x="16" width="4.5" height="32" fill="#16A34A" />
      </pattern>
      <pattern id="bakery-linen" width="28" height="28" patternUnits="userSpaceOnUse">
        <line x1="0" y1="14" x2="28" y2="14" stroke="#DC2626" stroke-width="1" opacity="0.1" />
        <line x1="14" y1="0" x2="14" y2="28" stroke="#16A34A" stroke-width="1" opacity="0.09" />
      </pattern>
    `;

    const topY = firstSlot ? firstSlot.y : 56;
    const topLeftX = firstSlot ? firstSlot.x : 50;
    const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
    const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
    const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;
    const heroGapIndex = gapMidpoints.length === 0 ? -1 : gapMidpoints.length === 2 ? 0 : Math.floor(gapMidpoints.length / 2);
    const midHeroY =
      heroGapIndex >= 0
        ? gapMidpoints[heroGapIndex]
        : topY + (firstSlot ? firstSlot.height * 0.44 : 310);

    const drawCandyCane = (x: number, y: number, rot: number, scale: number, flipX = 1) => `
      <g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rot}) scale(${(flipX * scale).toFixed(2)}, ${scale.toFixed(2)})">
        <path d="M 0 42 V -16 C 0 -36 28 -36 28 -16" fill="none" stroke="#7F1D1D" stroke-width="18.5" stroke-linecap="round" />
        <path d="M 0 42 V -16 C 0 -36 28 -36 28 -16" fill="none" stroke="#FFFFFF" stroke-width="12.5" stroke-linecap="round" />
        <path d="M 0 42 V -16 C 0 -36 28 -36 28 -16" fill="none" stroke="#EF4444" stroke-width="12.5" stroke-dasharray="9 9" stroke-linecap="round" />
        <path d="M 0 4 C -15 -7 -22 6 -9 12 Z M 0 4 C 15 -7 22 6 9 12 Z" fill="#16A34A" stroke="#14532D" stroke-width="2.4" stroke-linejoin="round" />
        <circle cx="0" cy="6" r="4.2" fill="#22C55E" stroke="#14532D" stroke-width="2.2" />
      </g>
    `;

    const drawPeppermintSwirl = (cx: number, cy: number, r: number) => {
      let wedges = '';
      for (let i = 0; i < 6; i++) {
        const a1 = (i * Math.PI) / 3;
        const a2 = a1 + Math.PI / 6;
        const x1 = Math.cos(a1) * r;
        const y1 = Math.sin(a1) * r;
        const x2 = Math.cos(a2) * r;
        const y2 = Math.sin(a2) * r;
        const cpx = Math.cos(a1 + Math.PI / 12) * r * 0.55;
        const cpy = Math.sin(a1 + Math.PI / 12) * r * 0.55;
        wedges += `<path d="M 0 0 Q ${cpx.toFixed(1)} ${cpy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Q ${cpx.toFixed(1)} ${cpy.toFixed(1)} 0 0 Z" fill="#EF4444" />`;
      }
      return `
        <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)})">
          <circle cx="0" cy="0" r="${r}" fill="#FFFFFF" />
          ${wedges}
          <circle cx="0" cy="0" r="${r}" fill="none" stroke="#7F1D1D" stroke-width="${Math.max(3.2, r * 0.095).toFixed(1)}" />
          <circle cx="0" cy="0" r="${(r * 0.18).toFixed(1)}" fill="#FFFFFF" stroke="#7F1D1D" stroke-width="2.2" />
        </g>
      `;
    };

    // Hero Gingerbread Buddy anchored Left-Middle (diagonal counterpart to bottom-right Cottage)
    const gingerbreadScale = 1.98 * heroMul;
    const gingerbreadOverlap = `
      <g transform="translate(${(topLeftX + 56 * ws).toFixed(1)}, ${(midHeroY + 46 * heroMul).toFixed(1)}) rotate(-6) scale(${gingerbreadScale.toFixed(2)})">
        <circle cx="0" cy="-58" r="22.5" fill="#B45309" stroke="#451A03" stroke-width="2.6" />
        <path d="M -27 -34 H 27 C 35 -34 35 -19 23 -19 H 15 V 4 C 15 12 -15 12 -15 4 V -19 H -23 C -35 -19 -35 -34 -27 -34 Z" fill="#B45309" stroke="#451A03" stroke-width="2.6" stroke-linejoin="round" />
        <path d="M -12 -74 Q 0 -80 12 -74" fill="none" stroke="#FFFFFF" stroke-width="3.1" stroke-linecap="round" />
        <path d="M -28 -32 V -21 M 28 -32 V -21" stroke="#FFFFFF" stroke-width="2.9" stroke-linecap="round" />
        <circle cx="-8" cy="-62" r="3.5" fill="#FFFFFF" stroke="#451A03" stroke-width="1" />
        <circle cx="8" cy="-62" r="3.5" fill="#FFFFFF" stroke="#451A03" stroke-width="1" />
        <ellipse cx="-14" cy="-54.5" rx="4.4" ry="2.7" fill="#FDA4AF" opacity="0.92" />
        <ellipse cx="14" cy="-54.5" rx="4.4" ry="2.7" fill="#FDA4AF" opacity="0.92" />
        <path d="M -8.5 -51 Q 0 -43.5 8.5 -51" fill="none" stroke="#FFFFFF" stroke-width="2.7" stroke-linecap="round" />
        <path d="M -11 -34 L 0 -27 L 11 -34 L 0 -40 Z" fill="#EF4444" stroke="#7F1D1D" stroke-width="1.9" stroke-linejoin="round" />
        <circle cx="0" cy="-16" r="4.5" fill="#22C55E" stroke="#14532D" stroke-width="1.8" />
        <circle cx="0" cy="-4" r="4.5" fill="#EF4444" stroke="#7F1D1D" stroke-width="1.8" />
      </g>
    `;

    // Hero Frosted Gingerbread Cottage anchored Bottom-Right
    const cottageScale = 1.88 * heroMul;
    const candyCottageOverlap = `
      <g transform="translate(${(botRightX - 52 * ws).toFixed(1)}, ${(botY + 18 * heroMul).toFixed(1)}) rotate(4) scale(${cottageScale.toFixed(2)})">
        <rect x="14" y="-76" width="14" height="24" rx="3" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.5" />
        <line x1="14" y1="-67" x2="28" y2="-67" stroke="#FFFFFF" stroke-width="3.2" />
        <line x1="14" y1="-58" x2="28" y2="-58" stroke="#FFFFFF" stroke-width="3.2" />
        <rect x="-34" y="-42" width="68" height="48" rx="6" fill="#B45309" stroke="#451A03" stroke-width="2.8" />
        <path d="M -12 6 V -16 C -12 -26 12 -26 12 -16 V 6 Z" fill="#FEF3C7" stroke="#7F1D1D" stroke-width="2.4" />
        <circle cx="6" cy="-6" r="2.2" fill="#EF4444" />
        <circle cx="-21" cy="-22" r="7.5" fill="#FDE047" stroke="#FFFFFF" stroke-width="2.6" />
        <circle cx="21" cy="-22" r="7.5" fill="#FDE047" stroke="#FFFFFF" stroke-width="2.6" />
        <polygon points="-43,-38 0,-82 43,-38" fill="#DC2626" stroke="#7F1D1D" stroke-width="2.8" stroke-linejoin="round" />
        <path d="M -43 -38 Q -32 -26 -22 -36 Q -11 -24 0 -36 Q 11 -24 22 -36 Q 32 -26 43 -38 L 0 -82 Z" fill="#FFFFFF" stroke="#7F1D1D" stroke-width="2.6" stroke-linejoin="round" />
        <circle cx="0" cy="-58" r="6" fill="#EF4444" stroke="#7F1D1D" stroke-width="2" />
        <circle cx="-15" cy="-46" r="5" fill="#22C55E" stroke="#14532D" stroke-width="1.8" />
        <circle cx="15" cy="-46" r="5" fill="#38BDF8" stroke="#0C4A6E" stroke-width="1.8" />
      </g>
    `;

    const drawPhotoCorner = (cx: number, cy: number, sx: number, sy: number) => `
      <g transform="translate(${cx}, ${cy}) scale(${sx}, ${sy})">
        <polygon points="-3,-3 34,-3 -3,34" fill="#DC2626" stroke="#7F1D1D" stroke-width="2.4" stroke-linejoin="round" />
      </g>
    `;

    const slotBorders = slots
      .map(
        (s) => `
          <rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="${s.borderRadius}" fill="none" stroke="#7F1D1D" stroke-width="3.8" />
          ${drawPhotoCorner(s.x, s.y, 1, 1)}
          ${drawPhotoCorner(s.x + s.width, s.y, -1, 1)}
          ${drawPhotoCorner(s.x, s.y + s.height, 1, -1)}
          ${drawPhotoCorner(s.x + s.width, s.y + s.height, -1, -1)}
        `
      )
      .join('');

    const gapSwirls = gapMidpoints
      .map((gy, idx) =>
        idx === heroGapIndex
          ? drawPeppermintSwirl(topRightX - 20 * ws, gy, 30 * ws)
          : idx % 2 === 0
          ? drawPeppermintSwirl(topRightX - 20 * ws, gy, 30 * ws)
          : drawChunkyHolly(topLeftX + 20 * ws, gy, 1.05 * ws, -16)
      )
      .join('');

    themeExtras = `
      <g id="holiday-candycane">
        <g mask="url(#mask-candycane)">
          <rect x="${rim}" y="${rim}" width="${width - rim * 2}" height="${height - rim * 2}" fill="url(#bakery-linen)" />
        </g>
        <path
          fill="url(#peppermint-stripes)"
          fill-rule="evenodd"
          d="M 0 0 H ${width} V ${height} H 0 Z M ${rim} ${rim} V ${height - rim} H ${width - rim} V ${rim} Z"
        />
        <rect x="${rim}" y="${rim}" width="${width - rim * 2}" height="${height - rim * 2}" fill="none" stroke="#7F1D1D" stroke-width="3.8" />
        <!-- Clean cream pill behind kiwalibooth watermark -->
        <rect x="${(width / 2 - 96 * ws).toFixed(1)}" y="${(height - 38 * (ws > 1 ? 1.08 : 1)).toFixed(1)}" width="${(192 * ws).toFixed(1)}" height="${(30 * (ws > 1 ? 1.15 : 1)).toFixed(1)}" rx="${(15 * (ws > 1 ? 1.15 : 1)).toFixed(1)}" fill="#FFFDF7" stroke="#7F1D1D" stroke-width="2.5" />
        ${slotBorders}
        <!-- Asymmetric top accents: bow candy cane top-right & peppermint swirl top-left -->
        ${drawCandyCane(topRightX - 28 * ws, topY + 52 * ws, 22, 1.82 * ws, -1)}
        ${drawPeppermintSwirl(topLeftX + 26 * ws, topY + 26 * ws, 30 * ws)}
        ${gapSwirls}
        <!-- DIAGONAL HEROES: Left-Middle Gingerbread Buddy -> Bottom-Right Frosted Cottage -->
        ${gingerbreadOverlap}
        ${candyCottageOverlap}
      </g>
    `;
  } else if (template.theme === 'nye-midnight') {
    // ─────────────────────────────────────────────────────────────────────────
    // 5. MIDNIGHT 2027 — Art Deco Staggered Fireworks, Clean 2027 Crest & Poppers
    // ─────────────────────────────────────────────────────────────────────────
    defs = `
      ${buildPaperMask(layout, 'mask-midnight')}
      <linearGradient id="midnight-sky" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#070A16" />
        <stop offset="50%" stop-color="#111936" />
        <stop offset="100%" stop-color="#080B18" />
      </linearGradient>
    `;

    const ws = width / 600;
    const heroMul = ws > 1 ? 1.12 : 1;
    const topY = firstSlot ? firstSlot.y : 56;
    const topLeftX = firstSlot ? firstSlot.x : 50;
    const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
    const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
    const botLeftX = lastSlot ? lastSlot.x : 50;
    const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;
    const heroGapIndex = gapMidpoints.length === 0 ? -1 : gapMidpoints.length === 2 ? 0 : Math.floor(gapMidpoints.length / 2);
    const midHeroY =
      heroGapIndex >= 0
        ? gapMidpoints[heroGapIndex]
        : topY + (firstSlot ? firstSlot.height * 0.44 : 310);

    const drawRetroFirework = (cx: number, cy: number, r: number, primary: string, accent: string) => {
      let spokes = '';
      const count = 14;
      for (let i = 0; i < count; i++) {
        const a = (i * Math.PI * 2) / count;
        const len = i % 2 === 0 ? r : r * 0.7;
        const x1 = cx + Math.cos(a) * (r * 0.2);
        const y1 = cy + Math.sin(a) * (r * 0.2);
        const x2 = cx + Math.cos(a) * len;
        const y2 = cy + Math.sin(a) * len;
        spokes += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#090C18" stroke-width="8.5" stroke-linecap="round" />`;
        spokes += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${i % 2 === 0 ? primary : accent}" stroke-width="4.5" stroke-linecap="round" />`;
        spokes += `<circle cx="${(cx + Math.cos(a) * (len + 10)).toFixed(1)}" cy="${(cy + Math.sin(a) * (len + 10)).toFixed(1)}" r="${i % 2 === 0 ? 5.5 : 4}" fill="${i % 2 === 0 ? accent : '#FFFFFF'}" stroke="#090C18" stroke-width="2" />`;
      }
      return `<g>${spokes}<circle cx="${cx}" cy="${cy}" r="10.5" fill="#FFFFFF" stroke="#090C18" stroke-width="2.8" /><circle cx="${cx}" cy="${cy}" r="5.5" fill="${primary}" /></g>`;
    };

    const drawPartyPopper = (x: number, y: number, flipX: number, scale: number) => `
      <g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${flipX === 1 ? -16 : 16}) scale(${(flipX * scale).toFixed(2)}, ${scale.toFixed(2)})">
        <path d="M 22 -22 Q 44 -60 60 -44" fill="none" stroke="#F472B6" stroke-width="4.2" stroke-linecap="round" />
        <path d="M 32 -12 Q 62 -32 74 -14" fill="none" stroke="#38BDF8" stroke-width="4.2" stroke-linecap="round" />
        <path d="M 10 -32 Q 20 -68 36 -62" fill="none" stroke="#FDE047" stroke-width="3.8" stroke-linecap="round" />
        <circle cx="42" cy="-46" r="6" fill="#FDE047" stroke="#090C18" stroke-width="2" />
        <circle cx="62" cy="-26" r="5.2" fill="#EF4444" stroke="#090C18" stroke-width="2" />
        <rect x="46" y="-64" width="11" height="11" rx="2" fill="#34D399" stroke="#090C18" stroke-width="2" transform="rotate(24 51 -58)" />
        <polygon points="-24,18 16,-24 34,4" fill="#FBBF24" stroke="#090C18" stroke-width="3" stroke-linejoin="round" />
        <line x1="-10" y1="4" x2="18" y2="-4" stroke="#EF4444" stroke-width="4.4" />
        <line x1="-2" y1="-4" x2="22" y2="-10" stroke="#38BDF8" stroke-width="4.4" />
        <ellipse cx="25" cy="-10" rx="6.5" ry="14" transform="rotate(-40 25 -10)" fill="#FEF3C7" stroke="#090C18" stroke-width="2.2" />
      </g>
    `;

    const drawVectorStar = (cx: number, cy: number, r: number, fill: string) => `
      <path d="M ${cx} ${cy - r} L ${(cx + r * 0.28).toFixed(1)} ${(cy - r * 0.28).toFixed(1)} L ${cx + r} ${cy} L ${(cx + r * 0.28).toFixed(1)} ${(cy + r * 0.28).toFixed(1)} L ${cx} ${cy + r} L ${(cx - r * 0.28).toFixed(1)} ${(cy + r * 0.28).toFixed(1)} L ${cx - r} ${cy} L ${(cx - r * 0.28).toFixed(1)} ${(cy - r * 0.28).toFixed(1)} Z" fill="${fill}" />
    `;

    const slotBorders = slots
      .map(
        (s) =>
          `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="${s.borderRadius}" fill="none" stroke="#FBBF24" stroke-width="4" />`
      )
      .join('');

    const gapChevrons = gapMidpoints
      .map((gy, idx) =>
        idx === heroGapIndex
          ? `
            <g>
              <line x1="${width / 2 + 34}" y1="${gy.toFixed(1)}" x2="${topRightX - 10}" y2="${gy.toFixed(1)}" stroke="#FBBF24" stroke-width="2" opacity="0.7" />
              ${drawPurikuraSparkle(topRightX - 24 * ws, gy, 24 * ws, '#FDE047', '#090C18')}
            </g>
          `
          : `
            <g>
              <line x1="${topLeftX + 10}" y1="${gy.toFixed(1)}" x2="${width / 2 - 34}" y2="${gy.toFixed(1)}" stroke="#FBBF24" stroke-width="2" opacity="0.65" />
              <line x1="${width / 2 + 34}" y1="${gy.toFixed(1)}" x2="${topRightX - 10}" y2="${gy.toFixed(1)}" stroke="#FBBF24" stroke-width="2" opacity="0.65" />
              ${drawPurikuraSparkle(width / 2, gy, 22 * ws, '#FDE047', '#090C18')}
              ${drawRetroFirework(idx % 2 === 0 ? topRightX - 24 * ws : topLeftX + 24 * ws, gy, 42 * ws, '#38BDF8', '#FDE047')}
            </g>
          `
      )
      .join('');

    themeExtras = `
      <g id="nye-midnight">
        <g mask="url(#mask-midnight)">
          <rect x="0" y="0" width="${width}" height="${height}" fill="url(#midnight-sky)" />
        </g>
        <!-- Art Deco double hairline gold frame -->
        <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="16" fill="none" stroke="#FBBF24" stroke-width="4.2" />
        <rect x="19" y="19" width="${width - 38}" height="${height - 38}" rx="10" fill="none" stroke="#F59E0B" stroke-width="1.4" opacity="0.6" />
        ${slotBorders}
        ${gapChevrons}
        <!-- Top-right hero firework + clean Art Deco 2027 crest with pure SVG vector stars -->
        ${drawRetroFirework(topRightX - 30 * ws, topY + 46 * ws, 78 * ws, '#F472B6', '#FDE047')}
        ${drawPurikuraSparkle(topLeftX + 26 * ws, topY + 30 * ws, 24 * ws, '#38BDF8', '#090C18')}
        <g transform="translate(${width / 2}, ${topY + 2}) scale(${ws > 1 ? 1.1 : 1})">
          <rect x="-116" y="-27" width="232" height="54" rx="27" fill="#0C0F1A" stroke="#FDE047" stroke-width="4.5" />
          <rect x="-107" y="-19" width="214" height="38" rx="19" fill="none" stroke="#F59E0B" stroke-width="1.5" opacity="0.75" />
          ${drawVectorStar(-74, 0, 11, '#FDE047')}
          ${drawVectorStar(74, 0, 11, '#FDE047')}
          <text x="0" y="10" text-anchor="middle" font-family="'Fredoka', sans-serif" font-size="30" font-weight="700" letter-spacing="5" fill="#FDE047">2027</text>
        </g>
        <!-- DIAGONAL HEROES: Left-Middle Bursting Firework -> Bottom-Right & Subtle Bottom-Left Party Poppers -->
        ${drawRetroFirework(topLeftX + 34 * ws, midHeroY, 72 * ws, '#FDE047', '#38BDF8')}
        ${drawPartyPopper(botRightX - 34 * ws, botY - 22 * heroMul, -1, 1.98 * heroMul)}
        ${drawPurikuraSparkle(botLeftX + 26 * ws, botY - 18 * heroMul, 26 * ws, '#F472B6', '#090C18')}
      </g>
    `;
  } else if (template.theme === 'nye-champagne') {
    // ─────────────────────────────────────────────────────────────────────────
    // 6. CHAMPAGNE TOAST — Giant Disco Ball, Big Clinking Flutes & Rising Bubbles
    // ─────────────────────────────────────────────────────────────────────────
    defs = `
      ${buildPaperMask(layout, 'mask-champagne')}
      <linearGradient id="champagne-stock" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FDF9F0" />
        <stop offset="50%" stop-color="#F7EFE0" />
        <stop offset="100%" stop-color="#FAF3E4" />
      </linearGradient>
    `;

    const topY = firstSlot ? firstSlot.y : 56;
    const topLeftX = firstSlot ? firstSlot.x : 50;
    const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
    const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
    const botLeftX = lastSlot ? lastSlot.x : 50;
    const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;

    const drawBubble = (cx: number, cy: number, r: number) => `
      <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)})">
        <circle cx="0" cy="0" r="${r}" fill="#FEF3C7" fill-opacity="0.82" stroke="#B45309" stroke-width="3" />
        <circle cx="${(-r * 0.32).toFixed(1)}" cy="${(-r * 0.32).toFixed(1)}" r="${(r * 0.28).toFixed(1)}" fill="#FFFFFF" />
      </g>
    `;

    // GIANT hanging disco ball dangling deep into top-right corner of photo 1
    const discoBallOverlap = `
      <g transform="translate(${topRightX - 46}, ${topY + 68})">
        <line x1="0" y1="-72" x2="0" y2="-36" stroke="#854D0E" stroke-width="3.6" />
        <circle cx="0" cy="0" r="36" fill="#E2E8F0" stroke="#334155" stroke-width="4" />
        <path d="M -33 -12 H 33 M -36 0 H 36 M -33 12 H 33 M -15 -33 V 33 M 0 -36 V 36 M 15 -33 V 33" stroke="#64748B" stroke-width="2" />
        <rect x="-15" y="-12" width="15" height="12" fill="#FFFFFF" />
        <rect x="0" y="0" width="15" height="12" fill="#FEF08A" />
        ${drawPurikuraSparkle(-34, -22, 18, '#FDE047', '#854D0E')}
        ${drawPurikuraSparkle(32, 24, 15, '#FFFFFF', '#334155')}
      </g>
    `;

    // GIANT clinking champagne flutes rising high over bottom-left corner of last photo (1.48x!)
    const clinkingFlutesOverlap = `
      <g transform="translate(${botLeftX + 68}, ${botY - 12}) scale(1.48)">
        <g transform="rotate(-18 -14 0)">
          <path d="M -28 -52 H -2 L -7 -8 C -9 2 -21 2 -23 -8 Z" fill="#FEF3C7" stroke="#78350F" stroke-width="3.2" stroke-linejoin="round" />
          <path d="M -25 -34 H -5 L -7 -8 C -9 0 -21 0 -23 -8 Z" fill="#FBBF24" />
          <line x1="-15" y1="0" x2="-15" y2="26" stroke="#78350F" stroke-width="3.5" />
          <line x1="-26" y1="26" x2="-4" y2="26" stroke="#78350F" stroke-width="3.5" stroke-linecap="round" />
        </g>
        <g transform="rotate(18 14 0)">
          <path d="M 2 -52 H 28 L 23 -8 C 21 2 9 2 7 -8 Z" fill="#FEF3C7" stroke="#78350F" stroke-width="3.2" stroke-linejoin="round" />
          <path d="M 5 -34 H 25 L 23 -8 C 21 0 9 0 7 -8 Z" fill="#FBBF24" />
          <line x1="15" y1="0" x2="15" y2="26" stroke="#78350F" stroke-width="3.5" />
          <line x1="4" y1="26" x2="26" y2="26" stroke="#78350F" stroke-width="3.5" stroke-linecap="round" />
        </g>
        <path d="M 0 -78 V -60 M -14 -70 L -6 -58 M 14 -70 L 6 -58" stroke="#F59E0B" stroke-width="3.8" stroke-linecap="round" />
      </g>
    `;

    const slotBorders = slots
      .map(
        (s) =>
          `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="${s.borderRadius}" fill="none" stroke="#B45309" stroke-width="3.8" />`
      )
      .join('');

    const gapBubbles = gapMidpoints
      .map(
        (gy, idx) => `
        ${drawBubble(idx % 2 === 0 ? topLeftX + 26 : topRightX - 26, gy, 18)}
        ${drawPurikuraSparkle(idx % 2 === 0 ? topRightX - 28 : topLeftX + 28, gy, 20, '#FDE047', '#78350F')}
      `
      )
      .join('');

    themeExtras = `
      <g id="nye-champagne">
        <g mask="url(#mask-champagne)">
          <rect x="0" y="0" width="${width}" height="${height}" fill="url(#champagne-stock)" />
        </g>
        <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="14" fill="none" stroke="#B45309" stroke-width="3.8" />
        ${slotBorders}
        <g transform="translate(${topLeftX + 36}, ${topY + 42})">
          <path d="M -26 -30 Q 16 -6 -10 34" fill="none" stroke="#F59E0B" stroke-width="6.5" stroke-linecap="round" />
          <path d="M 6 -34 Q 34 0 18 36" fill="none" stroke="#F472B6" stroke-width="5.5" stroke-linecap="round" />
          ${drawBubble(22, 12, 16)}
          ${drawPurikuraSparkle(-10, 26, 20, '#FDE047', '#78350F')}
        </g>
        ${discoBallOverlap}
        <g transform="translate(${width / 2}, ${topY + 4}) rotate(2)">
          <rect x="-142" y="-26" width="284" height="48" rx="24" fill="#FFFFFF" />
          <rect x="-136" y="-21" width="272" height="38" rx="19" fill="#FDE68A" stroke="#78350F" stroke-width="3.8" />
          <text x="0" y="7" text-anchor="middle" font-family="'Fredoka', sans-serif" font-size="20" font-weight="700" letter-spacing="3" fill="#78350F">CHEERS 2027!</text>
        </g>
        ${gapBubbles}
        ${clinkingFlutesOverlap}
        <g transform="translate(${botRightX - 54}, ${botY - 22})">
          ${drawBubble(-20, 20, 22)}
          ${drawBubble(18, 2, 16)}
          ${drawBubble(-6, -26, 12)}
          ${drawPurikuraSparkle(12, -32, 24, '#FDE047', '#78350F')}
          ${drawPurikuraSparkle(-34, -8, 16, '#F472B6', '#78350F')}
        </g>
      </g>
    `;
  }

  // Photostrip brand mark at the bottom — scaled proportionally so Memory & Date text lead the hierarchy
  const footerY = height - 18;
  const brandFontSize = Math.round(width * 0.03);

  const decorations = `
    ${defs ? `<defs>${defs}</defs>` : ''}
    <g id="decorations">
      ${themeExtras}
      <text
        x="${width / 2}"
        y="${footerY}"
        text-anchor="middle"
        font-family="'Fredoka', sans-serif"
        font-weight="600"
        font-size="${brandFontSize}"
        fill="${brandColor}"
        opacity="0.78"
        letter-spacing="2.2"
      >kiwalibooth</text>
    </g>
  `;

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      ${decorations}
    </svg>
  `;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
