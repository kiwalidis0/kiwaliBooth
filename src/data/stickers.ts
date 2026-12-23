export interface VectorSticker {
  id: string;
  name: string;
  category: 'Holiday' | 'Cute' | 'Love' | 'Celebration' | 'Photo';
  svg: string;
  dataUrl: string;
}

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const STICKER_CATEGORIES = ['Holiday', 'Cute', 'Love', 'Celebration', 'Photo'] as const;
export type StickerCategory = typeof STICKER_CATEGORIES[number];

const RAW_STICKERS: Omit<VectorSticker, 'dataUrl'>[] = [
  // --- HOLIDAY (CHRISTMAS & NEW YEAR) ---
  {
    id: 'holiday-pine-wreath',
    name: 'Pine Wreath',
    category: 'Holiday',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="30" fill="none" stroke="#1B4332" stroke-width="14" />
      <circle cx="50" cy="50" r="30" fill="none" stroke="#2D6A4F" stroke-width="8" stroke-dasharray="10 6" />
      <circle cx="28" cy="36" r="3.5" fill="#DC2626" />
      <circle cx="72" cy="36" r="3.5" fill="#DC2626" />
      <circle cx="24" cy="58" r="3" fill="#F59E0B" />
      <circle cx="76" cy="58" r="3" fill="#F59E0B" />
      <circle cx="50" cy="80" r="3.5" fill="#DC2626" />
      <path d="M50 22 C42 12 28 14 32 26 C36 32 46 26 50 24 Z" fill="#DC2626" />
      <path d="M50 22 C58 12 72 14 68 26 C64 32 54 26 50 24 Z" fill="#DC2626" />
      <path d="M46 25 L38 40 L44 37 L49 26 Z" fill="#B91C1C" />
      <path d="M54 25 L62 40 L56 37 L51 26 Z" fill="#B91C1C" />
      <circle cx="50" cy="23" r="4.5" fill="#EF4444" stroke="#991B1B" stroke-width="1.5" />
    </svg>`,
  },
  {
    id: 'holiday-holly',
    name: 'Holly & Berries',
    category: 'Holiday',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M48 52 C36 38 18 36 12 46 C20 52 16 62 24 68 C34 64 42 64 48 56 Z" fill="#15803D" stroke="#14532D" stroke-width="2.5" stroke-linejoin="round" />
      <path d="M52 52 C64 38 82 36 88 46 C80 52 84 62 76 68 C66 64 58 64 52 56 Z" fill="#166534" stroke="#14532D" stroke-width="2.5" stroke-linejoin="round" />
      <path d="M18 49 L44 54 M82 49 L56 54" stroke="#4ADE80" stroke-width="1.8" stroke-linecap="round" opacity="0.65" />
      <circle cx="50" cy="48" r="8" fill="#DC2626" stroke="#991B1B" stroke-width="2" />
      <circle cx="42" cy="58" r="7.5" fill="#B91C1C" stroke="#7F1D1D" stroke-width="2" />
      <circle cx="58" cy="58" r="7.5" fill="#EF4444" stroke="#991B1B" stroke-width="2" />
      <circle cx="48" cy="45" r="2.2" fill="#FCA5A5" />
      <circle cx="56" cy="55" r="2" fill="#FCA5A5" />
    </svg>`,
  },
  {
    id: 'holiday-snowflake',
    name: 'Crystal Flake',
    category: 'Holiday',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <g stroke="#38BDF8" stroke-width="4.5" stroke-linecap="round" fill="none">
        <line x1="50" y1="12" x2="50" y2="88" />
        <line x1="12" y1="50" x2="88" y2="50" />
        <line x1="23" y1="23" x2="77" y2="77" />
        <line x1="77" y1="23" x2="23" y2="77" />
        <path d="M40 22 L50 30 L60 22 M40 78 L50 70 L60 78" />
        <path d="M22 40 L30 50 L22 60 M78 40 L70 50 L78 60" />
      </g>
      <circle cx="50" cy="50" r="9" fill="#E0F2FE" stroke="#0284C7" stroke-width="3" />
    </svg>`,
  },
  {
    id: 'holiday-ornament',
    name: 'Gold Bauble',
    category: 'Holiday',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M50 8 V20" stroke="#B45309" stroke-width="3" stroke-linecap="round" />
      <rect x="42" y="18" width="16" height="9" rx="2" fill="#F59E0B" stroke="#B45309" stroke-width="2" />
      <circle cx="50" cy="56" r="30" fill="#B91C1C" stroke="#7F1D1D" stroke-width="3" />
      <path d="M22 50 Q50 62 78 50" fill="none" stroke="#F5D061" stroke-width="4" />
      <path d="M23 62 Q50 74 77 62" fill="none" stroke="#F5D061" stroke-width="2.5" opacity="0.85" />
      <path d="M50 36 Q50 46 40 46 Q50 46 50 56 Q50 46 60 46 Q50 46 50 36 Z" fill="#FEF3C7" />
      <circle cx="37" cy="40" r="4" fill="#FCA5A5" opacity="0.45" />
    </svg>`,
  },
  {
    id: 'holiday-santa-hat',
    name: 'Santa Hat',
    category: 'Holiday',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M18 68 C22 32 48 16 74 28 C82 32 84 42 82 50 C70 40 62 46 68 68 Z" fill="#DC2626" stroke="#991B1B" stroke-width="2.5" stroke-linejoin="round" />
      <rect x="14" y="64" width="60" height="16" rx="8" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2.5" />
      <circle cx="82" cy="52" r="10" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2.5" />
    </svg>`,
  },
  {
    id: 'holiday-festive-bow',
    name: 'Crimson Bow',
    category: 'Holiday',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M50 44 C40 24 14 22 20 50 C24 62 44 52 50 48 Z" fill="#B91C1C" stroke="#7F1D1D" stroke-width="2.5" />
      <path d="M50 44 C60 24 86 22 80 50 C76 62 56 52 50 48 Z" fill="#B91C1C" stroke="#7F1D1D" stroke-width="2.5" />
      <path d="M42 50 C36 68 28 84 24 88 C32 82 42 74 48 54 Z" fill="#991B1B" />
      <path d="M58 50 C64 68 72 84 76 88 C68 82 58 74 52 54 Z" fill="#991B1B" />
      <circle cx="50" cy="46" r="8" fill="#F5D061" stroke="#B45309" stroke-width="2.5" />
    </svg>`,
  },
  {
    id: 'nye-champagne',
    name: 'Champagne Toast',
    category: 'Holiday',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <g transform="rotate(-16 36 52)">
        <path d="M26 24 H46 L42 54 C41 60 31 60 30 54 Z" fill="#FEF3C7" stroke="#B45309" stroke-width="2.5" />
        <path d="M28 36 H44 L42 54 C41 59 31 59 30 54 Z" fill="#F5D061" />
        <line x1="36" y1="58" x2="36" y2="82" stroke="#B45309" stroke-width="3" />
        <line x1="27" y1="82" x2="45" y2="82" stroke="#B45309" stroke-width="3" stroke-linecap="round" />
      </g>
      <g transform="rotate(16 64 52)">
        <path d="M54 24 H74 L70 54 C69 60 59 60 58 54 Z" fill="#FEF3C7" stroke="#B45309" stroke-width="2.5" />
        <path d="M56 36 H72 L70 54 C69 59 59 59 58 54 Z" fill="#F5D061" />
        <line x1="64" y1="58" x2="64" y2="82" stroke="#B45309" stroke-width="3" />
        <line x1="55" y1="82" x2="73" y2="82" stroke="#B45309" stroke-width="3" stroke-linecap="round" />
      </g>
      <path d="M50 8 L50 18 M42 13 L46 19 M58 13 L54 19" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round" />
    </svg>`,
  },
  {
    id: 'nye-2027-badge',
    name: '2027 Gold Badge',
    category: 'Holiday',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <rect x="8" y="26" width="84" height="48" rx="12" fill="#0C0F1A" stroke="#D4AF37" stroke-width="3.5" />
      <rect x="14" y="32" width="72" height="36" rx="8" fill="none" stroke="#F5D061" stroke-width="1.2" opacity="0.7" />
      <text x="50" y="57" text-anchor="middle" font-family="'Fredoka', sans-serif" font-size="22" font-weight="700" letter-spacing="2" fill="#F5D061">2027</text>
      <circle cx="20" cy="20" r="3" fill="#F5D061" />
      <circle cx="80" cy="80" r="3" fill="#F5D061" />
    </svg>`,
  },
  {
    id: 'holiday-snowman',
    name: 'Cozy Snowman',
    category: 'Holiday',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <circle cx="50" cy="68" r="22" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="3" />
      <circle cx="50" cy="38" r="16" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="3" />
      <rect x="35" y="49" width="30" height="8" rx="4" fill="#EF4444" stroke="#7F1D1D" stroke-width="2" />
      <path d="M56 54 L65 68 L56 70 L50 56 Z" fill="#EF4444" stroke="#7F1D1D" stroke-width="2" stroke-linejoin="round" />
      <circle cx="44" cy="35" r="2.5" fill="#1E3A5F" />
      <circle cx="56" cy="35" r="2.5" fill="#1E3A5F" />
      <polygon points="50,38 64,41 50,44" fill="#F97316" stroke="#9A3412" stroke-width="1.6" />
      <path d="M36 26 C38 10 62 10 64 26 Z" fill="#2563EB" stroke="#1E3A5F" stroke-width="2.5" />
      <circle cx="50" cy="11" r="5" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="2" />
    </svg>`,
  },
  {
    id: 'holiday-gift-box',
    name: 'Holiday Gift',
    category: 'Holiday',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <rect x="18" y="38" width="64" height="46" rx="6" fill="#EF4444" stroke="#7F1D1D" stroke-width="3" />
      <rect x="13" y="28" width="74" height="14" rx="4" fill="#DC2626" stroke="#7F1D1D" stroke-width="3" />
      <rect x="44" y="28" width="12" height="56" fill="#FBBF24" stroke="#92400E" stroke-width="2.2" />
      <path d="M50 28 C38 10 20 14 30 28 Z" fill="#FBBF24" stroke="#92400E" stroke-width="2.5" stroke-linejoin="round" />
      <path d="M50 28 C62 10 80 14 70 28 Z" fill="#FBBF24" stroke="#92400E" stroke-width="2.5" stroke-linejoin="round" />
    </svg>`,
  },
  {
    id: 'holiday-candycane',
    name: 'Candy Cane',
    category: 'Holiday',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M40 86 V36 C40 16 68 16 68 36" fill="none" stroke="#7F1D1D" stroke-width="18" stroke-linecap="round" />
      <path d="M40 86 V36 C40 16 68 16 68 36" fill="none" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" />
      <path d="M40 86 V36 C40 16 68 16 68 36" fill="none" stroke="#EF4444" stroke-width="12" stroke-dasharray="8 8" stroke-linecap="round" />
      <path d="M40 50 C26 42 20 52 32 58 Z M40 50 C54 42 60 52 48 58 Z" fill="#16A34A" stroke="#14532D" stroke-width="2" />
      <circle cx="40" cy="51" r="4" fill="#22C55E" stroke="#14532D" stroke-width="2" />
    </svg>`,
  },
  {
    id: 'holiday-jingle-bell',
    name: 'Jingle Bell',
    category: 'Holiday',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <circle cx="50" cy="18" r="7" fill="none" stroke="#92400E" stroke-width="4" />
      <circle cx="50" cy="54" r="30" fill="#FBBF24" stroke="#92400E" stroke-width="3.5" />
      <line x1="30" y1="60" x2="70" y2="60" stroke="#92400E" stroke-width="4" stroke-linecap="round" />
      <circle cx="50" cy="60" r="6" fill="#92400E" />
      <circle cx="38" cy="40" r="6" fill="#FFFFFF" opacity="0.85" />
    </svg>`,
  },

  // --- CUTE ---
  {
    id: 'cute-ribbon',
    name: 'Coquette Bow',
    category: 'Cute',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M50 44 C42 28 15 26 22 52 C26 62 44 52 50 48 Z" fill="#FF6B81" />
      <path d="M50 44 C58 28 85 26 78 52 C74 62 56 52 50 48 Z" fill="#FF6B81" />
      <path d="M42 50 C38 68 30 84 26 88 C32 82 42 74 48 54 Z" fill="#FF526C" />
      <path d="M58 50 C62 68 70 84 74 88 C68 82 58 74 52 54 Z" fill="#FF526C" />
      <circle cx="50" cy="47" r="7" fill="#FFA3B1" stroke="#FF526C" stroke-width="2" />
    </svg>`,
  },
  {
    id: 'cute-sparkle-star',
    name: 'Retro Sparkle',
    category: 'Cute',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M50 6 Q50 50 6 50 Q50 50 50 94 Q50 50 94 50 Q50 50 50 6 Z" fill="#FFD166" stroke="#F59E0B" stroke-width="3" />
      <circle cx="50" cy="50" r="5" fill="#FFFFFF" />
      <circle cx="24" cy="24" r="3" fill="#FFD166" />
      <circle cx="76" cy="76" r="3" fill="#FFD166" />
    </svg>`,
  },
  {
    id: 'cute-cherries',
    name: 'Sweet Cherries',
    category: 'Cute',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M35 55 C38 28 55 18 68 16" fill="none" stroke="#22C55E" stroke-width="4" stroke-linecap="round" />
      <path d="M65 60 C62 35 58 20 68 16" fill="none" stroke="#16A34A" stroke-width="4" stroke-linecap="round" />
      <path d="M68 16 Q82 14 86 24 Q76 28 68 16 Z" fill="#4ADE80" stroke="#16A34A" stroke-width="2" />
      <circle cx="34" cy="65" r="18" fill="#E11D48" />
      <circle cx="28" cy="59" r="5" fill="#FDA4AF" opacity="0.8" />
      <circle cx="68" cy="68" r="18" fill="#BE123C" />
      <circle cx="62" cy="62" r="5" fill="#FDA4AF" opacity="0.8" />
    </svg>`,
  },
  {
    id: 'cute-daisy',
    name: 'Spring Daisy',
    category: 'Cute',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <g fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2">
        <ellipse cx="50" cy="22" rx="10" ry="16" />
        <ellipse cx="50" cy="78" rx="10" ry="16" />
        <ellipse cx="22" cy="50" rx="16" ry="10" />
        <ellipse cx="78" cy="50" rx="16" ry="10" />
        <ellipse cx="30" cy="30" rx="14" ry="10" transform="rotate(45 30 30)" />
        <ellipse cx="70" cy="70" rx="14" ry="10" transform="rotate(45 70 70)" />
        <ellipse cx="70" cy="30" rx="14" ry="10" transform="rotate(-45 70 30)" />
        <ellipse cx="30" cy="70" rx="14" ry="10" transform="rotate(-45 30 70)" />
      </g>
      <circle cx="50" cy="50" r="16" fill="#FBBF24" stroke="#F59E0B" stroke-width="2" />
      <circle cx="46" cy="46" r="3" fill="#FEF08A" />
    </svg>`,
  },
  {
    id: 'cute-strawberry',
    name: 'Sweet Berry',
    category: 'Cute',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M50 86 C26 78 20 48 30 34 C38 24 62 24 70 34 C80 48 74 78 50 86 Z" fill="#F43F5E" stroke="#9F1239" stroke-width="3" />
      <path d="M32 32 Q50 42 68 32 L58 20 L50 26 L42 20 Z" fill="#22C55E" stroke="#15803D" stroke-width="2.5" stroke-linejoin="round" />
      <circle cx="38" cy="48" r="2.2" fill="#FEF08A" />
      <circle cx="50" cy="52" r="2.2" fill="#FEF08A" />
      <circle cx="62" cy="48" r="2.2" fill="#FEF08A" />
      <circle cx="43" cy="64" r="2.2" fill="#FEF08A" />
      <circle cx="57" cy="64" r="2.2" fill="#FEF08A" />
      <circle cx="50" cy="74" r="2.2" fill="#FEF08A" />
    </svg>`,
  },
  {
    id: 'cute-butterfly',
    name: 'Butterfly',
    category: 'Cute',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M48 48 C34 18 10 20 14 44 C18 58 36 58 48 52 Z" fill="#C084FC" stroke="#6B21A8" stroke-width="2.8" />
      <path d="M52 48 C66 18 90 20 86 44 C82 58 64 58 52 52 Z" fill="#C084FC" stroke="#6B21A8" stroke-width="2.8" />
      <path d="M48 54 C32 58 20 74 30 82 C40 86 48 72 48 58 Z" fill="#F472B6" stroke="#831843" stroke-width="2.5" />
      <path d="M52 54 C68 58 80 74 70 82 C60 86 52 72 52 58 Z" fill="#F472B6" stroke="#831843" stroke-width="2.5" />
      <rect x="46" y="34" width="8" height="36" rx="4" fill="#3B0764" />
      <path d="M48 34 Q40 20 34 22 M52 34 Q60 20 66 22" fill="none" stroke="#3B0764" stroke-width="2.5" stroke-linecap="round" />
    </svg>`,
  },
  {
    id: 'cute-rainbow',
    name: 'Mini Rainbow',
    category: 'Cute',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M16 68 A34 34 0 0 1 84 68" fill="none" stroke="#F43F5E" stroke-width="8" stroke-linecap="round" />
      <path d="M24 68 A26 26 0 0 1 76 68" fill="none" stroke="#FBBF24" stroke-width="8" stroke-linecap="round" />
      <path d="M32 68 A18 18 0 0 1 68 68" fill="none" stroke="#38BDF8" stroke-width="8" stroke-linecap="round" />
      <circle cx="20" cy="70" r="9" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2" />
      <circle cx="30" cy="72" r="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2" />
      <circle cx="80" cy="70" r="9" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2" />
      <circle cx="70" cy="72" r="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2" />
    </svg>`,
  },
  {
    id: 'cute-moon',
    name: 'Dreamy Moon',
    category: 'Cute',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M62 18 A34 34 0 1 0 82 68 A26 26 0 1 1 62 18 Z" fill="#FDE047" stroke="#CA8A04" stroke-width="3" stroke-linejoin="round" />
      <path d="M74 22 Q74 30 82 30 Q74 30 74 38 Q74 30 66 30 Q74 30 74 22 Z" fill="#FEF08A" stroke="#CA8A04" stroke-width="1.8" />
    </svg>`,
  },
  {
    id: 'cute-bear',
    name: 'Teddy Bear',
    category: 'Cute',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <circle cx="26" cy="28" r="13" fill="#B47A4C" stroke="#5C3317" stroke-width="3" />
      <circle cx="26" cy="28" r="6" fill="#FDE6C4" />
      <circle cx="74" cy="28" r="13" fill="#B47A4C" stroke="#5C3317" stroke-width="3" />
      <circle cx="74" cy="28" r="6" fill="#FDE6C4" />
      <circle cx="50" cy="54" r="32" fill="#C68B59" stroke="#5C3317" stroke-width="3" />
      <ellipse cx="50" cy="62" rx="14" ry="11" fill="#FDE6C4" />
      <circle cx="38" cy="48" r="4" fill="#5C3317" />
      <circle cx="62" cy="48" r="4" fill="#5C3317" />
      <ellipse cx="30" cy="56" rx="5.5" ry="3.5" fill="#FDA4AF" />
      <ellipse cx="70" cy="56" rx="5.5" ry="3.5" fill="#FDA4AF" />
      <ellipse cx="50" cy="58" rx="4.5" ry="3.2" fill="#5C3317" />
      <path d="M44 65 Q50 70 56 65" fill="none" stroke="#5C3317" stroke-width="2.5" stroke-linecap="round" />
    </svg>`,
  },
  {
    id: 'cute-cupcake',
    name: 'Cupcake',
    category: 'Cute',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M24 54 L32 84 H68 L76 54 Z" fill="#FDE68A" stroke="#B45309" stroke-width="3" stroke-linejoin="round" />
      <line x1="38" y1="54" x2="42" y2="84" stroke="#D97706" stroke-width="2" />
      <line x1="50" y1="54" x2="50" y2="84" stroke="#D97706" stroke-width="2" />
      <line x1="62" y1="54" x2="58" y2="84" stroke="#D97706" stroke-width="2" />
      <path d="M22 54 C18 38 34 34 36 30 C40 20 60 20 64 30 C66 34 82 38 78 54 Z" fill="#F9A8D4" stroke="#BE185D" stroke-width="3" stroke-linejoin="round" />
      <circle cx="50" cy="20" r="7" fill="#E11D48" stroke="#881337" stroke-width="2.5" />
    </svg>`,
  },

  // --- LOVE ---
  {
    id: 'love-double-heart',
    name: 'Twin Hearts',
    category: 'Love',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M45 28 C35 15 15 20 15 40 C15 62 45 78 45 78 C45 78 75 62 75 40 C75 20 55 15 45 28 Z" fill="#FF526C" />
      <path d="M68 40 C60 30 45 34 45 50 C45 68 68 80 68 80 C68 80 91 68 91 50 C91 34 76 30 68 40 Z" fill="#FDA4AF" stroke="#FF526C" stroke-width="2" />
    </svg>`,
  },
  {
    id: 'love-envelope',
    name: 'Love Letter',
    category: 'Love',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <rect x="14" y="28" width="72" height="48" rx="8" fill="#FFF1F2" stroke="#FDA4AF" stroke-width="3" />
      <path d="M16 32 L50 56 L84 32" fill="none" stroke="#FB7185" stroke-width="3" stroke-linecap="round" />
      <circle cx="50" cy="56" r="8" fill="#E11D48" />
      <path d="M50 52 C48 49 44 50 44 54 C44 58 50 62 50 62 C50 62 56 58 56 54 C56 50 52 49 50 52 Z" fill="#FFFFFF" />
    </svg>`,
  },
  {
    id: 'love-kiss-mark',
    name: 'Kiss Stamp',
    category: 'Love',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M20 48 Q34 34 50 44 Q66 34 80 48 Q64 54 50 50 Q36 54 20 48 Z" fill="#E11D48" />
      <path d="M24 52 Q36 68 50 68 Q64 68 76 52 Q64 62 50 60 Q36 62 24 52 Z" fill="#BE123C" />
    </svg>`,
  },
  {
    id: 'love-sparkle-heart',
    name: 'Glow Heart',
    category: 'Love',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M50 30 C38 14 14 20 16 44 C18 68 50 84 50 84 C50 84 82 68 84 44 C86 20 62 14 50 30 Z" fill="#FB7185" stroke="#BE123C" stroke-width="3.2" stroke-linejoin="round" />
      <circle cx="34" cy="40" r="5" fill="#FFFFFF" opacity="0.85" />
      <path d="M78 14 Q78 24 88 24 Q78 24 78 34 Q78 24 68 24 Q78 24 78 14 Z" fill="#FDE047" stroke="#CA8A04" stroke-width="2" />
    </svg>`,
  },

  // --- CELEBRATION ---
  {
    id: 'party-popper',
    name: 'Party Popper',
    category: 'Celebration',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M20 80 L38 34 L72 68 Z" fill="#F59E0B" stroke="#D97706" stroke-width="3" />
      <path d="M30 52 L54 76" stroke="#EF4444" stroke-width="4" />
      <path d="M34 42 L64 72" stroke="#3B82F6" stroke-width="4" />
      <circle cx="58" cy="26" r="5" fill="#EF4444" />
      <circle cx="76" cy="40" r="4" fill="#3B82F6" />
      <circle cx="70" cy="18" r="4" fill="#10B981" />
      <rect x="78" y="24" width="7" height="7" rx="1" fill="#8B5CF6" transform="rotate(30 81 27)" />
      <rect x="44" cy="16" width="6" height="6" rx="1" fill="#F59E0B" transform="rotate(15 47 19)" />
    </svg>`,
  },
  {
    id: 'celebration-crown',
    name: 'Gold Crown',
    category: 'Celebration',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M16 68 L24 32 L40 48 L50 24 L60 48 L76 32 L84 68 Z" fill="#FBBF24" stroke="#D97706" stroke-width="3" stroke-linejoin="round" />
      <rect x="16" y="68" width="68" height="8" rx="2" fill="#F59E0B" />
      <circle cx="24" cy="32" r="3.5" fill="#EF4444" />
      <circle cx="50" cy="24" r="4" fill="#3B82F6" />
      <circle cx="76" cy="32" r="3.5" fill="#10B981" />
    </svg>`,
  },
  {
    id: 'celebration-sparkler',
    name: 'Disco Ball',
    category: 'Celebration',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="34" fill="#E2E8F0" stroke="#64748B" stroke-width="2" />
      <line x1="50" y1="6" x2="50" y2="16" stroke="#64748B" stroke-width="3" />
      <path d="M26 38 H74 M20 50 H80 M26 62 H74 M36 20 V80 M50 16 V84 M64 20 V80" stroke="#94A3B8" stroke-width="1.5" />
      <path d="M42 32 L48 38 L42 44 L36 38 Z" fill="#FFFFFF" opacity="0.9" />
      <path d="M60 52 L64 56 L60 60 L56 56 Z" fill="#FFFFFF" opacity="0.9" />
    </svg>`,
  },
  {
    id: 'celebration-balloon',
    name: 'Party Balloon',
    category: 'Celebration',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M50 66 Q44 78 52 90" fill="none" stroke="#94A3B8" stroke-width="3" stroke-linecap="round" />
      <ellipse cx="50" cy="40" rx="24" ry="28" fill="#F43F5E" stroke="#9F1239" stroke-width="3" />
      <polygon points="45,67 55,67 50,73" fill="#E11D48" />
      <ellipse cx="40" cy="30" rx="5" ry="9" transform="rotate(-20 40 30)" fill="#FFFFFF" opacity="0.55" />
    </svg>`,
  },
  {
    id: 'celebration-diamond',
    name: 'Diamond Gem',
    category: 'Celebration',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <polygon points="26,24 74,24 88,44 50,84 12,44" fill="#38BDF8" stroke="#0369A1" stroke-width="3" stroke-linejoin="round" />
      <polygon points="26,24 50,24 38,44 12,44" fill="#BAE6FD" opacity="0.8" />
      <line x1="12" y1="44" x2="88" y2="44" stroke="#0369A1" stroke-width="2.5" />
      <line x1="38" y1="44" x2="50" y2="84" stroke="#0369A1" stroke-width="2.2" />
      <line x1="62" y1="44" x2="50" y2="84" stroke="#0369A1" stroke-width="2.2" />
    </svg>`,
  },
  {
    id: 'celebration-lightning',
    name: 'Flash Bolt',
    category: 'Celebration',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <polygon points="58,10 24,54 48,54 40,90 76,44 52,44" fill="#FACC15" stroke="#A16207" stroke-width="3.2" stroke-linejoin="round" />
    </svg>`,
  },

  // --- PHOTO & RETRO ---
  {
    id: 'photo-rangefinder',
    name: 'Retro 35mm',
    category: 'Photo',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <rect x="14" y="32" width="72" height="46" rx="6" fill="#292524" stroke="#1C1917" stroke-width="3" />
      <rect x="14" y="32" width="72" height="14" fill="#D6D3D1" />
      <circle cx="50" cy="55" r="18" fill="#44403C" stroke="#D6D3D1" stroke-width="3" />
      <circle cx="50" cy="55" r="10" fill="#0284C7" />
      <circle cx="47" cy="52" r="3" fill="#FFFFFF" opacity="0.8" />
      <rect x="66" y="36" width="12" height="7" rx="1.5" fill="#FAFAF9" stroke="#78716C" stroke-width="1.5" />
      <rect x="22" y="26" width="10" height="6" rx="1" fill="#78716C" />
    </svg>`,
  },
  {
    id: 'photo-polaroid-frame',
    name: 'Mini Snap',
    category: 'Photo',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <rect x="22" y="16" width="56" height="68" rx="3" fill="#FAF8F5" stroke="#D6D3D1" stroke-width="2.5" />
      <rect x="28" y="22" width="44" height="44" fill="#38BDF8" />
      <circle cx="40" cy="34" r="6" fill="#FBBF24" />
      <path d="M28 58 L42 46 L54 54 L62 48 L72 58 Z" fill="#34D399" />
    </svg>`,
  },
  {
    id: 'photo-smiley-badge',
    name: '70s Smile',
    category: 'Photo',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="38" fill="#FBBF24" stroke="#1F2937" stroke-width="3.5" />
      <ellipse cx="38" cy="42" rx="4" ry="7" fill="#1F2937" />
      <ellipse cx="62" cy="42" rx="4" ry="7" fill="#1F2937" />
      <path d="M34 58 Q50 74 66 58" fill="none" stroke="#1F2937" stroke-width="4.5" stroke-linecap="round" />
    </svg>`,
  },
  {
    id: 'photo-sunglasses',
    name: 'Retro Shades',
    category: 'Photo',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <rect x="10" y="34" width="36" height="26" rx="8" fill="#1C1917" stroke="#F43F5E" stroke-width="3.5" />
      <rect x="54" y="34" width="36" height="26" rx="8" fill="#1C1917" stroke="#F43F5E" stroke-width="3.5" />
      <path d="M46 44 Q50 38 54 44" fill="none" stroke="#F43F5E" stroke-width="4" stroke-linecap="round" />
      <line x1="18" y1="42" x2="28" y2="52" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.5" />
      <line x1="62" y1="42" x2="72" y2="52" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.5" />
    </svg>`,
  },
  {
    id: 'photo-clapper',
    name: 'Film Slate',
    category: 'Photo',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <rect x="14" y="38" width="72" height="46" rx="6" fill="#27272A" stroke="#18181B" stroke-width="3" />
      <polygon points="14,38 86,38 82,22 10,22" fill="#F4F4F5" stroke="#18181B" stroke-width="3" stroke-linejoin="round" />
      <polygon points="24,22 36,22 40,38 28,38" fill="#18181B" />
      <polygon points="48,22 60,22 64,38 52,38" fill="#18181B" />
      <line x1="24" y1="54" x2="76" y2="54" stroke="#71717A" stroke-width="2.5" />
      <line x1="24" y1="68" x2="60" y2="68" stroke="#71717A" stroke-width="2.5" />
    </svg>`,
  },
  {
    id: 'photo-sun',
    name: 'Golden Sun',
    category: 'Photo',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <g stroke="#F59E0B" stroke-width="5" stroke-linecap="round">
        <line x1="50" y1="10" x2="50" y2="20" />
        <line x1="50" y1="80" x2="50" y2="90" />
        <line x1="10" y1="50" x2="20" y2="50" />
        <line x1="80" y1="50" x2="90" y2="50" />
        <line x1="22" y1="22" x2="29" y2="29" />
        <line x1="71" y1="71" x2="78" y2="78" />
        <line x1="78" y1="22" x2="71" y2="29" />
        <line x1="29" y1="71" x2="22" y2="78" />
      </g>
      <circle cx="50" cy="50" r="22" fill="#FDE047" stroke="#D97706" stroke-width="3" />
    </svg>`,
  },
];

export const VECTOR_STICKERS: VectorSticker[] = RAW_STICKERS.map(s => ({
  ...s,
  dataUrl: svgToDataUrl(s.svg),
}));
