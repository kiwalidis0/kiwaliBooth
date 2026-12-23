import type { LayoutConfig, TemplateTheme } from '../types/photobooth';

export interface AnimalFrameRenderResult {
  defs: string;
  extras: string;
  brandColor: string;
}

function buildMask(layout: LayoutConfig, maskId: string): string {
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

function getGapMidpoints(layout: LayoutConfig): number[] {
  const midpoints: number[] = [];
  for (let i = 0; i < layout.slots.length - 1; i++) {
    const curr = layout.slots[i];
    const next = layout.slots[i + 1];
    midpoints.push((curr.y + curr.height + next.y) / 2);
  }
  return midpoints;
}

/**
 * Computes diagonal anchor coordinates that work across single, double, triple, and classic4 layouts.
 * - Multi-slot strips anchor Hero 1 on the central slot divider seam and Hero 2 on the opposite bottom corner.
 * - Single-slot Polaroid anchors Hero 1 on the upper-mid outer edge and Hero 2 on the opposite bottom corner.
 */
function getDiagonalAnchors(layout: LayoutConfig) {
  const { width, height, slots } = layout;
  const firstSlot = slots[0];
  const lastSlot = slots[slots.length - 1];
  const gaps = getGapMidpoints(layout);
  const ws = width / 600;
  const heroMul = ws > 1 ? 1.12 : 1;

  const topY = firstSlot ? firstSlot.y : 56;
  const topLeftX = firstSlot ? firstSlot.x : 50;
  const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
  const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
  const botLeftX = lastSlot ? lastSlot.x : 50;
  const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;

  // Choose the visual center seam on multi-slot strips (double -> 0, triple -> 0, classic4 -> 1)
  const heroGapIndex = gaps.length === 0 ? -1 : gaps.length === 2 ? 0 : Math.floor(gaps.length / 2);
  const midHeroY =
    heroGapIndex >= 0
      ? gaps[heroGapIndex]
      : topY + (firstSlot ? firstSlot.height * 0.44 : 310);

  const otherGaps = gaps
    .map((y, index) => ({ y, index }))
    .filter((entry) => entry.index !== heroGapIndex);

  return {
    width,
    height,
    ws,
    heroMul,
    topY,
    topLeftX,
    topRightX,
    botY,
    botLeftX,
    botRightX,
    midHeroY,
    otherGaps,
    isSingle: gaps.length === 0,
  };
}

function drawMiniSantaHat(x: number, y: number, scale: number, rot: number, outline: string): string {
  return `
    <g transform="translate(${x}, ${y}) rotate(${rot}) scale(${scale})">
      <path d="M -27 7 C -23 -24 6 -37 29 -22 C 35 -18 37 -8 33 -1 C 21 -9 14 -3 18 7 Z" fill="#EF4444" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round" />
      <path d="M -17 -8 C -9 -21 6 -26 19 -19" fill="none" stroke="#FCA5A5" stroke-width="2.2" stroke-linecap="round" opacity="0.65" />
      <rect x="-31" y="1" width="54" height="13" rx="6.5" fill="#FFFFFF" stroke="${outline}" stroke-width="2.5" />
      <circle cx="34" cy="-1" r="9.5" fill="#FFFFFF" stroke="${outline}" stroke-width="2.5" />
    </g>
  `;
}

function drawSlotOutline(layout: LayoutConfig, stroke: string, widthPx = 4): string {
  return layout.slots
    .map(
      (s) =>
        `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="${s.borderRadius}" fill="none" stroke="${stroke}" stroke-width="${widthPx}" />`
    )
    .join('');
}

function drawAccentStar(cx: number, cy: number, r: number, fill: string, stroke: string): string {
  return `
    <path
      d="M ${cx} ${cy - r} Q ${cx} ${cy} ${cx + r} ${cy} Q ${cx} ${cy} ${cx} ${cy + r} Q ${cx} ${cy} ${cx - r} ${cy} Q ${cx} ${cy} ${cx} ${cy - r} Z"
      fill="${fill}"
      stroke="${stroke}"
      stroke-width="2.8"
      stroke-linejoin="round"
    />
  `;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. YUZU CAPYBARA — Left-Middle -> Bottom-Right Diagonal, Front-Facing Capys
// ─────────────────────────────────────────────────────────────────────────────
function renderCapybaraFrame(layout: LayoutConfig): AnimalFrameRenderResult {
  const a = getDiagonalAnchors(layout);
  const { width, height, ws, heroMul, topY, topLeftX, topRightX, botY, botRightX, midHeroY, otherGaps } = a;
  const heroScale = 1.94 * heroMul;
  const outline = '#5C3317';

  const drawYuzu = (cx: number, cy: number, r: number, rot = 0) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rot})">
      <circle cx="0" cy="0" r="${r}" fill="#FB923C" stroke="${outline}" stroke-width="${Math.max(2.6, r * 0.085).toFixed(1)}" />
      <circle cx="${(r * 0.14).toFixed(1)}" cy="${(r * 0.18).toFixed(1)}" r="${(r * 0.62).toFixed(1)}" fill="#F97316" opacity="0.25" />
      <circle cx="${(-r * 0.34).toFixed(1)}" cy="${(-r * 0.3).toFixed(1)}" r="${(r * 0.22).toFixed(1)}" fill="#FFEDD5" opacity="0.95" />
      <path d="M 0 ${-r} Q ${(r * 0.48).toFixed(1)} ${(-r - r * 0.5).toFixed(1)} ${(r * 0.86).toFixed(1)} ${(-r - r * 0.14).toFixed(1)} Q ${(r * 0.45).toFixed(1)} ${(-r + r * 0.12).toFixed(1)} 0 ${-r} Z" fill="#22C55E" stroke="#14532D" stroke-width="${Math.max(2.3, r * 0.075).toFixed(1)}" stroke-linejoin="round" />
      <path d="M 0 ${-r} Q ${(-r * 0.3).toFixed(1)} ${(-r - r * 0.34).toFixed(1)} ${(-r * 0.54).toFixed(1)} ${(-r - r * 0.1).toFixed(1)} Q ${(-r * 0.24).toFixed(1)} ${(-r + r * 0.08).toFixed(1)} 0 ${-r} Z" fill="#4ADE80" stroke="#14532D" stroke-width="${Math.max(2, r * 0.065).toFixed(1)}" stroke-linejoin="round" />
    </g>
  `;

  // Clean front-facing boxy-cute Capybara: calm eyes clearly above centered dark-brown snout, blush outside snout
  const drawFrontCapybara = (cx: number, cy: number, scale: number, withScarf: boolean) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${scale.toFixed(2)})">
      <!-- Plump cozy body -->
      <ellipse cx="0" cy="14" rx="35" ry="26" fill="#B97A45" stroke="${outline}" stroke-width="2.6" />
      <ellipse cx="0" cy="18" rx="22" ry="15" fill="#D49B6A" opacity="0.5" />
      <!-- Cute front paws -->
      <ellipse cx="-16" cy="30" rx="10" ry="7" fill="#9A5B2C" stroke="${outline}" stroke-width="2.4" />
      <ellipse cx="16" cy="30" rx="10" ry="7" fill="#9A5B2C" stroke="${outline}" stroke-width="2.4" />
      <!-- Symmetrical rounded ears -->
      <ellipse cx="-27" cy="-42" rx="9.5" ry="11.5" transform="rotate(-14 -27 -42)" fill="#9A5B2C" stroke="${outline}" stroke-width="2.5" />
      <ellipse cx="-27" cy="-41" rx="4.5" ry="5.5" transform="rotate(-14 -27 -41)" fill="#FDBA74" opacity="0.65" />
      <ellipse cx="27" cy="-42" rx="9.5" ry="11.5" transform="rotate(14 27 -42)" fill="#9A5B2C" stroke="${outline}" stroke-width="2.5" />
      <ellipse cx="27" cy="-41" rx="4.5" ry="5.5" transform="rotate(14 27 -41)" fill="#FDBA74" opacity="0.65" />
      <!-- Centered boxy-round capybara head -->
      <rect x="-36" y="-44" width="72" height="50" rx="23" fill="#C6884F" stroke="${outline}" stroke-width="2.6" />
      <!-- Centered snout clearly below the eyes -->
      <ellipse cx="0" cy="-10" rx="16.5" ry="11.5" fill="#9A5B2C" stroke="${outline}" stroke-width="2.2" />
      <!-- Calm zen closed eyes cleanly above & outside the snout -->
      <path d="M -24 -27 Q -17 -32 -10 -27" fill="none" stroke="${outline}" stroke-width="2.6" stroke-linecap="round" />
      <path d="M 10 -27 Q 17 -32 24 -27" fill="none" stroke="${outline}" stroke-width="2.6" stroke-linecap="round" />
      <!-- Soft rosy blush cleanly on the outer cheeks -->
      <ellipse cx="-25" cy="-14" rx="6.5" ry="4" fill="#FDA4AF" opacity="0.92" />
      <ellipse cx="25" cy="-14" rx="6.5" ry="4" fill="#FDA4AF" opacity="0.92" />
      <!-- Crisp centered nose & peaceful smile inside the snout -->
      <path d="M -5.5 -14 L 0 -10 L 5.5 -14 M 0 -10 V -4.5 M -6 -3.5 Q 0 0.5 6 -3.5" fill="none" stroke="${outline}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
      ${
        withScarf
          ? `
            <rect x="-34" y="2" width="68" height="14" rx="7" fill="#DC2626" stroke="#7F1D1D" stroke-width="2.4" />
            <line x1="-16" y1="3" x2="-16" y2="15" stroke="#FEF3C7" stroke-width="3.4" />
            <line x1="2" y1="3" x2="2" y2="15" stroke="#FEF3C7" stroke-width="3.4" />
            <line x1="18" y1="3" x2="18" y2="15" stroke="#FEF3C7" stroke-width="3.4" />
            <path d="M 12 13 L 23 34 L 9 34 L 4 15 Z" fill="#DC2626" stroke="#7F1D1D" stroke-width="2.3" stroke-linejoin="round" />
            ${drawYuzu(-4, -56, 15, -8)}
            ${drawYuzu(13, -52, 9.5, 14)}
          `
          : `
            ${drawMiniSantaHat(-10, -45, 0.78, -14, outline)}
            ${drawYuzu(17, -55, 15, 10)}
          `
      }
    </g>
  `;

  // Subtle Japanese onsen wave-arc texture (bespoke to Yuzu Capybara)
  const defs = `
    ${buildMask(layout, 'mask-capybara')}
    <pattern id="capy-onsen-waves" width="56" height="28" patternUnits="userSpaceOnUse">
      <path d="M 0 18 Q 14 8 28 18 T 56 18" fill="none" stroke="#EA580C" stroke-width="1.6" opacity="0.16" />
      <path d="M 0 26 Q 14 16 28 26 T 56 26" fill="none" stroke="#92400E" stroke-width="1.2" opacity="0.11" />
    </pattern>
  `;

  const secondaryGapProps = otherGaps
    .map(({ y, index }) => {
      const rightSide = index % 2 === 0;
      return drawYuzu(rightSide ? topRightX - 18 : topLeftX + 18, y, 30 * ws, rightSide ? 16 : -16);
    })
    .join('');

  const extras = `
    <g id="holiday-capybara">
      <g mask="url(#mask-capybara)">
        <rect x="0" y="0" width="${width}" height="${height}" fill="url(#capy-onsen-waves)" />
      </g>
      <!-- Warm cedar double-line stationery frame -->
      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="18" fill="none" stroke="#92400E" stroke-width="4.2" />
      <rect x="19" y="19" width="${width - 38}" height="${height - 38}" rx="12" fill="none" stroke="#D97706" stroke-width="1.6" opacity="0.65" />
      ${drawSlotOutline(layout, '#92400E', 4)}
      <!-- Top-right balancing yuzu cluster & gentle steam curls (subordinate to hero capybaras) -->
      ${drawYuzu(topRightX - 24 * ws, topY + 26 * ws, 36 * ws, 14)}
      ${drawYuzu(topRightX - 66 * ws, topY + 52 * ws, 22 * ws, -16)}
      <path d="M ${topRightX - 96 * ws} ${topY + 62 * ws} Q ${topRightX - 108 * ws} ${topY + 42 * ws} ${topRightX - 96 * ws} ${topY + 22 * ws}" fill="none" stroke="#EA580C" stroke-width="4" stroke-linecap="round" opacity="0.72" />
      ${drawYuzu(topLeftX + 18 * ws, topY + 18 * ws, 24 * ws, -14)}
      ${secondaryGapProps}
      <!-- DIAGONAL HEROES: Left-Middle Santa Yuzu Capybara -> Bottom-Right Cozy Scarf Capybara -->
      ${drawFrontCapybara(topLeftX + 48 * ws, midHeroY - 4 * heroMul, heroScale, false)}
      ${drawFrontCapybara(botRightX - 50 * ws, botY - 26 * heroMul, heroScale, true)}
    </g>
  `;

  return { defs, extras, brandColor: '#78350F' };
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. SANTA KITTY — Right-Middle -> Bottom-Left Diagonal, Gingham Stationery
// ─────────────────────────────────────────────────────────────────────────────
function renderCatFrame(layout: LayoutConfig): AnimalFrameRenderResult {
  const a = getDiagonalAnchors(layout);
  const { width, height, ws, heroMul, topY, topLeftX, topRightX, botY, botLeftX, midHeroY, otherGaps } = a;
  const heroScale = 1.92 * heroMul;
  const outline = '#6D1D3A';

  const drawPaw = (cx: number, cy: number, scale: number, rot: number) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rot}) scale(${scale.toFixed(2)})">
      <g fill="#FB7185" stroke="${outline}" stroke-width="2.5">
        <ellipse cx="0" cy="6" rx="11.5" ry="8.8" />
        <circle cx="-11" cy="-5" r="4.6" />
        <circle cx="-3.5" cy="-10" r="4.6" />
        <circle cx="4.5" cy="-10" r="4.6" />
        <circle cx="11.5" cy="-4.5" r="4.6" />
      </g>
      <ellipse cx="0" cy="7" rx="5" ry="3.6" fill="#FECDD3" opacity="0.75" />
    </g>
  `;

  const drawBauble = (x: number, cy: number, r: number, fill: string, stripeFill: string) => `
    <g>
      <line x1="${x}" y1="10" x2="${x}" y2="${cy - r - 6}" stroke="#BE123C" stroke-width="3.6" />
      <rect x="${x - 12}" y="${cy - r - 10}" width="24" height="12" rx="4" fill="#FBBF24" stroke="${outline}" stroke-width="3" />
      <circle cx="${x}" cy="${cy}" r="${r}" fill="${fill}" stroke="${outline}" stroke-width="3.8" />
      <path d="M ${x - r + 4} ${cy - 3} Q ${x} ${cy + r * 0.4} ${x + r - 4} ${cy - 3}" fill="none" stroke="${stripeFill}" stroke-width="6" stroke-linecap="round" />
      <ellipse cx="${x - r * 0.34}" cy="${cy - r * 0.34}" rx="${r * 0.22}" ry="${r * 0.13}" transform="rotate(-32 ${x - r * 0.34} ${cy - r * 0.34})" fill="#FFFFFF" opacity="0.92" />
      <path d="M ${x} ${cy - r - 8} C ${x - 18} ${cy - r - 24} ${x - 24} ${cy - r - 4} ${x - 5} ${cy - r - 5} Z" fill="#16A34A" stroke="#14532D" stroke-width="2.4" />
      <path d="M ${x} ${cy - r - 8} C ${x + 18} ${cy - r - 24} ${x + 24} ${cy - r - 4} ${x + 5} ${cy - r - 5} Z" fill="#16A34A" stroke="#14532D" stroke-width="2.4" />
    </g>
  `;

  const drawCuteCat = (
    cx: number,
    cy: number,
    scale: number,
    furFill: string,
    patchFill: string,
    inStocking: boolean
  ) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${scale.toFixed(2)})">
      ${
        inStocking
          ? `
            <path d="M -32 -4 H 32 V 30 C 32 48 6 52 -16 48 C -36 44 -42 26 -32 16 Z" fill="#E11D48" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round" />
            <path d="M -30 14 H 30 M -34 28 H 28" stroke="#FDA4AF" stroke-width="3.4" opacity="0.7" />
            <rect x="-36" y="-12" width="72" height="16" rx="8" fill="#FFFFFF" stroke="${outline}" stroke-width="2.5" />
            <ellipse cx="-18" cy="-8" rx="9" ry="6.5" fill="${furFill}" stroke="${outline}" stroke-width="2.3" />
            <ellipse cx="18" cy="-8" rx="9" ry="6.5" fill="${furFill}" stroke="${outline}" stroke-width="2.3" />
          `
          : `
            <ellipse cx="0" cy="14" rx="33" ry="25" fill="${furFill}" stroke="${outline}" stroke-width="2.6" />
            <path d="M -25 2 Q 0 13 25 2" fill="none" stroke="#16A34A" stroke-width="7" stroke-linecap="round" />
            <circle cx="0" cy="12" r="7.2" fill="#FBBF24" stroke="${outline}" stroke-width="2.2" />
            <circle cx="-2" cy="10" r="2" fill="#FFFFFF" />
            <ellipse cx="-19" cy="24" rx="9" ry="6.5" fill="${furFill}" stroke="${outline}" stroke-width="2.3" />
            <ellipse cx="19" cy="24" rx="9" ry="6.5" fill="${furFill}" stroke="${outline}" stroke-width="2.3" />
          `
      }
      <polygon points="-32,-38 -36,-72 -8,-52" fill="${furFill}" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round" />
      <polygon points="-28,-44 -30,-62 -14,-50" fill="#FDA4AF" />
      <polygon points="32,-38 36,-72 8,-52" fill="${patchFill}" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round" />
      <polygon points="28,-44 30,-62 14,-50" fill="#FDA4AF" />
      <ellipse cx="0" cy="-34" rx="36" ry="30" fill="${furFill}" stroke="${outline}" stroke-width="2.6" />
      <path d="M 8 -62 C 26 -58 34 -46 34 -34 C 22 -36 10 -46 8 -62 Z" fill="${patchFill}" opacity="0.88" />
      <circle cx="-13" cy="-35" r="5.5" fill="${outline}" />
      <circle cx="-15" cy="-37" r="2.2" fill="#FFFFFF" />
      <circle cx="13" cy="-35" r="5.5" fill="${outline}" />
      <circle cx="11" cy="-37" r="2.2" fill="#FFFFFF" />
      <ellipse cx="-22" cy="-26" rx="7.5" ry="4.5" fill="#FDA4AF" opacity="0.92" />
      <ellipse cx="22" cy="-26" rx="7.5" ry="4.5" fill="#FDA4AF" opacity="0.92" />
      <polygon points="-3.8,-29 3.8,-29 0,-25" fill="#FB7185" />
      <path d="M -8 -22 Q -4 -17 0 -22 Q 4 -17 8 -22" fill="none" stroke="${outline}" stroke-width="2.2" stroke-linecap="round" />
      <path d="M -30 -30 L -43 -33 M -30 -24 L -43 -23 M 30 -30 L 43 -33 M 30 -24 L 43 -23" stroke="${outline}" stroke-width="2.1" stroke-linecap="round" />
      ${drawMiniSantaHat(0, -61, 0.82, inStocking ? -10 : 10, outline)}
    </g>
  `;

  // Subtle blush gingham stationery texture (bespoke to Santa Kitty)
  const defs = `
    ${buildMask(layout, 'mask-cat')}
    <pattern id="cat-gingham" width="32" height="32" patternUnits="userSpaceOnUse">
      <rect width="16" height="32" fill="#FDA4AF" opacity="0.16" />
      <rect width="32" height="16" fill="#FDA4AF" opacity="0.16" />
    </pattern>
  `;

  const secondaryGapProps = otherGaps
    .map(({ y, index }) => {
      const leftSide = index % 2 === 0;
      return drawPaw(leftSide ? topLeftX + 18 : topRightX - 18, y, 1.75 * ws, leftSide ? -18 : 18);
    })
    .join('');

  const extras = `
    <g id="holiday-cat">
      <g mask="url(#mask-cat)">
        <rect x="0" y="0" width="${width}" height="${height}" fill="url(#cat-gingham)" />
      </g>
      <!-- Crimson stitched border -->
      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="18" fill="none" stroke="#BE123C" stroke-width="4.2" />
      <rect x="19" y="19" width="${width - 38}" height="${height - 38}" rx="12" fill="none" stroke="#FB7185" stroke-width="1.8" stroke-dasharray="9 7" opacity="0.7" />
      ${drawSlotOutline(layout, '#BE123C', 4)}
      <!-- Dangling top-left crimson & gold baubles -->
      ${drawBauble(topLeftX + 38 * ws, topY + 66 * ws, 36 * ws, '#E11D48', '#FDE047')}
      ${drawBauble(topLeftX + 104 * ws, topY + 34 * ws, 23 * ws, '#FBBF24', '#E11D48')}
      ${drawPaw(topRightX - 24 * ws, topY + 28 * ws, 1.7 * ws, 20)}
      ${secondaryGapProps}
      <!-- DIAGONAL HEROES: Right-Middle Ginger Bell Kitty -> Bottom-Left Stocking Santa Kitty -->
      ${drawCuteCat(topRightX - 50 * ws, midHeroY + 6 * heroMul, heroScale, '#FDBA74', '#FB923C', false)}
      ${drawCuteCat(botLeftX + 54 * ws, botY - 34 * heroMul, heroScale, '#FFFDF9', '#FDBA74', true)}
    </g>
  `;

  return { defs, extras, brandColor: '#881337' };
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. REINDEER PUP — Right-Middle -> Bottom-Left Diagonal, Cozy Cabin Plaid
// ─────────────────────────────────────────────────────────────────────────────
function renderDogFrame(layout: LayoutConfig): AnimalFrameRenderResult {
  const a = getDiagonalAnchors(layout);
  const { width, height, ws, heroMul, topY, topLeftX, topRightX, botY, botLeftX, midHeroY, otherGaps } = a;
  const heroScale = 1.92 * heroMul;
  const outline = '#5C2314';

  const drawCandyBone = (cx: number, cy: number, scale: number, rot: number) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rot}) scale(${scale.toFixed(2)})">
      <rect x="-20" y="-8" width="40" height="16" rx="7" fill="#FFFFFF" stroke="${outline}" stroke-width="2.6" />
      <circle cx="-21" cy="-7" r="8" fill="#FFFFFF" stroke="${outline}" stroke-width="2.6" />
      <circle cx="-21" cy="7" r="8" fill="#FFFFFF" stroke="${outline}" stroke-width="2.6" />
      <circle cx="21" cy="-7" r="8" fill="#FFFFFF" stroke="${outline}" stroke-width="2.6" />
      <circle cx="21" cy="7" r="8" fill="#FFFFFF" stroke="${outline}" stroke-width="2.6" />
      <line x1="-10" y1="-7" x2="-5" y2="7" stroke="#EF4444" stroke-width="4" />
      <line x1="0" y1="-7" x2="5" y2="7" stroke="#16A34A" stroke-width="4" />
      <line x1="10" y1="-7" x2="15" y2="7" stroke="#EF4444" stroke-width="4" />
    </g>
  `;

  const drawReindeerPup = (cx: number, cy: number, scale: number, withAntlers: boolean) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${scale.toFixed(2)})">
      <ellipse cx="0" cy="14" rx="34" ry="26" fill="#F5C07B" stroke="${outline}" stroke-width="2.6" />
      <ellipse cx="-19" cy="28" rx="10" ry="7" fill="#F5C07B" stroke="${outline}" stroke-width="2.3" />
      <ellipse cx="19" cy="28" rx="10" ry="7" fill="#F5C07B" stroke="${outline}" stroke-width="2.3" />
      <path d="M 0 4 L -18 -5 V 13 Z M 0 4 L 18 -5 V 13 Z" fill="#16A34A" stroke="#14532D" stroke-width="2.2" stroke-linejoin="round" />
      <circle cx="0" cy="4" r="5.4" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.1" />
      ${
        withAntlers
          ? `
            <path d="M -16 -58 C -22 -84 -36 -88 -40 -76 M -28 -76 L -24 -92" fill="none" stroke="#7C2D12" stroke-width="6.4" stroke-linecap="round" />
            <path d="M 16 -58 C 22 -84 36 -88 40 -76 M 28 -76 L 24 -92" fill="none" stroke="#7C2D12" stroke-width="6.4" stroke-linecap="round" />
            <circle cx="-40" cy="-68" r="6.8" fill="#EF4444" stroke="${outline}" stroke-width="2.1" />
            <circle cx="-42" cy="-70" r="2.1" fill="#FFFFFF" />
            <circle cx="40" cy="-68" r="6.8" fill="#FBBF24" stroke="${outline}" stroke-width="2.1" />
            <circle cx="38" cy="-70" r="2.1" fill="#FFFFFF" />
          `
          : drawMiniSantaHat(0, -59, 0.84, 12, outline)
      }
      <ellipse cx="-35" cy="-24" rx="13" ry="24" transform="rotate(14 -35 -24)" fill="#C2783C" stroke="${outline}" stroke-width="2.6" />
      <ellipse cx="35" cy="-24" rx="13" ry="24" transform="rotate(-14 35 -24)" fill="#C2783C" stroke="${outline}" stroke-width="2.6" />
      <ellipse cx="0" cy="-34" rx="35" ry="30" fill="#FAD29C" stroke="${outline}" stroke-width="2.6" />
      <ellipse cx="0" cy="-22" rx="19" ry="13.5" fill="#FFF8EB" />
      <circle cx="-13" cy="-38" r="5.5" fill="${outline}" />
      <circle cx="-15" cy="-40" r="2.2" fill="#FFFFFF" />
      <circle cx="13" cy="-38" r="5.5" fill="${outline}" />
      <circle cx="11" cy="-40" r="2.2" fill="#FFFFFF" />
      <ellipse cx="-22" cy="-28" rx="7.2" ry="4.4" fill="#FDA4AF" opacity="0.92" />
      <ellipse cx="22" cy="-28" rx="7.2" ry="4.4" fill="#FDA4AF" opacity="0.92" />
      <circle cx="0" cy="-27" r="${withAntlers ? 8 : 5.8}" fill="${withAntlers ? '#EF4444' : outline}" stroke="${outline}" stroke-width="2.2" />
      <circle cx="-2.2" cy="-29" r="2.2" fill="#FFFFFF" />
      <path d="M -8 -18 Q 0 -12.5 8 -18" fill="none" stroke="${outline}" stroke-width="2.3" stroke-linecap="round" />
      <path d="M -4.8 -16 Q 0 -4 4.8 -16 Z" fill="#FB7185" stroke="${outline}" stroke-width="1.8" />
    </g>
  `;

  // Subtle cozy cabin crosshatch plaid (bespoke to Reindeer Pup)
  const defs = `
    ${buildMask(layout, 'mask-dog')}
    <pattern id="dog-plaid" width="38" height="38" patternUnits="userSpaceOnUse">
      <line x1="12" y1="0" x2="12" y2="38" stroke="#B45309" stroke-width="2" opacity="0.14" />
      <line x1="0" y1="12" x2="38" y2="12" stroke="#B45309" stroke-width="2" opacity="0.14" />
      <line x1="28" y1="0" x2="28" y2="38" stroke="#DC2626" stroke-width="1" opacity="0.13" />
      <line x1="0" y1="28" x2="38" y2="28" stroke="#DC2626" stroke-width="1" opacity="0.13" />
    </pattern>
  `;

  const secondaryGapProps = otherGaps
    .map(({ y, index }) => {
      const leftSide = index % 2 === 0;
      return drawCandyBone(leftSide ? topLeftX + 34 : topRightX - 34, y, 1.65 * ws, leftSide ? -20 : 20);
    })
    .join('');

  const extras = `
    <g id="holiday-dog">
      <g mask="url(#mask-dog)">
        <rect x="0" y="0" width="${width}" height="${height}" fill="url(#dog-plaid)" />
      </g>
      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="18" fill="none" stroke="#7C2D12" stroke-width="4.2" />
      <rect x="19" y="19" width="${width - 38}" height="${height - 38}" rx="12" fill="none" stroke="#DC2626" stroke-width="1.6" stroke-dasharray="10 7" opacity="0.58" />
      ${drawSlotOutline(layout, '#7C2D12', 4)}
      <!-- Top-left peppermint candy bone + subtle opposite star -->
      ${drawCandyBone(topLeftX + 36 * ws, topY + 34 * ws, 1.85 * ws, -24)}
      ${drawAccentStar(topRightX - 22 * ws, topY + 24 * ws, 20 * ws, '#FDE047', outline)}
      ${secondaryGapProps}
      <!-- DIAGONAL HEROES: Right-Middle Santa Pup -> Bottom-Left Rudolph Antler Pup -->
      ${drawReindeerPup(topRightX - 52 * ws, midHeroY + 6 * heroMul, heroScale, false)}
      ${drawReindeerPup(botLeftX + 60 * ws, botY - 26 * heroMul, heroScale, true)}
    </g>
  `;

  return { defs, extras, brandColor: '#7C2D12' };
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. JINGLE MONKEY — Left-Middle -> Bottom-Right Diagonal, Pine Vine & Bells
// ─────────────────────────────────────────────────────────────────────────────
function renderMonkeyFrame(layout: LayoutConfig): AnimalFrameRenderResult {
  const a = getDiagonalAnchors(layout);
  const { width, height, ws, heroMul, topY, topLeftX, topRightX, botY, botRightX, midHeroY, otherGaps } = a;
  const heroScale = 1.9 * heroMul;
  const outline = '#4A2511';

  const drawJingleBell = (cx: number, cy: number, r: number, withBow = true) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)})">
      <circle cx="0" cy="0" r="${r}" fill="#FBBF24" stroke="${outline}" stroke-width="${Math.max(3, r * 0.09).toFixed(1)}" />
      <circle cx="${(r * 0.14).toFixed(1)}" cy="${(r * 0.16).toFixed(1)}" r="${(r * 0.65).toFixed(1)}" fill="#F59E0B" opacity="0.3" />
      <line x1="${(-r * 0.6).toFixed(1)}" y1="${(r * 0.22).toFixed(1)}" x2="${(r * 0.6).toFixed(1)}" y2="${(r * 0.22).toFixed(1)}" stroke="${outline}" stroke-width="${Math.max(2.8, r * 0.09).toFixed(1)}" stroke-linecap="round" />
      <circle cx="0" cy="${(r * 0.22).toFixed(1)}" r="${(r * 0.17).toFixed(1)}" fill="${outline}" />
      <ellipse cx="${(-r * 0.34).toFixed(1)}" cy="${(-r * 0.34).toFixed(1)}" rx="${(r * 0.22).toFixed(1)}" ry="${(r * 0.13).toFixed(1)}" transform="rotate(-32 ${(-r * 0.34).toFixed(1)} ${(-r * 0.34).toFixed(1)})" fill="#FFFFFF" opacity="0.92" />
      ${
        withBow
          ? `
            <path d="M 0 ${-r} C ${(-r * 0.55).toFixed(1)} ${(-r - r * 0.44).toFixed(1)} ${(-r * 0.72).toFixed(1)} ${(-r + r * 0.1).toFixed(1)} ${(-r * 0.14).toFixed(1)} ${(-r + r * 0.08).toFixed(1)} Z" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.6" />
            <path d="M 0 ${-r} C ${(r * 0.55).toFixed(1)} ${(-r - r * 0.44).toFixed(1)} ${(r * 0.72).toFixed(1)} ${(-r + r * 0.1).toFixed(1)} ${(r * 0.14).toFixed(1)} ${(-r + r * 0.08).toFixed(1)} Z" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.6" />
            <circle cx="0" cy="${(-r + 1).toFixed(1)}" r="${(r * 0.14).toFixed(1)}" fill="#DC2626" stroke="#7F1D1D" stroke-width="2.2" />
          `
          : ''
      }
    </g>
  `;

  const drawCuteMonkey = (cx: number, cy: number, scale: number, withGift: boolean, tailSide: -1 | 1) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${scale.toFixed(2)})">
      <g transform="scale(${tailSide === 1 ? -1 : 1}, 1)">
        <path d="M -26 16 C -48 12 -51 -14 -37 -16 C -27 -16 -26 -4 -34 -2" fill="none" stroke="${outline}" stroke-width="7" stroke-linecap="round" />
        <path d="M -26 16 C -48 12 -51 -14 -37 -16 C -27 -16 -26 -4 -34 -2" fill="none" stroke="#9A5B2C" stroke-width="3.4" stroke-linecap="round" />
      </g>
      <ellipse cx="0" cy="14" rx="30" ry="24" fill="#9A5B2C" stroke="${outline}" stroke-width="2.6" />
      <ellipse cx="0" cy="16" rx="18" ry="15" fill="#FDE6C4" />
      <circle cx="-35" cy="-34" r="14" fill="#9A5B2C" stroke="${outline}" stroke-width="2.6" />
      <circle cx="-35" cy="-34" r="8" fill="#FDE6C4" />
      <circle cx="35" cy="-34" r="14" fill="#9A5B2C" stroke="${outline}" stroke-width="2.6" />
      <circle cx="35" cy="-34" r="8" fill="#FDE6C4" />
      <ellipse cx="0" cy="-34" rx="34" ry="30" fill="#9A5B2C" stroke="${outline}" stroke-width="2.6" />
      <circle cx="-11" cy="-38" r="15" fill="#FDE6C4" />
      <circle cx="11" cy="-38" r="15" fill="#FDE6C4" />
      <ellipse cx="0" cy="-22" rx="24" ry="16" fill="#FDE6C4" />
      <circle cx="-12" cy="-37" r="5.3" fill="${outline}" />
      <circle cx="-14" cy="-39" r="2.2" fill="#FFFFFF" />
      <circle cx="12" cy="-37" r="5.3" fill="${outline}" />
      <circle cx="10" cy="-39" r="2.2" fill="#FFFFFF" />
      <ellipse cx="-21" cy="-26" rx="6.6" ry="4" fill="#FDA4AF" opacity="0.92" />
      <ellipse cx="21" cy="-26" rx="6.6" ry="4" fill="#FDA4AF" opacity="0.92" />
      <circle cx="-3" cy="-27" r="2" fill="${outline}" />
      <circle cx="3" cy="-27" r="2" fill="${outline}" />
      <path d="M -11 -20 Q 0 -10 11 -20" fill="none" stroke="${outline}" stroke-width="2.4" stroke-linecap="round" />
      ${drawMiniSantaHat(0, -61, 0.84, withGift ? 10 : -10, outline)}
      ${
        withGift
          ? `
            <rect x="-21" y="-2" width="42" height="34" rx="7" fill="#EF4444" stroke="${outline}" stroke-width="2.5" />
            <rect x="-6" y="-2" width="12" height="34" fill="#FBBF24" stroke="${outline}" stroke-width="2" />
            <rect x="-21" y="10" width="42" height="9" fill="#FBBF24" stroke="${outline}" stroke-width="2" />
            <ellipse cx="-19" cy="14" rx="7.5" ry="5.5" fill="#9A5B2C" stroke="${outline}" stroke-width="2.2" />
            <ellipse cx="19" cy="14" rx="7.5" ry="5.5" fill="#9A5B2C" stroke="${outline}" stroke-width="2.2" />
          `
          : `
            <ellipse cx="-21" cy="24" rx="9" ry="6.5" fill="#9A5B2C" stroke="${outline}" stroke-width="2.3" />
            <ellipse cx="21" cy="24" rx="9" ry="6.5" fill="#9A5B2C" stroke="${outline}" stroke-width="2.3" />
          `
      }
    </g>
  `;

  // Subtle parchment diagonal pinstripe (bespoke to Jingle Monkey)
  const defs = `
    ${buildMask(layout, 'mask-monkey')}
    <pattern id="monkey-pinstripe" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
      <line x1="0" y1="0" x2="0" y2="22" stroke="#16A34A" stroke-width="1.6" opacity="0.14" />
    </pattern>
  `;

  const secondaryGapProps = otherGaps
    .map(({ y, index }) => {
      const rightSide = index % 2 === 0;
      return drawJingleBell(rightSide ? topRightX - 20 : topLeftX + 20, y, 28 * ws, true);
    })
    .join('');

  const extras = `
    <g id="holiday-monkey">
      <g mask="url(#mask-monkey)">
        <rect x="0" y="0" width="${width}" height="${height}" fill="url(#monkey-pinstripe)" />
      </g>
      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="18" fill="none" stroke="#854D0E" stroke-width="4.2" />
      ${drawSlotOutline(layout, '#854D0E', 4)}
      <!-- Draped evergreen pine vine + golden jingle bells across top edge -->
      <path d="M 10 ${topY + 18} Q ${width * 0.25} ${topY + 52} ${width * 0.5} ${topY + 10} Q ${width * 0.75} ${topY + 52} ${width - 10} ${topY + 18}" fill="none" stroke="#14532D" stroke-width="18" stroke-linecap="round" />
      <path d="M 10 ${topY + 18} Q ${width * 0.25} ${topY + 52} ${width * 0.5} ${topY + 10} Q ${width * 0.75} ${topY + 52} ${width - 10} ${topY + 18}" fill="none" stroke="#16A34A" stroke-width="11" stroke-linecap="round" />
      <path d="M 10 ${topY + 18} Q ${width * 0.25} ${topY + 52} ${width * 0.5} ${topY + 10} Q ${width * 0.75} ${topY + 52} ${width - 10} ${topY + 18}" fill="none" stroke="#4ADE80" stroke-width="3.5" stroke-dasharray="12 12" stroke-linecap="round" opacity="0.8" />
      ${drawJingleBell(topRightX - 36 * ws, topY + 46 * ws, 34 * ws, true)}
      ${drawJingleBell(topLeftX + 34 * ws, topY + 38 * ws, 25 * ws, true)}
      ${secondaryGapProps}
      <!-- DIAGONAL HEROES: Left-Middle Playful Monkey -> Bottom-Right Gift Monkey -->
      ${drawCuteMonkey(topLeftX + 62 * ws, midHeroY + 6 * heroMul, heroScale, false, -1)}
      ${drawCuteMonkey(botRightX - 62 * ws, botY - 26 * heroMul, heroScale, true, 1)}
    </g>
  `;

  return { defs, extras, brandColor: '#713F12' };
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. SNOWY PENGUIN — Left-Middle -> Bottom-Right Diagonal, Winter Drift
// ─────────────────────────────────────────────────────────────────────────────
function renderPenguinFrame(layout: LayoutConfig): AnimalFrameRenderResult {
  const a = getDiagonalAnchors(layout);
  const { width, height, ws, heroMul, topY, topLeftX, topRightX, botY, botRightX, midHeroY, otherGaps } = a;
  const heroScale = 1.94 * heroMul;
  const outline = '#1E3A5F';

  const drawFlake = (cx: number, cy: number, r: number) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)})">
      <g stroke="#0284C7" stroke-width="${Math.max(5.5, r * 0.16).toFixed(1)}" stroke-linecap="round">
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
      <circle cx="0" cy="0" r="${(r * 0.23).toFixed(1)}" fill="#E0F2FE" stroke="#0284C7" stroke-width="2.4" />
    </g>
  `;

  const drawCutePenguin = (cx: number, cy: number, scale: number, withEarmuffs: boolean) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${scale.toFixed(2)})">
      <ellipse cx="-16" cy="30" rx="12.5" ry="7.2" fill="#FB923C" stroke="${outline}" stroke-width="2.5" />
      <ellipse cx="16" cy="30" rx="12.5" ry="7.2" fill="#FB923C" stroke="${outline}" stroke-width="2.5" />
      <ellipse cx="-38" cy="0" rx="12" ry="22" transform="rotate(26 -38 0)" fill="#334155" stroke="${outline}" stroke-width="2.6" />
      <ellipse cx="38" cy="0" rx="12" ry="22" transform="rotate(-26 38 0)" fill="#334155" stroke="${outline}" stroke-width="2.6" />
      <ellipse cx="0" cy="-12" rx="38" ry="44" fill="#334155" stroke="${outline}" stroke-width="2.6" />
      <ellipse cx="0" cy="4" rx="28" ry="26" fill="#FFFFFF" />
      <circle cx="-11" cy="-22" r="16" fill="#FFFFFF" />
      <circle cx="11" cy="-22" r="16" fill="#FFFFFF" />
      <circle cx="-13" cy="-24" r="5.5" fill="${outline}" />
      <circle cx="-15" cy="-26" r="2.2" fill="#FFFFFF" />
      <circle cx="13" cy="-24" r="5.5" fill="${outline}" />
      <circle cx="11" cy="-26" r="2.2" fill="#FFFFFF" />
      <ellipse cx="-22" cy="-16" rx="7" ry="4.4" fill="#FDA4AF" opacity="0.92" />
      <ellipse cx="22" cy="-16" rx="7" ry="4.4" fill="#FDA4AF" opacity="0.92" />
      <ellipse cx="0" cy="-15" rx="9.5" ry="6.2" fill="#FB923C" stroke="${outline}" stroke-width="2.2" />
      <rect x="-32" y="-2" width="64" height="13" rx="6.5" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.4" />
      <line x1="-14" y1="-1" x2="-14" y2="10" stroke="#FFFFFF" stroke-width="3.6" />
      <line x1="6" y1="-1" x2="6" y2="10" stroke="#FFFFFF" stroke-width="3.6" />
      <path d="M 12 9 L 22 28 L 8 28 L 2 10 Z" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.3" stroke-linejoin="round" />
      ${
        withEarmuffs
          ? `
            <path d="M -36 -30 C -36 -66 36 -66 36 -30" fill="none" stroke="#F472B6" stroke-width="5.6" stroke-linecap="round" />
            <circle cx="-38" cy="-26" r="11.5" fill="#F472B6" stroke="${outline}" stroke-width="2.5" />
            <circle cx="38" cy="-26" r="11.5" fill="#F472B6" stroke="${outline}" stroke-width="2.5" />
          `
          : `
            <path d="M -28 -44 C -26 -75 26 -75 28 -44 Z" fill="#0284C7" stroke="${outline}" stroke-width="2.6" />
            <path d="M -24 -55 H 24" stroke="#BAE6FD" stroke-width="5" />
            <rect x="-32" y="-48" width="64" height="11" rx="5.5" fill="#FFFFFF" stroke="${outline}" stroke-width="2.5" />
            <circle cx="0" cy="-72" r="9.5" fill="#FFFFFF" stroke="${outline}" stroke-width="2.5" />
          `
      }
    </g>
  `;

  // Delicate staggered snowfall speckles (bespoke to Snowy Penguin)
  const defs = `
    ${buildMask(layout, 'mask-penguin')}
    <pattern id="penguin-snow-drift" width="44" height="44" patternUnits="userSpaceOnUse">
      <circle cx="10" cy="12" r="3" fill="#FFFFFF" opacity="0.88" />
      <circle cx="32" cy="26" r="2.2" fill="#38BDF8" opacity="0.24" />
      <circle cx="18" cy="36" r="1.6" fill="#0284C7" opacity="0.18" />
    </pattern>
  `;

  const secondaryGapProps = otherGaps
    .map(({ y, index }) => {
      const rightSide = index % 2 === 0;
      return drawFlake(rightSide ? topRightX - 20 : topLeftX + 20, y, 32 * ws);
    })
    .join('');

  const extras = `
    <g id="holiday-penguin">
      <g mask="url(#mask-penguin)">
        <rect x="0" y="0" width="${width}" height="${height}" fill="url(#penguin-snow-drift)" />
      </g>
      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="18" fill="none" stroke="#1E3A8A" stroke-width="4.2" />
      <rect x="19" y="19" width="${width - 38}" height="${height - 38}" rx="12" fill="none" stroke="#38BDF8" stroke-width="1.6" opacity="0.65" />
      ${drawSlotOutline(layout, '#1E3A8A', 4)}
      <!-- Sculpted snowbank top cornice + crisp crystal flakes -->
      <path d="M 10 ${topY + 26} Q ${width * 0.18} ${topY + 56} ${width * 0.38} ${topY + 18} Q ${width * 0.56} ${topY + 42} ${width * 0.74} ${topY + 16} Q ${width * 0.88} ${topY + 46} ${width - 10} ${topY + 24} V 10 H 10 Z" fill="#FFFFFF" stroke="${outline}" stroke-width="3.6" stroke-linejoin="round" />
      ${drawFlake(topRightX - 30 * ws, topY + 38 * ws, 40 * ws)}
      ${drawFlake(topLeftX + 26 * ws, topY + 28 * ws, 24 * ws)}
      ${secondaryGapProps}
      <!-- DIAGONAL HEROES: Left-Middle Earmuff Penguin -> Bottom-Right Knit-Beanie Penguin -->
      ${drawCutePenguin(topLeftX + 58 * ws, midHeroY - 2 * heroMul, heroScale, true)}
      ${drawCutePenguin(botRightX - 58 * ws, botY - 34 * heroMul, heroScale, false)}
    </g>
  `;

  return { defs, extras, brandColor: '#1E3A8A' };
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. FESTIVE PIGGY — Right-Middle -> Bottom-Left Diagonal, Rose Stationery
// ─────────────────────────────────────────────────────────────────────────────
function renderPigFrame(layout: LayoutConfig): AnimalFrameRenderResult {
  const a = getDiagonalAnchors(layout);
  const { width, height, ws, heroMul, topY, topLeftX, topRightX, botY, botLeftX, midHeroY, otherGaps } = a;
  const heroScale = 1.94 * heroMul;
  const outline = '#831843';

  const drawCandyHeart = (cx: number, cy: number, scale: number, fill: string, rot = 0) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rot}) scale(${scale.toFixed(2)})">
      <path d="M 0 -6 C -8 -18 -24 -12 -22 2 C -20 14 0 24 0 24 C 0 24 20 14 22 2 C 24 -12 8 -18 0 -6 Z" fill="${fill}" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round" />
      <ellipse cx="-9.5" cy="-4" rx="4.2" ry="2.6" transform="rotate(-32 -9.5 -4)" fill="#FFFFFF" opacity="0.9" />
    </g>
  `;

  const drawCutePig = (cx: number, cy: number, scale: number, withCocoa: boolean) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${scale.toFixed(2)})">
      <ellipse cx="0" cy="14" rx="34" ry="26" fill="${withCocoa ? '#16A34A' : '#FBCFE8'}" stroke="${outline}" stroke-width="2.6" />
      ${
        withCocoa
          ? `<path d="M -28 12 L -18 4 L -8 12 L 2 4 L 12 12 L 22 4 L 28 12" fill="none" stroke="#FEF3C7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />`
          : `
            <rect x="-26" y="-4" width="52" height="12" rx="6" fill="#E11D48" stroke="#831843" stroke-width="2.3" />
            <line x1="-10" y1="-3" x2="-10" y2="7" stroke="#FFFFFF" stroke-width="3.2" />
            <line x1="8" y1="-3" x2="8" y2="7" stroke="#FFFFFF" stroke-width="3.2" />
            <ellipse cx="-18" cy="24" rx="9" ry="6.5" fill="#F9A8D4" stroke="${outline}" stroke-width="2.3" />
            <ellipse cx="18" cy="24" rx="9" ry="6.5" fill="#F9A8D4" stroke="${outline}" stroke-width="2.3" />
          `
      }
      <path d="M -30 -44 C -42 -66 -18 -72 -12 -52 Z" fill="#F9A8D4" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round" />
      <path d="M 30 -44 C 42 -66 18 -72 12 -52 Z" fill="#F9A8D4" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round" />
      <ellipse cx="0" cy="-32" rx="36" ry="30" fill="#FBCFE8" stroke="${outline}" stroke-width="2.6" />
      <circle cx="-14" cy="-38" r="5.3" fill="${outline}" />
      <circle cx="-16" cy="-40" r="2.2" fill="#FFFFFF" />
      <circle cx="14" cy="-38" r="5.3" fill="${outline}" />
      <circle cx="12" cy="-40" r="2.2" fill="#FFFFFF" />
      <ellipse cx="-24" cy="-26" rx="7.2" ry="4.4" fill="#F472B6" opacity="0.78" />
      <ellipse cx="24" cy="-26" rx="7.2" ry="4.4" fill="#F472B6" opacity="0.78" />
      <ellipse cx="0" cy="-25" rx="15" ry="11" fill="#F472B6" stroke="${outline}" stroke-width="2.3" />
      <ellipse cx="-5.2" cy="-25" rx="2.6" ry="4" fill="${outline}" />
      <ellipse cx="5.2" cy="-25" rx="2.6" ry="4" fill="${outline}" />
      <path d="M -6.5 -12 Q 0 -5.5 6.5 -12" fill="none" stroke="${outline}" stroke-width="2.2" stroke-linecap="round" />
      ${drawMiniSantaHat(0, -59, 0.84, withCocoa ? 10 : -12, outline)}
      ${
        withCocoa
          ? `
            <g transform="translate(-26, 8)">
              <path d="M 14 -6 C 24 -6 24 10 14 10" fill="none" stroke="${outline}" stroke-width="3.2" />
              <rect x="-14" y="-12" width="28" height="28" rx="6" fill="#E11D48" stroke="${outline}" stroke-width="2.4" />
              <circle cx="-5" cy="-13" r="5" fill="#FFFFFF" stroke="${outline}" stroke-width="1.9" />
              <circle cx="4.5" cy="-14" r="5" fill="#FFFFFF" stroke="${outline}" stroke-width="1.9" />
              <path d="M -4 -22 Q -8 -29 -2 -34 M 5 -23 Q 9 -30 4 -35" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.9" />
            </g>
          `
          : ''
      }
    </g>
  `;

  // Dainty rose stationery vertical stripes (bespoke to Festive Piggy)
  const defs = `
    ${buildMask(layout, 'mask-pig')}
    <pattern id="pig-stripes" width="24" height="24" patternUnits="userSpaceOnUse">
      <rect x="0" y="0" width="8" height="24" fill="#F9A8D4" opacity="0.22" />
    </pattern>
  `;

  const secondaryGapProps = otherGaps
    .map(({ y, index }) => {
      const leftSide = index % 2 === 0;
      return drawCandyHeart(leftSide ? topLeftX + 20 : topRightX - 20, y, 1.6 * ws, leftSide ? '#FB7185' : '#F472B6', leftSide ? -14 : 14);
    })
    .join('');

  const extras = `
    <g id="holiday-pig">
      <g mask="url(#mask-pig)">
        <rect x="0" y="0" width="${width}" height="${height}" fill="url(#pig-stripes)" />
      </g>
      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="18" fill="none" stroke="#DB2777" stroke-width="4.2" />
      <rect x="19" y="19" width="${width - 38}" height="${height - 38}" rx="12" fill="none" stroke="#F472B6" stroke-width="1.8" stroke-dasharray="6 6" opacity="0.72" />
      ${drawSlotOutline(layout, '#DB2777', 4)}
      <!-- Top-left glossy candy hearts + subtle top-right sparkle -->
      ${drawCandyHeart(topLeftX + 28 * ws, topY + 36 * ws, 1.85 * ws, '#FB7185', -16)}
      ${drawCandyHeart(topLeftX + 74 * ws, topY + 62 * ws, 1.05 * ws, '#F472B6', 18)}
      ${drawAccentStar(topRightX - 22 * ws, topY + 24 * ws, 20 * ws, '#FDE047', outline)}
      ${secondaryGapProps}
      <!-- DIAGONAL HEROES: Right-Middle Hot-Cocoa Sweater Piggy -> Bottom-Left Santa Scarf Piggy -->
      ${drawCutePig(topRightX - 50 * ws, midHeroY + 6 * heroMul, heroScale, true)}
      ${drawCutePig(botLeftX + 52 * ws, botY - 26 * heroMul, heroScale, false)}
    </g>
  `;

  return { defs, extras, brandColor: '#9D174D' };
}

export function renderHolidayAnimalFrame(
  theme: TemplateTheme,
  layout: LayoutConfig
): AnimalFrameRenderResult | null {
  switch (theme) {
    case 'holiday-capybara':
      return renderCapybaraFrame(layout);
    case 'holiday-cat':
      return renderCatFrame(layout);
    case 'holiday-dog':
      return renderDogFrame(layout);
    case 'holiday-monkey':
      return renderMonkeyFrame(layout);
    case 'holiday-penguin':
      return renderPenguinFrame(layout);
    case 'holiday-pig':
      return renderPigFrame(layout);
    default:
      return null;
  }
}
