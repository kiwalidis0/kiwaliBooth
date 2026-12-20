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

function drawCuteSparkle(cx: number, cy: number, r: number, fill: string, stroke: string): string {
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

function drawStickerBanner(
  cx: number,
  cy: number,
  label: string,
  fill: string,
  stroke: string,
  textColor: string,
  rot: number
): string {
  return `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rot})">
      <rect x="-142" y="-26" width="284" height="48" rx="24" fill="#FFFFFF" />
      <rect x="-136" y="-21" width="272" height="38" rx="19" fill="${fill}" stroke="${stroke}" stroke-width="3.8" />
      <text x="0" y="7" text-anchor="middle" font-family="'Fredoka', sans-serif" font-size="20" font-weight="700" letter-spacing="2.4" fill="${textColor}">${label}</text>
    </g>
  `;
}

function drawMiniSantaHat(x: number, y: number, scale: number, rot: number, outline: string): string {
  return `
    <g transform="translate(${x}, ${y}) rotate(${rot}) scale(${scale})">
      <path d="M -26 6 C -22 -24 6 -36 28 -22 C 34 -18 36 -8 32 -2 C 20 -10 14 -4 18 6 Z" fill="#EF4444" stroke="${outline}" stroke-width="3.2" stroke-linejoin="round" />
      <rect x="-30" y="0" width="52" height="13" rx="6.5" fill="#FFFFFF" stroke="${outline}" stroke-width="3" />
      <circle cx="33" cy="-2" r="9" fill="#FFFFFF" stroke="${outline}" stroke-width="3" />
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

// ─────────────────────────────────────────────────────────────────────────────
// 1. YUZU CAPYBARA — Bold Big Capybaras, Floating Yuzu & Steam Swirls
// ─────────────────────────────────────────────────────────────────────────────
function renderCapybaraFrame(layout: LayoutConfig): AnimalFrameRenderResult {
  const { width, height, slots } = layout;
  const firstSlot = slots[0];
  const lastSlot = slots[slots.length - 1];
  const gaps = getGapMidpoints(layout);

  const topY = firstSlot ? firstSlot.y : 56;
  const topLeftX = firstSlot ? firstSlot.x : 50;
  const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
  const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
  const botLeftX = lastSlot ? lastSlot.x : 50;
  const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;
  const outline = '#5C3317';

  const drawYuzu = (cx: number, cy: number, r: number, rot = 0) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rot})">
      <circle cx="0" cy="0" r="${r}" fill="#FB923C" stroke="${outline}" stroke-width="3.4" />
      <circle cx="${(-r * 0.32).toFixed(1)}" cy="${(-r * 0.28).toFixed(1)}" r="${(r * 0.24).toFixed(1)}" fill="#FED7AA" opacity="0.95" />
      <path d="M 0 ${-r} Q 14 ${-r - 16} 24 ${-r - 5} Q 14 ${-r + 3} 0 ${-r} Z" fill="#22C55E" stroke="#14532D" stroke-width="2.6" stroke-linejoin="round" />
    </g>
  `;

  const drawCapybara = (cx: number, cy: number, scale: number, flipX: number, withScarf: boolean) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${(flipX * scale).toFixed(2)}, ${scale.toFixed(2)})">
      <ellipse cx="-6" cy="4" rx="44" ry="34" fill="#B97A45" stroke="${outline}" stroke-width="3.4" />
      <ellipse cx="-30" cy="-42" rx="10" ry="12" fill="#9A5B2C" stroke="${outline}" stroke-width="3" />
      <ellipse cx="14" cy="-44" rx="10" ry="12" fill="#9A5B2C" stroke="${outline}" stroke-width="3" />
      <rect x="-36" y="-44" width="76" height="54" rx="26" fill="#C6884F" stroke="${outline}" stroke-width="3.4" />
      <ellipse cx="18" cy="-12" rx="20" ry="16" fill="#9A5B2C" stroke="${outline}" stroke-width="2.6" />
      <path d="M -20 -24 Q -13 -30 -6 -24" fill="none" stroke="${outline}" stroke-width="3.2" stroke-linecap="round" />
      <path d="M 8 -24 Q 15 -30 22 -24" fill="none" stroke="${outline}" stroke-width="3.2" stroke-linecap="round" />
      <ellipse cx="-18" cy="-12" rx="8.5" ry="5.5" fill="#FDA4AF" opacity="0.9" />
      <ellipse cx="26" cy="-14" rx="7.5" ry="5" fill="#FDA4AF" opacity="0.8" />
      <path d="M 12 -15 L 18 -11 L 24 -15 M 18 -11 V -5 M 12 -3 Q 18 2 24 -3" fill="none" stroke="${outline}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
      ${
        withScarf
          ? `
            <rect x="-36" y="4" width="72" height="16" rx="8" fill="#DC2626" stroke="#7F1D1D" stroke-width="3" />
            <line x1="-18" y1="5" x2="-18" y2="19" stroke="#FEF3C7" stroke-width="4" />
            <line x1="2" y1="5" x2="2" y2="19" stroke="#FEF3C7" stroke-width="4" />
            <line x1="20" y1="5" x2="20" y2="19" stroke="#FEF3C7" stroke-width="4" />
            <path d="M 14 16 L 26 38 L 10 38 L 4 18 Z" fill="#DC2626" stroke="#7F1D1D" stroke-width="2.8" stroke-linejoin="round" />
            ${drawYuzu(-4, -58, 15, -8)}
          `
          : `
            ${drawMiniSantaHat(-14, -46, 0.76, -16, outline)}
            ${drawYuzu(18, -56, 16, 10)}
          `
      }
    </g>
  `;

  const gapProps = gaps
    .map(
      (gy, idx) => `
      ${drawYuzu(idx % 2 === 0 ? topLeftX + 26 : topRightX - 26, gy, 24, idx % 2 === 0 ? -14 : 14)}
      ${drawCuteSparkle(idx % 2 === 0 ? topRightX - 24 : topLeftX + 24, gy, 18, '#FDE047', outline)}
    `
    )
    .join('');

  const defs = `
    ${buildMask(layout, 'mask-capybara')}
    <pattern id="capy-dots" width="26" height="26" patternUnits="userSpaceOnUse">
      <circle cx="13" cy="13" r="2.4" fill="#EA580C" opacity="0.18" />
    </pattern>
  `;

  const extras = `
    <g id="holiday-capybara">
      <g mask="url(#mask-capybara)">
        <rect x="0" y="0" width="${width}" height="${height}" fill="url(#capy-dots)" />
      </g>
      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="16" fill="none" stroke="#92400E" stroke-width="4.2" />
      ${drawSlotOutline(layout, '#92400E', 4)}
      <!-- TOP OVERLAP: Big floating yuzu tangerines, cozy steam swirls & bold sticker banner -->
      ${drawYuzu(topLeftX + 34, topY + 34, 28, -14)}
      <path d="M ${topLeftX + 74} ${topY + 46} Q ${topLeftX + 86} ${topY + 26} ${topLeftX + 76} ${topY + 8}" fill="none" stroke="#EA580C" stroke-width="4.2" stroke-linecap="round" opacity="0.8" />
      ${drawYuzu(topRightX - 34, topY + 34, 28, 14)}
      <path d="M ${topRightX - 74} ${topY + 46} Q ${topRightX - 86} ${topY + 26} ${topRightX - 76} ${topY + 8}" fill="none" stroke="#EA580C" stroke-width="4.2" stroke-linecap="round" opacity="0.8" />
      ${drawStickerBanner(width / 2, topY + 4, 'COZY CAPY!', '#EA580C', outline, '#FFF9EB', -2)}
      ${gapProps}
      <!-- BOTTOM OVERLAP: Big bold Yuzu Santa Capybara (1.38x) & Scarf Capybara (1.28x) -->
      ${drawCapybara(botLeftX + 66, botY - 14, 1.38, 1, false)}
      ${drawCapybara(botRightX - 66, botY - 12, 1.28, -1, true)}
    </g>
  `;

  return { defs, extras, brandColor: '#78350F' };
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. SANTA KITTY — Giant Stocking Kitty, Dangling Baubles & Paw Prints
// ─────────────────────────────────────────────────────────────────────────────
function renderCatFrame(layout: LayoutConfig): AnimalFrameRenderResult {
  const { width, height, slots } = layout;
  const firstSlot = slots[0];
  const lastSlot = slots[slots.length - 1];
  const gaps = getGapMidpoints(layout);

  const topY = firstSlot ? firstSlot.y : 56;
  const topLeftX = firstSlot ? firstSlot.x : 50;
  const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
  const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
  const botLeftX = lastSlot ? lastSlot.x : 50;
  const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;
  const outline = '#6D1D3A';

  const drawPaw = (cx: number, cy: number, scale: number, rot: number) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rot}) scale(${scale})" fill="#FB7185" stroke="${outline}" stroke-width="2.8">
      <ellipse cx="0" cy="6" rx="11" ry="8.5" />
      <circle cx="-11" cy="-5" r="4.5" />
      <circle cx="-3.5" cy="-10" r="4.5" />
      <circle cx="4.5" cy="-10" r="4.5" />
      <circle cx="11.5" cy="-4.5" r="4.5" />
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
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${scale})">
      ${
        inStocking
          ? `
            <path d="M -32 -4 H 32 V 30 C 32 48 6 52 -16 48 C -36 44 -42 26 -32 16 Z" fill="#E11D48" stroke="${outline}" stroke-width="3.2" stroke-linejoin="round" />
            <rect x="-36" y="-12" width="72" height="16" rx="8" fill="#FFFFFF" stroke="${outline}" stroke-width="3" />
          `
          : `
            <ellipse cx="0" cy="14" rx="34" ry="26" fill="${furFill}" stroke="${outline}" stroke-width="3.2" />
            <path d="M -26 2 Q 0 12 26 2" fill="none" stroke="#16A34A" stroke-width="7.5" stroke-linecap="round" />
            <circle cx="0" cy="12" r="7" fill="#FBBF24" stroke="${outline}" stroke-width="2.4" />
          `
      }
      <polygon points="-32,-38 -36,-72 -8,-52" fill="${furFill}" stroke="${outline}" stroke-width="3.2" stroke-linejoin="round" />
      <polygon points="-28,-44 -30,-62 -14,-50" fill="#FDA4AF" />
      <polygon points="32,-38 36,-72 8,-52" fill="${patchFill}" stroke="${outline}" stroke-width="3.2" stroke-linejoin="round" />
      <polygon points="28,-44 30,-62 14,-50" fill="#FDA4AF" />
      <ellipse cx="0" cy="-34" rx="36" ry="30" fill="${furFill}" stroke="${outline}" stroke-width="3.2" />
      <path d="M 8 -62 C 26 -58 34 -46 34 -34 C 22 -36 10 -46 8 -62 Z" fill="${patchFill}" opacity="0.85" />
      <circle cx="-13" cy="-35" r="5.5" fill="${outline}" />
      <circle cx="-15" cy="-37" r="2.2" fill="#FFFFFF" />
      <circle cx="13" cy="-35" r="5.5" fill="${outline}" />
      <circle cx="11" cy="-37" r="2.2" fill="#FFFFFF" />
      <ellipse cx="-22" cy="-26" rx="7.5" ry="4.5" fill="#FDA4AF" opacity="0.9" />
      <ellipse cx="22" cy="-26" rx="7.5" ry="4.5" fill="#FDA4AF" opacity="0.9" />
      <polygon points="-3.8,-29 3.8,-29 0,-25" fill="#FB7185" />
      <path d="M -8 -22 Q -4 -17 0 -22 Q 4 -17 8 -22" fill="none" stroke="${outline}" stroke-width="2.5" stroke-linecap="round" />
      <path d="M -30 -30 L -45 -33 M -30 -24 L -45 -23 M 30 -30 L 45 -33 M 30 -24 L 45 -23" stroke="${outline}" stroke-width="2.3" stroke-linecap="round" />
      ${drawMiniSantaHat(0, -60, 0.82, -8, outline)}
    </g>
  `;

  const gapProps = gaps
    .map(
      (gy, idx) => `
      ${drawPaw(idx % 2 === 0 ? topLeftX + 26 : topRightX - 26, gy, 1.35, idx % 2 === 0 ? -18 : 18)}
      ${drawCuteSparkle(idx % 2 === 0 ? topRightX - 26 : topLeftX + 26, gy, 20, '#FDE047', outline)}
    `
    )
    .join('');

  const defs = `
    ${buildMask(layout, 'mask-cat')}
    <pattern id="cat-hearts" width="26" height="26" patternUnits="userSpaceOnUse">
      <circle cx="13" cy="13" r="2.2" fill="#E11D48" opacity="0.18" />
    </pattern>
  `;

  const extras = `
    <g id="holiday-cat">
      <g mask="url(#mask-cat)">
        <rect x="0" y="0" width="${width}" height="${height}" fill="url(#cat-hearts)" />
      </g>
      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="16" fill="none" stroke="#BE123C" stroke-width="4.2" />
      ${drawSlotOutline(layout, '#BE123C', 4)}
      <!-- TOP OVERLAP: Giant dangling glossy baubles & MEOWY XMAS! banner -->
      <g>
        <line x1="${topLeftX + 42}" y1="${topY - 12}" x2="${topLeftX + 42}" y2="${topY + 64}" stroke="#BE123C" stroke-width="3.2" />
        <circle cx="${topLeftX + 42}" cy="${topY + 88}" r="28" fill="#E11D48" stroke="${outline}" stroke-width="3.8" />
        <path d="M ${topLeftX + 16} ${topY + 86} Q ${topLeftX + 42} ${topY + 100} ${topLeftX + 68} ${topY + 86}" fill="none" stroke="#FDE047" stroke-width="4.5" />
        <circle cx="${topLeftX + 32}" cy="${topY + 78}" r="6.5" fill="#FFFFFF" opacity="0.9" />

        <line x1="${topRightX - 42}" y1="${topY - 12}" x2="${topRightX - 42}" y2="${topY + 52}" stroke="#BE123C" stroke-width="3.2" />
        <circle cx="${topRightX - 42}" cy="${topY + 76}" r="26" fill="#FBBF24" stroke="${outline}" stroke-width="3.8" />
        <circle cx="${topRightX - 51}" cy="${topY + 67}" r="6" fill="#FFFFFF" opacity="0.9" />
      </g>
      ${drawStickerBanner(width / 2, topY + 4, 'MEOWY XMAS!', '#E11D48', outline, '#FFFFFF', 1.8)}
      ${gapProps}
      <!-- BOTTOM OVERLAP: Big Stocking Santa Kitty (1.36x) & Ginger Bell Kitty (1.3x) -->
      ${drawCuteCat(botLeftX + 66, botY - 10, 1.36, '#FFFDF9', '#FDBA74', true)}
      ${drawCuteCat(botRightX - 66, botY - 6, 1.3, '#FDBA74', '#FB923C', false)}
    </g>
  `;

  return { defs, extras, brandColor: '#881337' };
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. REINDEER PUP — Giant Rudolph Antler Pup & Peppermint Bones
// ─────────────────────────────────────────────────────────────────────────────
function renderDogFrame(layout: LayoutConfig): AnimalFrameRenderResult {
  const { width, height, slots } = layout;
  const firstSlot = slots[0];
  const lastSlot = slots[slots.length - 1];
  const gaps = getGapMidpoints(layout);

  const topY = firstSlot ? firstSlot.y : 56;
  const topLeftX = firstSlot ? firstSlot.x : 50;
  const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
  const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
  const botLeftX = lastSlot ? lastSlot.x : 50;
  const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;
  const outline = '#5C2314';

  const drawCandyBone = (cx: number, cy: number, scale: number, rot: number) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rot}) scale(${scale})">
      <rect x="-20" y="-8" width="40" height="16" rx="7" fill="#FFFFFF" stroke="${outline}" stroke-width="3" />
      <circle cx="-21" cy="-7" r="8" fill="#FFFFFF" stroke="${outline}" stroke-width="3" />
      <circle cx="-21" cy="7" r="8" fill="#FFFFFF" stroke="${outline}" stroke-width="3" />
      <circle cx="21" cy="-7" r="8" fill="#FFFFFF" stroke="${outline}" stroke-width="3" />
      <circle cx="21" cy="7" r="8" fill="#FFFFFF" stroke="${outline}" stroke-width="3" />
      <line x1="-9" y1="-7" x2="-4" y2="7" stroke="#EF4444" stroke-width="4.5" />
      <line x1="4" y1="-7" x2="9" y2="7" stroke="#16A34A" stroke-width="4.5" />
    </g>
  `;

  const drawReindeerPup = (cx: number, cy: number, scale: number, withAntlers: boolean) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${scale})">
      <ellipse cx="0" cy="14" rx="34" ry="26" fill="#F5C07B" stroke="${outline}" stroke-width="3.2" />
      <path d="M 0 4 L -16 -4 V 12 Z M 0 4 L 16 -4 V 12 Z" fill="#16A34A" stroke="#14532D" stroke-width="2.4" stroke-linejoin="round" />
      <circle cx="0" cy="4" r="5" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.2" />
      ${
        withAntlers
          ? `
            <path d="M -18 -58 C -26 -86 -44 -90 -48 -78 M -32 -76 L -28 -94" fill="none" stroke="#7C2D12" stroke-width="7.5" stroke-linecap="round" />
            <path d="M 18 -58 C 26 -86 44 -90 48 -78 M 32 -76 L 28 -94" fill="none" stroke="#7C2D12" stroke-width="7.5" stroke-linecap="round" />
            <circle cx="-48" cy="-70" r="7" fill="#EF4444" stroke="${outline}" stroke-width="2.2" />
            <circle cx="48" cy="-70" r="7" fill="#FBBF24" stroke="${outline}" stroke-width="2.2" />
          `
          : drawMiniSantaHat(0, -58, 0.84, 12, outline)
      }
      <ellipse cx="-35" cy="-24" rx="13" ry="24" transform="rotate(14 -35 -24)" fill="#C2783C" stroke="${outline}" stroke-width="3.2" />
      <ellipse cx="35" cy="-24" rx="13" ry="24" transform="rotate(-14 35 -24)" fill="#C2783C" stroke="${outline}" stroke-width="3.2" />
      <ellipse cx="0" cy="-34" rx="35" ry="30" fill="#FAD29C" stroke="${outline}" stroke-width="3.2" />
      <ellipse cx="0" cy="-22" rx="18" ry="13" fill="#FFF8EB" />
      <circle cx="-13" cy="-38" r="5.5" fill="${outline}" />
      <circle cx="-15" cy="-40" r="2.2" fill="#FFFFFF" />
      <circle cx="13" cy="-38" r="5.5" fill="${outline}" />
      <circle cx="11" cy="-40" r="2.2" fill="#FFFFFF" />
      <ellipse cx="-22" cy="-28" rx="7" ry="4.5" fill="#FDA4AF" opacity="0.9" />
      <ellipse cx="22" cy="-28" rx="7" ry="4.5" fill="#FDA4AF" opacity="0.9" />
      <circle cx="0" cy="-27" r="${withAntlers ? 8 : 5.8}" fill="${withAntlers ? '#EF4444' : outline}" stroke="${outline}" stroke-width="2.4" />
      <circle cx="-2" cy="-29" r="2.2" fill="#FFFFFF" />
      <path d="M -8 -18 Q 0 -13 8 -18" fill="none" stroke="${outline}" stroke-width="2.5" stroke-linecap="round" />
      <path d="M -4.5 -16 Q 0 -5 4.5 -16 Z" fill="#FB7185" stroke="${outline}" stroke-width="1.8" />
    </g>
  `;

  const gapProps = gaps
    .map(
      (gy, idx) => `
      ${drawCandyBone(idx % 2 === 0 ? topLeftX + 34 : topRightX - 34, gy, 1.32, idx % 2 === 0 ? -22 : 22)}
      ${drawCuteSparkle(idx % 2 === 0 ? topRightX - 26 : topLeftX + 26, gy, 18, '#FDE047', outline)}
    `
    )
    .join('');

  const defs = `
    ${buildMask(layout, 'mask-dog')}
    <pattern id="dog-stripes" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="12" cy="12" r="2.2" fill="#B45309" opacity="0.18" />
    </pattern>
  `;

  const extras = `
    <g id="holiday-dog">
      <g mask="url(#mask-dog)">
        <rect x="0" y="0" width="${width}" height="${height}" fill="url(#dog-stripes)" />
      </g>
      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="16" fill="none" stroke="#7C2D12" stroke-width="4.2" />
      ${drawSlotOutline(layout, '#7C2D12', 4)}
      ${drawCandyBone(topLeftX + 42, topY + 36, 1.4, -22)}
      ${drawCandyBone(topRightX - 42, topY + 36, 1.4, 22)}
      ${drawStickerBanner(width / 2, topY + 4, 'PAW-LIDAYS!', '#DC2626', outline, '#FEF6E9', -1.8)}
      ${gapProps}
      <!-- BOTTOM OVERLAP: Big Rudolph Antler Pup (1.36x) & Santa Pup (1.3x) -->
      ${drawReindeerPup(botLeftX + 70, botY - 8, 1.36, true)}
      ${drawReindeerPup(botRightX - 68, botY - 6, 1.3, false)}
    </g>
  `;

  return { defs, extras, brandColor: '#7C2D12' };
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. JINGLE MONKEY — Lush Fairy Vine, Giant Jingle Bells & Playful Monkeys
// ─────────────────────────────────────────────────────────────────────────────
function renderMonkeyFrame(layout: LayoutConfig): AnimalFrameRenderResult {
  const { width, height, slots } = layout;
  const firstSlot = slots[0];
  const lastSlot = slots[slots.length - 1];
  const gaps = getGapMidpoints(layout);

  const topY = firstSlot ? firstSlot.y : 56;
  const topLeftX = firstSlot ? firstSlot.x : 50;
  const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
  const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
  const botLeftX = lastSlot ? lastSlot.x : 50;
  const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;
  const outline = '#4A2511';

  const drawJingleBell = (cx: number, cy: number, r: number) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)})">
      <circle cx="0" cy="0" r="${r}" fill="#FBBF24" stroke="${outline}" stroke-width="3.2" />
      <line x1="${(-r * 0.6).toFixed(1)}" y1="${(r * 0.2).toFixed(1)}" x2="${(r * 0.6).toFixed(1)}" y2="${(r * 0.2).toFixed(1)}" stroke="${outline}" stroke-width="3" stroke-linecap="round" />
      <circle cx="0" cy="${(r * 0.2).toFixed(1)}" r="3.8" fill="${outline}" />
      <circle cx="${(-r * 0.3).toFixed(1)}" cy="${(-r * 0.3).toFixed(1)}" r="3.6" fill="#FFFFFF" opacity="0.92" />
    </g>
  `;

  const drawCuteMonkey = (cx: number, cy: number, scale: number, withGift: boolean) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${scale})">
      <path d="M -28 16 C -54 12 -58 -14 -42 -16 C -32 -16 -30 -4 -38 -2" fill="none" stroke="${outline}" stroke-width="7.8" stroke-linecap="round" />
      <path d="M -28 16 C -54 12 -58 -14 -42 -16 C -32 -16 -30 -4 -38 -2" fill="none" stroke="#9A5B2C" stroke-width="3.8" stroke-linecap="round" />
      <ellipse cx="0" cy="14" rx="30" ry="24" fill="#9A5B2C" stroke="${outline}" stroke-width="3.2" />
      <ellipse cx="0" cy="16" rx="18" ry="15" fill="#FDE6C4" />
      <circle cx="-36" cy="-34" r="14" fill="#9A5B2C" stroke="${outline}" stroke-width="3.2" />
      <circle cx="-36" cy="-34" r="8" fill="#FDE6C4" />
      <circle cx="36" cy="-34" r="14" fill="#9A5B2C" stroke="${outline}" stroke-width="3.2" />
      <circle cx="36" cy="-34" r="8" fill="#FDE6C4" />
      <ellipse cx="0" cy="-34" rx="34" ry="30" fill="#9A5B2C" stroke="${outline}" stroke-width="3.2" />
      <circle cx="-11" cy="-38" r="15" fill="#FDE6C4" />
      <circle cx="11" cy="-38" r="15" fill="#FDE6C4" />
      <ellipse cx="0" cy="-22" rx="24" ry="16" fill="#FDE6C4" />
      <circle cx="-12" cy="-37" r="5.2" fill="${outline}" />
      <circle cx="-14" cy="-39" r="2.2" fill="#FFFFFF" />
      <circle cx="12" cy="-37" r="5.2" fill="${outline}" />
      <circle cx="10" cy="-39" r="2.2" fill="#FFFFFF" />
      <ellipse cx="-21" cy="-26" rx="6.5" ry="4" fill="#FDA4AF" opacity="0.9" />
      <ellipse cx="21" cy="-26" rx="6.5" ry="4" fill="#FDA4AF" opacity="0.9" />
      <circle cx="-3" cy="-27" r="2" fill="${outline}" />
      <circle cx="3" cy="-27" r="2" fill="${outline}" />
      <path d="M -11 -20 Q 0 -10 11 -20" fill="none" stroke="${outline}" stroke-width="2.8" stroke-linecap="round" />
      ${drawMiniSantaHat(0, -60, 0.82, -10, outline)}
      ${
        withGift
          ? `
            <rect x="-20" y="0" width="40" height="32" rx="7" fill="#EF4444" stroke="${outline}" stroke-width="3" />
            <rect x="-6" y="0" width="12" height="32" fill="#FBBF24" stroke="${outline}" stroke-width="2.2" />
            <rect x="-20" y="11" width="40" height="9" fill="#FBBF24" stroke="${outline}" stroke-width="2.2" />
          `
          : ''
      }
    </g>
  `;

  const gapProps = gaps
    .map(
      (gy, idx) => `
      ${drawJingleBell(idx % 2 === 0 ? topLeftX + 28 : topRightX - 28, gy, 22)}
      ${drawCuteSparkle(idx % 2 === 0 ? topRightX - 26 : topLeftX + 26, gy, 18, '#FDE047', outline)}
    `
    )
    .join('');

  const defs = `
    ${buildMask(layout, 'mask-monkey')}
    <pattern id="monkey-dots" width="26" height="26" patternUnits="userSpaceOnUse">
      <circle cx="13" cy="13" r="2.2" fill="#16A34A" opacity="0.18" />
    </pattern>
  `;

  const extras = `
    <g id="holiday-monkey">
      <g mask="url(#mask-monkey)">
        <rect x="0" y="0" width="${width}" height="${height}" fill="url(#monkey-dots)" />
      </g>
      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="16" fill="none" stroke="#854D0E" stroke-width="4.2" />
      ${drawSlotOutline(layout, '#854D0E', 4)}
      <!-- Bold thick green vine + big glowing jingle bells dipping deep into photo 1 -->
      <path d="M 10 ${topY + 22} Q ${width * 0.25} ${topY + 58} ${width * 0.5} ${topY + 18} Q ${width * 0.75} ${topY + 58} ${width - 10} ${topY + 22}" fill="none" stroke="#16A34A" stroke-width="11" stroke-linecap="round" />
      <path d="M 10 ${topY + 22} Q ${width * 0.25} ${topY + 58} ${width * 0.5} ${topY + 18} Q ${width * 0.75} ${topY + 58} ${width - 10} ${topY + 22}" fill="none" stroke="#14532D" stroke-width="3" stroke-dasharray="12 10" />
      ${drawJingleBell(topLeftX + 38, topY + 46, 26)}
      ${drawJingleBell(topRightX - 38, topY + 46, 26)}
      ${drawStickerBanner(width / 2, topY + 4, 'JINGLE MONKEY!', '#16A34A', '#14532D', '#FEFCE8', 1.8)}
      ${gapProps}
      <!-- BOTTOM OVERLAP: Big Santa Monkey (1.32x) & Gift Monkey (1.3x) -->
      ${drawCuteMonkey(botLeftX + 76, botY - 8, 1.32, false)}
      ${drawCuteMonkey(botRightX - 66, botY - 8, 1.3, true)}
    </g>
  `;

  return { defs, extras, brandColor: '#713F12' };
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. SNOWY PENGUIN — Giant Chubby Penguins, Fluffy Snow Puffs & Chunky Flakes
// ─────────────────────────────────────────────────────────────────────────────
function renderPenguinFrame(layout: LayoutConfig): AnimalFrameRenderResult {
  const { width, height, slots } = layout;
  const firstSlot = slots[0];
  const lastSlot = slots[slots.length - 1];
  const gaps = getGapMidpoints(layout);

  const topY = firstSlot ? firstSlot.y : 56;
  const topLeftX = firstSlot ? firstSlot.x : 50;
  const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
  const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
  const botLeftX = lastSlot ? lastSlot.x : 50;
  const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;
  const outline = '#1E3A5F';

  const drawFlake = (cx: number, cy: number, r: number) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)})">
      <g stroke="#0284C7" stroke-width="6.5" stroke-linecap="round">
        <line x1="0" y1="${-r}" x2="0" y2="${r}" />
        <line x1="${-r}" y1="0" x2="${r}" y2="0" />
        <line x1="${(-r * 0.7).toFixed(1)}" y1="${(-r * 0.7).toFixed(1)}" x2="${(r * 0.7).toFixed(1)}" y2="${(r * 0.7).toFixed(1)}" />
        <line x1="${(r * 0.7).toFixed(1)}" y1="${(-r * 0.7).toFixed(1)}" x2="${(-r * 0.7).toFixed(1)}" y2="${(r * 0.7).toFixed(1)}" />
      </g>
      <g stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round">
        <line x1="0" y1="${-r}" x2="0" y2="${r}" />
        <line x1="${-r}" y1="0" x2="${r}" y2="0" />
      </g>
    </g>
  `;

  const drawCutePenguin = (cx: number, cy: number, scale: number, withEarmuffs: boolean) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${scale})">
      <ellipse cx="-38" cy="0" rx="12" ry="22" transform="rotate(26 -38 0)" fill="#334155" stroke="${outline}" stroke-width="3.2" />
      <ellipse cx="38" cy="0" rx="12" ry="22" transform="rotate(-26 38 0)" fill="#334155" stroke="${outline}" stroke-width="3.2" />
      <ellipse cx="0" cy="-12" rx="38" ry="44" fill="#334155" stroke="${outline}" stroke-width="3.4" />
      <ellipse cx="0" cy="4" rx="28" ry="26" fill="#FFFFFF" />
      <circle cx="-11" cy="-22" r="16" fill="#FFFFFF" />
      <circle cx="11" cy="-22" r="16" fill="#FFFFFF" />
      <circle cx="-13" cy="-24" r="5.5" fill="${outline}" />
      <circle cx="-15" cy="-26" r="2.2" fill="#FFFFFF" />
      <circle cx="13" cy="-24" r="5.5" fill="${outline}" />
      <circle cx="11" cy="-26" r="2.2" fill="#FFFFFF" />
      <ellipse cx="-22" cy="-16" rx="7" ry="4.5" fill="#FDA4AF" opacity="0.92" />
      <ellipse cx="22" cy="-16" rx="7" ry="4.5" fill="#FDA4AF" opacity="0.92" />
      <ellipse cx="0" cy="-15" rx="9.5" ry="6.2" fill="#FB923C" stroke="${outline}" stroke-width="2.4" />
      <rect x="-32" y="-2" width="64" height="13" rx="6.5" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.6" />
      <line x1="-14" y1="-1" x2="-14" y2="10" stroke="#FFFFFF" stroke-width="4" />
      <line x1="6" y1="-1" x2="6" y2="10" stroke="#FFFFFF" stroke-width="4" />
      <path d="M 12 9 L 22 28 L 8 28 L 2 10 Z" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.6" stroke-linejoin="round" />
      ${
        withEarmuffs
          ? `
            <path d="M -36 -30 C -36 -66 36 -66 36 -30" fill="none" stroke="#F472B6" stroke-width="5.8" stroke-linecap="round" />
            <circle cx="-38" cy="-26" r="11.5" fill="#F472B6" stroke="${outline}" stroke-width="2.8" />
            <circle cx="38" cy="-26" r="11.5" fill="#F472B6" stroke="${outline}" stroke-width="2.8" />
            ${drawCuteSparkle(-36, -4, 17, '#FDE047', outline)}
          `
          : `
            <path d="M -28 -44 C -26 -74 26 -74 28 -44 Z" fill="#0284C7" stroke="${outline}" stroke-width="3" />
            <path d="M -24 -54 H 24" stroke="#BAE6FD" stroke-width="5.5" />
            <rect x="-32" y="-48" width="64" height="11" rx="5.5" fill="#FFFFFF" stroke="${outline}" stroke-width="2.8" />
            <circle cx="0" cy="-72" r="9.5" fill="#FFFFFF" stroke="${outline}" stroke-width="2.8" />
          `
      }
    </g>
  `;

  const gapProps = gaps
    .map(
      (gy, idx) => `
      ${drawFlake(idx % 2 === 0 ? topLeftX + 28 : topRightX - 28, gy, 24)}
      ${drawCuteSparkle(idx % 2 === 0 ? topRightX - 26 : topLeftX + 26, gy, 18, '#FFFFFF', '#0284C7')}
    `
    )
    .join('');

  const defs = `
    ${buildMask(layout, 'mask-penguin')}
    <pattern id="penguin-snow" width="28" height="28" patternUnits="userSpaceOnUse">
      <circle cx="14" cy="14" r="2.6" fill="#38BDF8" opacity="0.22" />
    </pattern>
  `;

  const extras = `
    <g id="holiday-penguin">
      <g mask="url(#mask-penguin)">
        <rect x="0" y="0" width="${width}" height="${height}" fill="url(#penguin-snow)" />
      </g>
      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="16" fill="none" stroke="#1E3A8A" stroke-width="4.2" />
      ${drawSlotOutline(layout, '#1E3A8A', 4)}
      <!-- TOP OVERLAP: Fluffy snowbank puffs + big snowflakes + SNOWY PALS! banner -->
      <path d="M 10 ${topY + 26} Q ${width * 0.16} ${topY + 52} ${width * 0.34} ${topY + 22} Q ${width * 0.5} ${topY + 42} ${width * 0.66} ${topY + 22} Q ${width * 0.84} ${topY + 52} ${width - 10} ${topY + 26} V 10 H 10 Z" fill="#FFFFFF" stroke="${outline}" stroke-width="3.6" stroke-linejoin="round" />
      ${drawFlake(topLeftX + 34, topY + 38, 30)}
      ${drawFlake(topRightX - 34, topY + 38, 30)}
      ${drawStickerBanner(width / 2, topY + 4, 'SNOWY PALS!', '#0284C7', outline, '#FFFFFF', -1.8)}
      ${gapProps}
      <!-- BOTTOM OVERLAP: Big Beanie Baby Penguin (1.36x) & Earmuff Penguin (1.32x) -->
      ${drawCutePenguin(botLeftX + 68, botY - 16, 1.36, false)}
      ${drawCutePenguin(botRightX - 68, botY - 12, 1.32, true)}
    </g>
  `;

  return { defs, extras, brandColor: '#1E3A8A' };
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. FESTIVE PIGGY — Giant Squishy Pink Piggies, Cocoa Mug & Candy Hearts
// ─────────────────────────────────────────────────────────────────────────────
function renderPigFrame(layout: LayoutConfig): AnimalFrameRenderResult {
  const { width, height, slots } = layout;
  const firstSlot = slots[0];
  const lastSlot = slots[slots.length - 1];
  const gaps = getGapMidpoints(layout);

  const topY = firstSlot ? firstSlot.y : 56;
  const topLeftX = firstSlot ? firstSlot.x : 50;
  const topRightX = firstSlot ? firstSlot.x + firstSlot.width : width - 50;
  const botY = lastSlot ? lastSlot.y + lastSlot.height : height - 130;
  const botLeftX = lastSlot ? lastSlot.x : 50;
  const botRightX = lastSlot ? lastSlot.x + lastSlot.width : width - 50;
  const outline = '#831843';

  const drawCandyHeart = (cx: number, cy: number, scale: number, fill: string) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${scale})">
      <path d="M 0 -6 C -8 -18 -24 -12 -22 2 C -20 14 0 24 0 24 C 0 24 20 14 22 2 C 24 -12 8 -18 0 -6 Z" fill="${fill}" stroke="${outline}" stroke-width="3.2" stroke-linejoin="round" />
      <circle cx="-9" cy="-4" r="3.4" fill="#FFFFFF" opacity="0.88" />
    </g>
  `;

  const drawCutePig = (cx: number, cy: number, scale: number, withCocoa: boolean) => `
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${scale})">
      <ellipse cx="0" cy="14" rx="34" ry="26" fill="${withCocoa ? '#16A34A' : '#FBCFE8'}" stroke="${outline}" stroke-width="3.2" />
      ${
        withCocoa
          ? `<path d="M -28 12 L -18 4 L -8 12 L 2 4 L 12 12 L 22 4 L 28 12" fill="none" stroke="#FEF3C7" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />`
          : ''
      }
      <path d="M -30 -44 C -42 -66 -18 -72 -12 -52 Z" fill="#F9A8D4" stroke="${outline}" stroke-width="3.2" stroke-linejoin="round" />
      <path d="M 30 -44 C 42 -66 18 -72 12 -52 Z" fill="#F9A8D4" stroke="${outline}" stroke-width="3.2" stroke-linejoin="round" />
      <ellipse cx="0" cy="-32" rx="36" ry="30" fill="#FBCFE8" stroke="${outline}" stroke-width="3.2" />
      <circle cx="-14" cy="-38" r="5.2" fill="${outline}" />
      <circle cx="-16" cy="-40" r="2.2" fill="#FFFFFF" />
      <circle cx="14" cy="-38" r="5.2" fill="${outline}" />
      <circle cx="12" cy="-40" r="2.2" fill="#FFFFFF" />
      <ellipse cx="-24" cy="-26" rx="7" ry="4.5" fill="#F472B6" opacity="0.75" />
      <ellipse cx="24" cy="-26" rx="7" ry="4.5" fill="#F472B6" opacity="0.75" />
      <ellipse cx="0" cy="-25" rx="14.5" ry="10.5" fill="#F472B6" stroke="${outline}" stroke-width="2.6" />
      <ellipse cx="-5" cy="-25" rx="2.6" ry="4" fill="${outline}" />
      <ellipse cx="5" cy="-25" rx="2.6" ry="4" fill="${outline}" />
      <path d="M -6 -12 Q 0 -6 6 -12" fill="none" stroke="${outline}" stroke-width="2.5" stroke-linecap="round" />
      ${drawMiniSantaHat(0, -58, 0.84, withCocoa ? 10 : -12, outline)}
      ${
        withCocoa
          ? `
            <g transform="translate(-28, 8)">
              <path d="M 14 -6 C 24 -6 24 10 14 10" fill="none" stroke="${outline}" stroke-width="3.5" />
              <rect x="-14" y="-12" width="28" height="28" rx="6" fill="#E11D48" stroke="${outline}" stroke-width="2.8" />
              <circle cx="-5" cy="-13" r="4.8" fill="#FFFFFF" stroke="${outline}" stroke-width="2" />
              <circle cx="4" cy="-14" r="4.8" fill="#FFFFFF" stroke="${outline}" stroke-width="2" />
            </g>
          `
          : ''
      }
    </g>
  `;

  const gapProps = gaps
    .map(
      (gy, idx) => `
      ${drawCandyHeart(idx % 2 === 0 ? topLeftX + 28 : topRightX - 28, gy, 1.15, idx % 2 === 0 ? '#FB7185' : '#F472B6')}
      ${drawCuteSparkle(idx % 2 === 0 ? topRightX - 26 : topLeftX + 26, gy, 18, '#FDE047', outline)}
    `
    )
    .join('');

  const defs = `
    ${buildMask(layout, 'mask-pig')}
    <pattern id="pig-dots" width="26" height="26" patternUnits="userSpaceOnUse">
      <circle cx="13" cy="13" r="2.4" fill="#EC4899" opacity="0.18" />
    </pattern>
  `;

  const extras = `
    <g id="holiday-pig">
      <g mask="url(#mask-pig)">
        <rect x="0" y="0" width="${width}" height="${height}" fill="url(#pig-dots)" />
      </g>
      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="16" fill="none" stroke="#DB2777" stroke-width="4.2" />
      ${drawSlotOutline(layout, '#DB2777', 4)}
      ${drawCandyHeart(topLeftX + 36, topY + 38, 1.32, '#FB7185')}
      ${drawCandyHeart(topRightX - 36, topY + 38, 1.32, '#F472B6')}
      ${drawStickerBanner(width / 2, topY + 4, 'MERRY PIGGY!', '#DB2777', outline, '#FFF2F6', 1.8)}
      ${gapProps}
      <!-- BOTTOM OVERLAP: Big Santa Piggy (1.36x) & Hot-Cocoa Sweater Piggy (1.32x) -->
      ${drawCutePig(botLeftX + 66, botY - 8, 1.36, false)}
      ${drawCutePig(botRightX - 66, botY - 8, 1.32, true)}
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
