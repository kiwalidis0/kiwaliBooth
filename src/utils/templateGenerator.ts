import type { LayoutConfig, TemplateConfig } from '../types/photobooth';
import { isValidHexColor } from './validators';

/**
 * Builds an SVG <mask> that exposes the entire paper strip EXCEPT the photo slots,
 * used for background paper patterns/textures that stay strictly behind the frame window.
 * Foreground purikura props are drawn OUTSIDE this mask so they intentionally overlap photo edges.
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
 * Chunky retro purikura 4-point sparkle with crisp outline & highlight.
 */
function drawPurikuraSparkle(cx: number, cy: number, r: number, fill: string, stroke: string): string {
  return `
    <path
      d="M ${cx} ${cy - r} Q ${cx} ${cy} ${cx + r} ${cy} Q ${cx} ${cy} ${cx} ${cy + r} Q ${cx} ${cy} ${cx - r} ${cy} Q ${cx} ${cy} ${cx} ${cy - r} Z"
      fill="${fill}"
      stroke="${stroke}"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
  `;
}

/**
 * Chunky snow-capped illustrated pine tree for bold foreground corner overlaps.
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
      <circle cx="-12" cy="-32" r="5" fill="#EF4444" stroke="${outline}" stroke-width="2" />
      <circle cx="-13.5" cy="-33.5" r="1.5" fill="#FFFFFF" />
      <circle cx="14" cy="-22" r="5" fill="#FBBF24" stroke="${outline}" stroke-width="2" />
      <circle cx="12.5" cy="-23.5" r="1.5" fill="#FFFFFF" />
      <circle cx="4" cy="-54" r="4.5" fill="#EF4444" stroke="${outline}" stroke-width="2" />
      <circle cx="-16" cy="-12" r="4.5" fill="#38BDF8" stroke="${outline}" stroke-width="2" />
      <!-- Gold topper star -->
      <path d="M 0 -106 L 4 -95 L 15 -95 L 6 -88 L 9 -77 L 0 -84 L -9 -77 L -6 -88 L -15 -95 L -4 -95 Z" fill="#FBBF24" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round" />
    `
    : '';

  return `
    <g transform="translate(${cx.toFixed(1)}, ${baseY.toFixed(1)}) scale(${scale})">
      <!-- Trunk -->
      <rect x="-8" y="-12" width="16" height="16" rx="3" fill="#92400E" stroke="${outline}" stroke-width="3" />
      <!-- Bottom tier -->
      <path d="M 0 -46 L -44 0 Q -20 -6 0 -2 Q 20 -6 44 0 Z" fill="${pineFill}" stroke="${outline}" stroke-width="3.2" stroke-linejoin="round" />
      <!-- Middle tier -->
      <path d="M 0 -70 L -34 -26 Q -14 -32 0 -28 Q 14 -32 34 -26 Z" fill="${pineFill}" stroke="${outline}" stroke-width="3.2" stroke-linejoin="round" />
      <!-- Top tier -->
      <path d="M 0 -92 L -24 -52 Q -10 -57 0 -54 Q 10 -57 24 -52 Z" fill="${pineFill}" stroke="${outline}" stroke-width="3.2" stroke-linejoin="round" />
      <!-- Chunky snow caps -->
      <path d="M 0 -92 L -14 -68 Q -6 -63 0 -68 Q 6 -63 14 -68 Z" fill="#FFFFFF" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round" />
      <path d="M -26 -38 Q -18 -32 -12 -38 L -20 -46 Z" fill="#FFFFFF" opacity="0.95" />
      <path d="M 26 -38 Q 18 -32 12 -38 L 20 -46 Z" fill="#FFFFFF" opacity="0.95" />
      ${ornaments}
    </g>
  `;
}

/**
 * Chunky holly leaf & red berries cluster.
 */
function drawChunkyHolly(cx: number, cy: number, scale: number, rotateDeg: number): string {
  return `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rotateDeg}) scale(${scale})">
      <path d="M 0 0 C -14 -18 -34 -16 -40 -4 C -30 4 -34 14 -24 20 C -14 14 -6 14 0 6 Z" fill="#16A34A" stroke="#14532D" stroke-width="3" stroke-linejoin="round" />
      <path d="M 0 0 C 14 -18 34 -16 40 -4 C 30 4 34 14 24 20 C 14 14 6 14 0 6 Z" fill="#15803D" stroke="#14532D" stroke-width="3" stroke-linejoin="round" />
      <circle cx="0" cy="-2" r="8" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.6" />
      <circle cx="-8" cy="8" r="7.5" fill="#DC2626" stroke="#7F1D1D" stroke-width="2.6" />
      <circle cx="8" cy="8" r="7.5" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.6" />
      <circle cx="-2" cy="-4.5" r="2.2" fill="#FFFFFF" />
      <circle cx="6" cy="5.5" r="2" fill="#FFFFFF" />
    </g>
  `;
}

/**
 * Creates a clean SVG overlay data URL for built-in template decorations.
 * Holiday templates feature bold, retro purikura / Japanese photobooth foreground props
 * that intentionally overlap the outer 10-18% edges/corners of photos while keeping
 * the central 65-70% face zone and bottom stamp chin completely clear.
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

  if (template.theme === 'filmstrip') {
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
    // 1. NORDIC PINE — Retro Purikura Pine Forest, Hanging Baubles & Fairy Lights
    // ─────────────────────────────────────────────────────────────────────────
    defs = `
      ${buildPaperMask(layout, 'mask-pine')}
      <pattern id="pine-grid" width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="12" cy="12" r="1.5" fill="#15803D" opacity="0.14" />
      </pattern>
    `;

    // TOP OVERLAP: Chunky evergreen garland + hanging glossy ornaments dipping onto first photo's top corners
    const topY = firstSlot ? firstSlot.y : 56;
    const topLeftX = firstSlot ? firstSlot.x : 50;
    const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;

    const topGarlandOverlap = `
      <g id="pine-top-foreground">
        <!-- Chunky draped evergreen garland swooping slightly over top edge of first photo -->
        <path
          d="M 10 ${topY + 14} Q ${width * 0.26} ${topY + 38} ${width * 0.5} ${topY + 10} Q ${width * 0.74} ${topY + 38} ${width - 10} ${topY + 14} L ${width - 10} 0 L 10 0 Z"
          fill="#15803D"
          stroke="#14532D"
          stroke-width="3.5"
          stroke-linejoin="round"
        />
        <!-- Lighter pine needle scallop highlights -->
        <path
          d="M 28 ${topY + 8} Q ${width * 0.26} ${topY + 28} ${width * 0.5} ${topY + 2} Q ${width * 0.74} ${topY + 28} ${width - 28} ${topY + 8}"
          fill="none"
          stroke="#4ADE80"
          stroke-width="3"
          stroke-dasharray="10 10"
          stroke-linecap="round"
          opacity="0.7"
        />
        <!-- Fairy light cord + chunky bulbs dipping onto top bezel -->
        <path d="M 16 ${topY + 6} Q ${width * 0.25} ${topY + 34} ${width * 0.5} ${topY + 12} Q ${width * 0.75} ${topY + 34} ${width - 16} ${topY + 6}" fill="none" stroke="#14532D" stroke-width="2.5" />
        <circle cx="${width * 0.18}" cy="${topY + 22}" r="7" fill="#FBBF24" stroke="#78350F" stroke-width="2.4" />
        <circle cx="${width * 0.18 - 2}" cy="${topY + 20}" r="2" fill="#FFFFFF" />
        <circle cx="${width * 0.34}" cy="${topY + 24}" r="7" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.4" />
        <circle cx="${width * 0.34 - 2}" cy="${topY + 22}" r="2" fill="#FFFFFF" />
        <circle cx="${width * 0.66}" cy="${topY + 24}" r="7" fill="#38BDF8" stroke="#0C4A6E" stroke-width="2.4" />
        <circle cx="${width * 0.66 - 2}" cy="${topY + 22}" r="2" fill="#FFFFFF" />
        <circle cx="${width * 0.82}" cy="${topY + 22}" r="7" fill="#FBBF24" stroke="#78350F" stroke-width="2.4" />
        <circle cx="${width * 0.82 - 2}" cy="${topY + 20}" r="2" fill="#FFFFFF" />
        <!-- Hanging crimson & gold baubles overlapping the top-left & top-right corners of photo 1 -->
        <line x1="${topLeftX + 34}" y1="${topY + 16}" x2="${topLeftX + 34}" y2="${topY + 58}" stroke="#B45309" stroke-width="2.5" />
        <rect x="${topLeftX + 27}" y="${topY + 54}" width="14" height="8" rx="2" fill="#FBBF24" stroke="#78350F" stroke-width="2" />
        <circle cx="${topLeftX + 34}" cy="${topY + 80}" r="20" fill="#DC2626" stroke="#7F1D1D" stroke-width="3.2" />
        <path d="M ${topLeftX + 16} ${topY + 78} Q ${topLeftX + 34} ${topY + 88} ${topLeftX + 52} ${topY + 78}" fill="none" stroke="#FDE047" stroke-width="3.5" />
        <circle cx="${topLeftX + 27}" cy="${topY + 72}" r="4.5" fill="#FFFFFF" opacity="0.85" />

        <line x1="${topRightX - 34}" y1="${topY + 16}" x2="${topRightX - 34}" y2="${topY + 50}" stroke="#B45309" stroke-width="2.5" />
        <rect x="${topRightX - 41}" y="${topY + 46}" width="14" height="8" rx="2" fill="#EF4444" stroke="#7F1D1D" stroke-width="2" />
        <circle cx="${topRightX - 34}" cy="${topY + 70}" r="18" fill="#FBBF24" stroke="#78350F" stroke-width="3.2" />
        <circle cx="${topRightX - 40}" cy="${topY + 63}" r="4" fill="#FFFFFF" opacity="0.9" />
        ${drawChunkyHolly(width / 2, topY + 10, 0.85, 0)}
      </g>
    `;

    // MIDDLE SLOTS: alternating holly clusters & gold sparkles peeking onto corners
    const middleTouches = middleSlots
      .map((slot, idx) =>
        idx % 2 === 0
          ? `${drawChunkyHolly(slot.x + 16, slot.y + 16, 0.65, -24)}${drawPurikuraSparkle(slot.x + slot.width - 14, slot.y + slot.height - 14, 14, '#FBBF24', '#78350F')}`
          : `${drawChunkyHolly(slot.x + slot.width - 16, slot.y + 16, 0.65, 24)}${drawPurikuraSparkle(slot.x + 14, slot.y + slot.height - 14, 14, '#FBBF24', '#78350F')}`
      )
      .join('');

    // BOTTOM OVERLAP: Bold layered snow-capped Christmas trees rising OVER the bottom corners of the last photo!
    const botBaseY = lastSlot ? lastSlot.y + lastSlot.height + 16 : height - 120;
    const botLeftX = lastSlot ? lastSlot.x : 50;
    const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;

    const bottomTreesOverlap = `
      <g id="pine-bottom-trees">
        <!-- Left foreground tree cluster overlapping bottom-left corner of last photo -->
        ${drawChunkyPineTree(botLeftX + 74, botBaseY - 4, 0.85, '#166534', '#14532D', false)}
        ${drawChunkyPineTree(botLeftX + 26, botBaseY + 6, 1.12, '#15803D', '#14532D', true)}
        <!-- Right foreground tree cluster overlapping bottom-right corner of last photo -->
        ${drawChunkyPineTree(botRightX - 74, botBaseY - 4, 0.85, '#166534', '#14532D', false)}
        ${drawChunkyPineTree(botRightX - 26, botBaseY + 6, 1.12, '#15803D', '#14532D', true)}
      </g>
    `;

    const slotBorders = slots
      .map(
        (s) =>
          `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="${s.borderRadius}" fill="none" stroke="#14532D" stroke-width="3.5" />`
      )
      .join('');

    themeExtras = `
      <g id="holiday-pine">
        <g mask="url(#mask-pine)">
          <rect x="0" y="0" width="${width}" height="${height}" fill="url(#pine-grid)" />
        </g>
        <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="12" fill="none" stroke="#14532D" stroke-width="3.5" />
        ${slotBorders}
        ${topGarlandOverlap}
        ${middleTouches}
        ${bottomTreesOverlap}
      </g>
    `;
  } else if (template.theme === 'holiday-crimson') {
    // ─────────────────────────────────────────────────────────────────────────
    // 2. CRIMSON HOLIDAY — Gift-Box Ribbon Bow, Stacked Presents & Purikura Stars
    // ─────────────────────────────────────────────────────────────────────────
    defs = `
      ${buildPaperMask(layout, 'mask-crimson')}
      <pattern id="crimson-plaid" width="44" height="44" patternUnits="userSpaceOnUse">
        <rect width="44" height="44" fill="#7F1D1D" />
        <rect x="0" y="0" width="22" height="44" fill="#991B1B" opacity="0.5" />
        <rect x="0" y="0" width="44" height="22" fill="#6B1418" opacity="0.45" />
        <line x1="11" y1="0" x2="11" y2="44" stroke="#FBBF24" stroke-width="1.2" opacity="0.3" />
        <line x1="0" y1="11" x2="44" y2="11" stroke="#FBBF24" stroke-width="1.2" opacity="0.3" />
      </pattern>
    `;

    const topY = firstSlot ? firstSlot.y : 56;
    const topLeftX = firstSlot ? firstSlot.x : 50;
    const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
    const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
    const botLeftX = lastSlot ? lastSlot.x : 50;
    const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;

    // Chunky illustrated gift box helper
    const drawGiftBox = (x: number, y: number, w: number, h: number, boxFill: string, ribbonFill: string, rot: number) => `
      <g transform="translate(${x}, ${y}) rotate(${rot})">
        <rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="7" fill="${boxFill}" stroke="#450A0A" stroke-width="3.2" />
        <rect x="${-w / 2 - 4}" y="${-h - 8}" width="${w + 8}" height="15" rx="5" fill="${boxFill}" stroke="#450A0A" stroke-width="3.2" />
        <rect x="-7" y="${-h - 8}" width="14" height="${h + 8}" fill="${ribbonFill}" stroke="#450A0A" stroke-width="2.4" />
        <path d="M 0 ${-h - 8} C -14 ${-h - 26} -28 ${-h - 14} -12 ${-h - 6} Z" fill="${ribbonFill}" stroke="#450A0A" stroke-width="2.5" stroke-linejoin="round" />
        <path d="M 0 ${-h - 8} C 14 ${-h - 26} 28 ${-h - 14} 12 ${-h - 6} Z" fill="${ribbonFill}" stroke="#450A0A" stroke-width="2.5" stroke-linejoin="round" />
      </g>
    `;

    const slotBorders = slots
      .map(
        (s) => `
          <rect x="${s.x - 4}" y="${s.y - 4}" width="${s.width + 8}" height="${s.height + 8}" rx="${s.borderRadius + 3}" fill="none" stroke="#FEF3C7" stroke-width="4.5" />
          <rect x="${s.x - 4}" y="${s.y - 4}" width="${s.width + 8}" height="${s.height + 8}" rx="${s.borderRadius + 3}" fill="none" stroke="#450A0A" stroke-width="1.8" />
        `
      )
      .join('');

    const middleTouches = middleSlots
      .map((slot, idx) =>
        idx % 2 === 0
          ? `${drawPurikuraSparkle(slot.x + 12, slot.y + 18, 17, '#FDE047', '#78350F')}${drawPurikuraSparkle(slot.x + slot.width - 10, slot.y + slot.height - 20, 13, '#FEF3C7', '#78350F')}`
          : `${drawPurikuraSparkle(slot.x + slot.width - 12, slot.y + 18, 17, '#FDE047', '#78350F')}${drawPurikuraSparkle(slot.x + 10, slot.y + slot.height - 20, 13, '#FEF3C7', '#78350F')}`
      )
      .join('');

    themeExtras = `
      <g id="holiday-crimson">
        <g mask="url(#mask-crimson)">
          <rect x="0" y="0" width="${width}" height="${height}" fill="url(#crimson-plaid)" />
          <!-- Bold satin gold ribbon bands running behind slots -->
          <rect x="${width / 2 - 18}" y="0" width="36" height="${botY + 8}" fill="#FBBF24" stroke="#78350F" stroke-width="2.5" />
          <rect x="0" y="${topY - 26}" width="${width}" height="24" fill="#FBBF24" stroke="#78350F" stroke-width="2.5" />
        </g>
        <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="12" fill="none" stroke="#FBBF24" stroke-width="3.5" />
        ${slotBorders}
        <!-- TOP OVERLAP: Oversized chunky satin gift bow with ribbon tails draping ONTO the top of photo 1 -->
        <g transform="translate(${width / 2}, ${topY - 6})">
          <path d="M -12 8 C -28 28 -44 46 -58 52 L -44 30 L -32 48 C -20 34 -10 20 -4 8 Z" fill="#F59E0B" stroke="#450A0A" stroke-width="3.2" stroke-linejoin="round" />
          <path d="M 12 8 C 28 28 44 46 58 52 L 44 30 L 32 48 C 20 34 10 20 4 8 Z" fill="#F59E0B" stroke="#450A0A" stroke-width="3.2" stroke-linejoin="round" />
          <path d="M 0 0 C -26 -34 -74 -26 -64 6 C -56 26 -18 18 0 6 Z" fill="#FBBF24" stroke="#450A0A" stroke-width="3.5" stroke-linejoin="round" />
          <path d="M 0 0 C 26 -34 74 -26 64 6 C 56 26 18 18 0 6 Z" fill="#FBBF24" stroke="#450A0A" stroke-width="3.5" stroke-linejoin="round" />
          <ellipse cx="0" cy="4" rx="14" ry="12" fill="#FDE047" stroke="#450A0A" stroke-width="3.5" />
          <ellipse cx="-4" cy="0" rx="4.5" ry="3" fill="#FFFFFF" opacity="0.85" />
        </g>
        ${drawPurikuraSparkle(topLeftX + 18, topY + 20, 18, '#FDE047', '#450A0A')}
        ${drawPurikuraSparkle(topRightX - 18, topY + 20, 18, '#FDE047', '#450A0A')}
        ${middleTouches}
        <!-- BOTTOM OVERLAP: Stacked wrapped holiday gift boxes rising over bottom-left & bottom-right of last photo -->
        ${drawGiftBox(botLeftX + 36, botY + 14, 66, 56, '#16A34A', '#FBBF24', -8)}
        ${drawGiftBox(botLeftX + 86, botY + 18, 44, 38, '#FEF3C7', '#DC2626', 6)}
        ${drawGiftBox(botRightX - 36, botY + 14, 66, 56, '#FEF3C7', '#DC2626', 8)}
        ${drawGiftBox(botRightX - 86, botY + 18, 44, 38, '#16A34A', '#FBBF24', -6)}
      </g>
    `;
  } else if (template.theme === 'holiday-frost') {
    // ─────────────────────────────────────────────────────────────────────────
    // 3. FROSTED SNOWFALL — Chunky Icicles, Snowman & Snowy Pine Forest Overlap
    // ─────────────────────────────────────────────────────────────────────────
    defs = `
      ${buildPaperMask(layout, 'mask-frost')}
      <linearGradient id="frost-sky" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#BAE6FD" />
        <stop offset="50%" stop-color="#E0F2FE" />
        <stop offset="100%" stop-color="#DBEAFE" />
      </linearGradient>
    `;

    const topY = firstSlot ? firstSlot.y : 56;
    const topLeftX = firstSlot ? firstSlot.x : 50;
    const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
    const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
    const botLeftX = lastSlot ? lastSlot.x : 50;
    const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;

    // Chunky cartoon snowflake
    const drawChunkySnowflake = (cx: number, cy: number, r: number) => `
      <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)})">
        <g stroke="#1D4ED8" stroke-width="5.5" stroke-linecap="round">
          <line x1="0" y1="${-r}" x2="0" y2="${r}" />
          <line x1="${-r}" y1="0" x2="${r}" y2="0" />
          <line x1="${(-r * 0.7).toFixed(1)}" y1="${(-r * 0.7).toFixed(1)}" x2="${(r * 0.7).toFixed(1)}" y2="${(r * 0.7).toFixed(1)}" />
          <line x1="${(r * 0.7).toFixed(1)}" y1="${(-r * 0.7).toFixed(1)}" x2="${(-r * 0.7).toFixed(1)}" y2="${(r * 0.7).toFixed(1)}" />
        </g>
        <g stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round">
          <line x1="0" y1="${-r}" x2="0" y2="${r}" />
          <line x1="${-r}" y1="0" x2="${r}" y2="0" />
          <line x1="${(-r * 0.7).toFixed(1)}" y1="${(-r * 0.7).toFixed(1)}" x2="${(r * 0.7).toFixed(1)}" y2="${(r * 0.7).toFixed(1)}" />
          <line x1="${(r * 0.7).toFixed(1)}" y1="${(-r * 0.7).toFixed(1)}" x2="${(-r * 0.7).toFixed(1)}" y2="${(r * 0.7).toFixed(1)}" />
        </g>
        <circle cx="0" cy="0" r="${(r * 0.28).toFixed(1)}" fill="#E0F2FE" stroke="#1D4ED8" stroke-width="2.2" />
      </g>
    `;

    // Sculpted glossy icicles dripping DOWN over the top edge of photo 1
    const icicleSpan = topRightX - topLeftX;
    const icicleCols = 10;
    const stepW = icicleSpan / icicleCols;
    let icicleDrips = `M ${topLeftX - 8} ${topY - 12} H ${topRightX + 8} V ${topY + 4} `;
    for (let i = icicleCols; i >= 0; i--) {
      const ix = topLeftX + i * stepW;
      const drop = i === 0 || i === icicleCols ? 36 : i % 3 === 0 ? 32 : i % 2 === 0 ? 18 : 24;
      const midX = Math.max(topLeftX - 8, ix - stepW * 0.5);
      icicleDrips += `Q ${ix.toFixed(1)} ${(topY + drop).toFixed(1)} ${midX.toFixed(1)} ${topY + 4} `;
    }
    icicleDrips += 'Z';

    // Charming chunky snowman peeking up in bottom-left corner of last photo
    const snowmanOverlap = `
      <g transform="translate(${botLeftX + 46}, ${botY + 10}) rotate(-6)">
        <!-- Body -->
        <circle cx="0" cy="-22" r="30" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="3.2" />
        <!-- Head -->
        <circle cx="0" cy="-64" r="22" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="3.2" />
        <!-- Red scarf -->
        <rect x="-20" y="-48" width="40" height="11" rx="5" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.6" />
        <path d="M 10 -42 L 22 -22 L 10 -20 L 2 -40 Z" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.6" stroke-linejoin="round" />
        <!-- Eyes, carrot nose & smile -->
        <circle cx="-8" cy="-68" r="3" fill="#1E3A5F" />
        <circle cx="8" cy="-68" r="3" fill="#1E3A5F" />
        <polygon points="0,-64 16,-60 0,-57" fill="#F97316" stroke="#9A3412" stroke-width="2" stroke-linejoin="round" />
        <path d="M -7 -54 Q 0 -49 7 -54" fill="none" stroke="#1E3A5F" stroke-width="2.2" stroke-linecap="round" />
        <!-- Cozy beanie -->
        <path d="M -20 -78 C -18 -100 18 -100 20 -78 Z" fill="#2563EB" stroke="#1E3A5F" stroke-width="2.8" />
        <rect x="-22" y="-82" width="44" height="9" rx="4" fill="#93C5FD" stroke="#1E3A5F" stroke-width="2.5" />
        <circle cx="0" cy="-98" r="7" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="2.5" />
      </g>
    `;

    const slotBorders = slots
      .map(
        (s) =>
          `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="${s.borderRadius}" fill="none" stroke="#1E3A5F" stroke-width="3.5" />`
      )
      .join('');

    const middleTouches = middleSlots
      .map((slot, idx) =>
        idx % 2 === 0
          ? `${drawChunkySnowflake(slot.x + 14, slot.y + 18, 18)}${drawPurikuraSparkle(slot.x + slot.width - 14, slot.y + slot.height - 14, 13, '#FFFFFF', '#1D4ED8')}`
          : `${drawChunkySnowflake(slot.x + slot.width - 14, slot.y + 18, 18)}${drawPurikuraSparkle(slot.x + 14, slot.y + slot.height - 14, 13, '#FFFFFF', '#1D4ED8')}`
      )
      .join('');

    themeExtras = `
      <g id="holiday-frost">
        <g mask="url(#mask-frost)">
          <rect x="0" y="0" width="${width}" height="${height}" fill="url(#frost-sky)" />
          <!-- Soft rolling snowdrifts across bottom chin -->
          <path d="M 0 ${height - 76} Q ${width * 0.25} ${height - 102} ${width * 0.5} ${height - 74} T ${width} ${height - 80} V ${height} H 0 Z" fill="#FFFFFF" opacity="0.88" />
        </g>
        <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="14" fill="none" stroke="#1E3A5F" stroke-width="3.5" />
        ${slotBorders}
        <!-- TOP OVERLAP: Glossy snow cap + dripping icicles over top of photo 1 -->
        <path d="${icicleDrips}" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="3" stroke-linejoin="round" />
        ${drawChunkySnowflake(topLeftX + 14, topY + 24, 22)}
        ${drawChunkySnowflake(topRightX - 14, topY + 24, 22)}
        ${middleTouches}
        <!-- BOTTOM OVERLAP: Chunky snowman on bottom-left + layered frosty pines on bottom-right -->
        ${snowmanOverlap}
        ${drawChunkyPineTree(botRightX - 72, botY + 8, 0.82, '#38BDF8', '#1E3A5F', false)}
        ${drawChunkyPineTree(botRightX - 24, botY + 14, 1.08, '#0284C7', '#1E3A5F', true)}
      </g>
    `;
  } else if (template.theme === 'holiday-candycane') {
    // ─────────────────────────────────────────────────────────────────────────
    // 4. CANDY CANE VINTAGE — Crossed Candy Canes, North Pole Sticker & Gingerbread
    // ─────────────────────────────────────────────────────────────────────────
    const rim = 16;
    defs = `
      ${buildPaperMask(layout, 'mask-candycane')}
      <pattern id="peppermint-stripes" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="28" height="28" fill="#FFFDF7" />
        <rect width="11" height="28" fill="#DC2626" />
        <rect x="14" width="3.5" height="28" fill="#16A34A" />
      </pattern>
      <pattern id="bakery-dots" width="22" height="22" patternUnits="userSpaceOnUse">
        <circle cx="11" cy="11" r="1.6" fill="#DC2626" opacity="0.16" />
      </pattern>
    `;

    const topY = firstSlot ? firstSlot.y : 56;
    const topLeftX = firstSlot ? firstSlot.x : 50;
    const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
    const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
    const botLeftX = lastSlot ? lastSlot.x : 50;
    const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;

    // Chunky peppermint candy cane helper
    const drawCandyCane = (x: number, y: number, rot: number, scale: number) => `
      <g transform="translate(${x}, ${y}) rotate(${rot}) scale(${scale})">
        <path d="M 0 36 V -14 C 0 -32 26 -32 26 -14" fill="none" stroke="#7F1D1D" stroke-width="17" stroke-linecap="round" />
        <path d="M 0 36 V -14 C 0 -32 26 -32 26 -14" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" />
        <path d="M 0 36 V -14 C 0 -32 26 -32 26 -14" fill="none" stroke="#EF4444" stroke-width="11" stroke-dasharray="8 8" stroke-linecap="round" />
      </g>
    `;

    // Chunky peppermint swirl candy
    const drawPeppermintSwirl = (cx: number, cy: number, r: number) => `
      <g transform="translate(${cx}, ${cy})">
        <circle cx="0" cy="0" r="${r}" fill="#FFFFFF" stroke="#7F1D1D" stroke-width="2.8" />
        <path d="M 0 0 Q ${r * 0.6} ${-r * 0.4} ${r * 0.8} 0 M 0 0 Q ${-r * 0.6} ${r * 0.4} ${-r * 0.8} 0 M 0 0 Q ${r * 0.4} ${r * 0.6} 0 ${r * 0.8} M 0 0 Q ${-r * 0.4} ${-r * 0.6} 0 ${-r * 0.8}" fill="none" stroke="#EF4444" stroke-width="3.2" stroke-linecap="round" />
        <circle cx="0" cy="0" r="3" fill="#EF4444" />
      </g>
    `;

    // Cute chunky gingerbread man peeking up over bottom-left corner of last photo
    const gingerbreadOverlap = `
      <g transform="translate(${botLeftX + 46}, ${botY + 8}) rotate(-10)">
        <circle cx="0" cy="-58" r="22" fill="#B45309" stroke="#451A03" stroke-width="3.2" />
        <path d="M -26 -34 H 26 C 34 -34 34 -20 22 -20 H 14 V 2 C 14 10 -14 10 -14 2 V -20 H -22 C -34 -20 -34 -34 -26 -34 Z" fill="#B45309" stroke="#451A03" stroke-width="3.2" stroke-linejoin="round" />
        <!-- Frosting smile, eyes & gumdrop buttons -->
        <circle cx="-8" cy="-62" r="3.2" fill="#FFFFFF" />
        <circle cx="8" cy="-62" r="3.2" fill="#FFFFFF" />
        <path d="M -8 -51 Q 0 -45 8 -51" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" />
        <path d="M -10 -34 L 0 -28 L 10 -34 L 0 -40 Z" fill="#EF4444" stroke="#7F1D1D" stroke-width="2" />
        <circle cx="0" cy="-16" r="4" fill="#22C55E" stroke="#14532D" stroke-width="1.8" />
        <circle cx="0" cy="-4" r="4" fill="#EF4444" stroke="#7F1D1D" stroke-width="1.8" />
      </g>
    `;

    // Vintage red photo-mounting corners on every slot
    const drawPhotoCorner = (cx: number, cy: number, sx: number, sy: number) => `
      <g transform="translate(${cx}, ${cy}) scale(${sx}, ${sy})">
        <polygon points="-3,-3 26,-3 -3,26" fill="#DC2626" stroke="#7F1D1D" stroke-width="2" stroke-linejoin="round" />
      </g>
    `;

    const slotBorders = slots
      .map(
        (s) => `
          <rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="${s.borderRadius}" fill="none" stroke="#7F1D1D" stroke-width="3" />
          ${drawPhotoCorner(s.x, s.y, 1, 1)}
          ${drawPhotoCorner(s.x + s.width, s.y, -1, 1)}
          ${drawPhotoCorner(s.x, s.y + s.height, 1, -1)}
          ${drawPhotoCorner(s.x + s.width, s.y + s.height, -1, -1)}
        `
      )
      .join('');

    const middleTouches = middleSlots
      .map((slot, idx) =>
        idx % 2 === 0
          ? drawPeppermintSwirl(slot.x + 12, slot.y + 18, 15)
          : drawPeppermintSwirl(slot.x + slot.width - 12, slot.y + 18, 15)
      )
      .join('');

    themeExtras = `
      <g id="holiday-candycane">
        <g mask="url(#mask-candycane)">
          <rect x="${rim}" y="${rim}" width="${width - rim * 2}" height="${height - rim * 2}" fill="url(#bakery-dots)" />
        </g>
        <!-- Outer peppermint stripe frame -->
        <path
          fill="url(#peppermint-stripes)"
          fill-rule="evenodd"
          d="M 0 0 H ${width} V ${height} H 0 Z M ${rim} ${rim} V ${height - rim} H ${width - rim} V ${rim} Z"
        />
        <rect x="${rim}" y="${rim}" width="${width - rim * 2}" height="${height - rim * 2}" fill="none" stroke="#7F1D1D" stroke-width="3" />
        ${slotBorders}
        <!-- TOP OVERLAP: Crossed candy canes + tilted retro sticker ribbon overlapping top of photo 1 -->
        ${drawCandyCane(topLeftX + 18, topY + 26, -24, 0.9)}
        ${drawCandyCane(topRightX - 18, topY + 26, 24, 0.9)}
        <g transform="translate(${width / 2}, ${topY - 2}) rotate(-2.5)">
          <rect x="-112" y="-17" width="224" height="32" rx="16" fill="#DC2626" stroke="#7F1D1D" stroke-width="3.2" />
          <rect x="-106" y="-11" width="212" height="20" rx="10" fill="none" stroke="#FFFDF7" stroke-width="1.4" stroke-dasharray="4 3" />
          <text x="0" y="5" text-anchor="middle" font-family="'Fredoka', sans-serif" font-size="14" font-weight="700" letter-spacing="2.5" fill="#FFFDF7">NORTH POLE!</text>
        </g>
        ${middleTouches}
        <!-- BOTTOM OVERLAP: Gingerbread buddy on bottom-left + holly & peppermint cluster on bottom-right -->
        ${gingerbreadOverlap}
        <g transform="translate(${botRightX - 38}, ${botY - 12})">
          ${drawChunkyHolly(0, 0, 1.05, 16)}
          ${drawPeppermintSwirl(-28, 18, 16)}
        </g>
      </g>
    `;
  } else if (template.theme === 'nye-midnight') {
    // ─────────────────────────────────────────────────────────────────────────
    // 5. MIDNIGHT 2027 — Retro Purikura Fireworks, Party Poppers & Neon 2027 Badge
    // ─────────────────────────────────────────────────────────────────────────
    defs = `
      ${buildPaperMask(layout, 'mask-midnight')}
      <linearGradient id="midnight-sky" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#070A16" />
        <stop offset="50%" stop-color="#111936" />
        <stop offset="100%" stop-color="#080B18" />
      </linearGradient>
    `;

    const topY = firstSlot ? firstSlot.y : 56;
    const topLeftX = firstSlot ? firstSlot.x : 50;
    const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
    const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
    const botLeftX = lastSlot ? lastSlot.x : 50;
    const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;

    // Bold comic/purikura firework burst helper
    const drawRetroFirework = (cx: number, cy: number, r: number, primary: string, accent: string) => {
      let spokes = '';
      const count = 10;
      for (let i = 0; i < count; i++) {
        const a = (i * Math.PI * 2) / count;
        const x1 = cx + Math.cos(a) * (r * 0.25);
        const y1 = cy + Math.sin(a) * (r * 0.25);
        const x2 = cx + Math.cos(a) * r;
        const y2 = cy + Math.sin(a) * r;
        spokes += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#090C18" stroke-width="5.5" stroke-linecap="round" />`;
        spokes += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${i % 2 === 0 ? primary : accent}" stroke-width="2.8" stroke-linecap="round" />`;
        spokes += `<circle cx="${(cx + Math.cos(a) * (r + 7)).toFixed(1)}" cy="${(cy + Math.sin(a) * (r + 7)).toFixed(1)}" r="3.2" fill="${accent}" stroke="#090C18" stroke-width="1.5" />`;
      }
      return `<g>${spokes}<circle cx="${cx}" cy="${cy}" r="5.5" fill="#FFFFFF" stroke="#090C18" stroke-width="2" /></g>`;
    };

    // Chunky party popper shooting confetti up into bottom corners of last photo
    const drawPartyPopper = (x: number, y: number, flipX: number) => `
      <g transform="translate(${x}, ${y}) scale(${flipX}, 1)">
        <polygon points="-24,18 16,-24 34,2" fill="#FBBF24" stroke="#090C18" stroke-width="3.2" stroke-linejoin="round" />
        <line x1="-10" y1="4" x2="18" y2="-4" stroke="#EF4444" stroke-width="4" />
        <line x1="-2" y1="-4" x2="22" y2="-10" stroke="#38BDF8" stroke-width="4" />
        <path d="M 24 -22 Q 42 -48 56 -36" fill="none" stroke="#F472B6" stroke-width="3.5" stroke-linecap="round" />
        <path d="M 32 -12 Q 56 -26 68 -14" fill="none" stroke="#38BDF8" stroke-width="3.5" stroke-linecap="round" />
        <circle cx="38" cy="-42" r="5" fill="#FDE047" stroke="#090C18" stroke-width="2" />
        <circle cx="58" cy="-24" r="4.5" fill="#EF4444" stroke="#090C18" stroke-width="2" />
        <rect x="44" y="-56" width="9" height="9" rx="2" fill="#34D399" stroke="#090C18" stroke-width="2" transform="rotate(24 48 -52)" />
      </g>
    `;

    const slotBorders = slots
      .map(
        (s) =>
          `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="${s.borderRadius}" fill="none" stroke="#FBBF24" stroke-width="3.5" />`
      )
      .join('');

    const gapChevrons = gapMidpoints
      .map(
        (gy) => `
        <g transform="translate(${width / 2}, ${gy.toFixed(1)})">
          <line x1="-170" y1="0" x2="-28" y2="0" stroke="#FBBF24" stroke-width="1.5" opacity="0.65" />
          <line x1="28" y1="0" x2="170" y2="0" stroke="#FBBF24" stroke-width="1.5" opacity="0.65" />
          ${drawPurikuraSparkle(0, 0, 12, '#FDE047', '#090C18')}
        </g>
      `
      )
      .join('');

    const middleTouches = middleSlots
      .map((slot, idx) =>
        idx % 2 === 0
          ? `${drawPurikuraSparkle(slot.x + 14, slot.y + 18, 19, '#FDE047', '#090C18')}${drawPurikuraSparkle(slot.x + slot.width - 14, slot.y + slot.height - 18, 14, '#38BDF8', '#090C18')}`
          : `${drawPurikuraSparkle(slot.x + slot.width - 14, slot.y + 18, 19, '#F472B6', '#090C18')}${drawPurikuraSparkle(slot.x + 14, slot.y + slot.height - 18, 14, '#FDE047', '#090C18')}`
      )
      .join('');

    themeExtras = `
      <g id="nye-midnight">
        <g mask="url(#mask-midnight)">
          <rect x="0" y="0" width="${width}" height="${height}" fill="url(#midnight-sky)" />
        </g>
        <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="12" fill="none" stroke="#FBBF24" stroke-width="3.5" />
        ${slotBorders}
        ${gapChevrons}
        <!-- TOP OVERLAP: Bold bursting fireworks on top corners + glowing 2027 marquee crest overlapping top bezel -->
        ${drawRetroFirework(topLeftX + 22, topY + 26, 30, '#FDE047', '#38BDF8')}
        ${drawRetroFirework(topRightX - 22, topY + 26, 30, '#F472B6', '#FDE047')}
        <g transform="translate(${width / 2}, ${topY - 2})">
          <rect x="-86" y="-20" width="172" height="38" rx="19" fill="#0C0F1A" stroke="#FDE047" stroke-width="3.8" />
          <text x="0" y="7" text-anchor="middle" font-family="'Fredoka', sans-serif" font-size="22" font-weight="700" letter-spacing="5" fill="#FDE047">2027</text>
        </g>
        ${middleTouches}
        <!-- BOTTOM OVERLAP: Party poppers shooting confetti + fireworks into bottom corners of last photo -->
        ${drawPartyPopper(botLeftX + 26, botY - 8, 1)}
        ${drawPartyPopper(botRightX - 26, botY - 8, -1)}
      </g>
    `;
  } else if (template.theme === 'nye-champagne') {
    // ─────────────────────────────────────────────────────────────────────────
    // 6. CHAMPAGNE TOAST — Clinking Flutes, Disco Ball & Bubbling Prosecco Overlap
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

    // Glossy purikura champagne bubble helper
    const drawBubble = (cx: number, cy: number, r: number) => `
      <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)})">
        <circle cx="0" cy="0" r="${r}" fill="#FEF3C7" fill-opacity="0.72" stroke="#B45309" stroke-width="2.4" />
        <circle cx="${(-r * 0.32).toFixed(1)}" cy="${(-r * 0.32).toFixed(1)}" r="${(r * 0.28).toFixed(1)}" fill="#FFFFFF" />
      </g>
    `;

    // Chunky disco ball hanging into top-right corner of photo 1
    const discoBallOverlap = `
      <g transform="translate(${topRightX - 32}, ${topY + 46})">
        <line x1="0" y1="-48" x2="0" y2="-24" stroke="#854D0E" stroke-width="2.8" />
        <circle cx="0" cy="0" r="24" fill="#E2E8F0" stroke="#334155" stroke-width="3.2" />
        <path d="M -22 -8 H 22 M -24 0 H 24 M -22 8 H 22 M -10 -22 V 22 M 0 -24 V 24 M 10 -22 V 22" stroke="#64748B" stroke-width="1.6" />
        <rect x="-10" y="-8" width="10" height="8" fill="#FFFFFF" />
        <rect x="0" y="0" width="10" height="8" fill="#FEF08A" />
        ${drawPurikuraSparkle(-22, -16, 12, '#FDE047', '#854D0E')}
        ${drawPurikuraSparkle(22, 16, 10, '#FFFFFF', '#334155')}
      </g>
    `;

    // Chunky clinking champagne flutes rising up over bottom-left corner of last photo
    const clinkingFlutesOverlap = `
      <g transform="translate(${botLeftX + 48}, ${botY - 10})">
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
        <!-- Clink splash -->
        <path d="M 0 -76 V -60 M -12 -68 L -5 -58 M 12 -68 L 5 -58" stroke="#F59E0B" stroke-width="3.5" stroke-linecap="round" />
      </g>
    `;

    const slotBorders = slots
      .map(
        (s) =>
          `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="${s.borderRadius}" fill="none" stroke="#B45309" stroke-width="3.2" />`
      )
      .join('');

    const middleTouches = middleSlots
      .map((slot, idx) =>
        idx % 2 === 0
          ? `${drawBubble(slot.x + 14, slot.y + 22, 12)}${drawBubble(slot.x + 28, slot.y + 42, 7)}${drawPurikuraSparkle(slot.x + slot.width - 14, slot.y + slot.height - 16, 15, '#FBBF24', '#78350F')}`
          : `${drawBubble(slot.x + slot.width - 14, slot.y + 22, 12)}${drawBubble(slot.x + slot.width - 28, slot.y + 42, 7)}${drawPurikuraSparkle(slot.x + 14, slot.y + slot.height - 16, 15, '#FBBF24', '#78350F')}`
      )
      .join('');

    themeExtras = `
      <g id="nye-champagne">
        <g mask="url(#mask-champagne)">
          <rect x="0" y="0" width="${width}" height="${height}" fill="url(#champagne-stock)" />
        </g>
        <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="14" fill="none" stroke="#B45309" stroke-width="3.2" />
        ${slotBorders}
        <!-- TOP OVERLAP: Party streamers + tilted CHEERS! sticker + hanging disco ball -->
        <g transform="translate(${topLeftX + 26}, ${topY + 26})">
          <path d="M -18 -20 Q 10 -4 -6 22" fill="none" stroke="#F59E0B" stroke-width="4.5" stroke-linecap="round" />
          <path d="M 4 -24 Q 24 0 12 24" fill="none" stroke="#F472B6" stroke-width="4" stroke-linecap="round" />
          ${drawBubble(14, 6, 10)}
          ${drawPurikuraSparkle(-8, 18, 13, '#FDE047', '#78350F')}
        </g>
        ${discoBallOverlap}
        <g transform="translate(${width / 2}, ${topY - 2}) rotate(2)">
          <rect x="-102" y="-17" width="204" height="32" rx="16" fill="#FDE68A" stroke="#78350F" stroke-width="3.2" />
          <text x="0" y="5" text-anchor="middle" font-family="'Fredoka', sans-serif" font-size="14" font-weight="700" letter-spacing="3" fill="#78350F">CHEERS 2027!</text>
        </g>
        ${middleTouches}
        <!-- BOTTOM OVERLAP: Clinking champagne flutes on bottom-left + bubbly sparkle cluster on bottom-right -->
        ${clinkingFlutesOverlap}
        <g transform="translate(${botRightX - 36}, ${botY - 14})">
          ${drawBubble(-14, 14, 15)}
          ${drawBubble(12, 2, 11)}
          ${drawBubble(-4, -18, 8)}
          ${drawPurikuraSparkle(8, -22, 16, '#FDE047', '#78350F')}
          ${drawPurikuraSparkle(-24, -6, 11, '#F472B6', '#78350F')}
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
