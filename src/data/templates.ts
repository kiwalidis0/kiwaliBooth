import type { TemplateConfig } from '../types/photobooth';

export const TEMPLATES: TemplateConfig[] = [
  // ─────────────────────────────────────────────
  // CLASSIC
  // ─────────────────────────────────────────────
  {
    id: 'classic-white',
    name: 'Classic White',
    description: 'Clean white photobooth print with simple borders and timeless styling',
    theme: 'white',
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
    textColor: '#111116',
    accentColor: '#FF6F61',
  },

  // ─────────────────────────────────────────────
  // INSTANT FILM
  // ─────────────────────────────────────────────
  {
    id: 'polaroid-cream',
    name: 'Instant Polaroid',
    description: 'Warm instant-film paper with a clean frame and nostalgic print feel',
    theme: 'polaroid',
    backgroundColor: '#FAF7F2',
    borderColor: '#E7DFD5',
    textColor: '#2D2825',
    accentColor: '#B77945',
  },

  // ─────────────────────────────────────────────
  // ANALOG FILM
  // ─────────────────────────────────────────────
  {
    id: 'filmstrip-35mm',
    name: '35mm Negative',
    description: 'Dark analog film with sprocket holes, frame numbers, and negative-strip details',
    theme: 'filmstrip',
    backgroundColor: '#111113',
    borderColor: '#29292F',
    textColor: '#F5F5F4',
    accentColor: '#F5B942',
  },

  // ─────────────────────────────────────────────
  // EDITORIAL
  // ─────────────────────────────────────────────
  {
    id: 'minimal-studio',
    name: 'Editorial',
    description: 'Quiet gallery-inspired layout with fine borders and generous white space',
    theme: 'minimal',
    backgroundColor: '#FAFAF9',
    borderColor: '#D6D3D1',
    textColor: '#1C1917',
    accentColor: '#78716C',
  },

  // ─────────────────────────────────────────────
  // RETRO 90s
  // ─────────────────────────────────────────────
  {
    id: 'retro-90s',
    name: 'Disposable 90s',
    description: 'Warm disposable-camera colors with nostalgic grain and imperfect analog character',
    theme: 'retro90',
    backgroundColor: '#F4EBDD',
    borderColor: '#DCCBB7',
    textColor: '#594335',
    accentColor: '#C65F45',
  },

  // ─────────────────────────────────────────────
  // CUTE / HAND-DRAWN
  // ─────────────────────────────────────────────
  {
    id: 'pastel-doodles',
    name: 'Pastel Doodles',
    description: 'Playful hand-drawn details with soft pinks and cute scrapbook energy',
    theme: 'doodles',
    backgroundColor: '#FFF7FA',
    borderColor: '#F5D9E3',
    textColor: '#8F3158',
    accentColor: '#F27BA9',
  },

  // ─────────────────────────────────────────────
  // SIGNATURE
  // ─────────────────────────────────────────────
  {
    id: 'playful-blocks',
    name: 'Kiwali Pop',
    description: 'Bold playful blocks with punchy coral, sunny yellow, and a cheerful personality',
    theme: 'colorblocks',
    backgroundColor: '#FFF9E8',
    borderColor: '#18181B',
    textColor: '#18181B',
    accentColor: '#FF6F61',
  },

  // ─────────────────────────────────────────────
  // DREAMY
  // ─────────────────────────────────────────────
  {
    id: 'pastel-cloud',
    name: 'Pastel Dream',
    description: 'Soft lavender and strawberry-milk tones inspired by dreamy stationery and stickers',
    theme: 'pastel',
    backgroundColor: '#FBF7FF',
    borderColor: '#E9DDF7',
    textColor: '#713F8F',
    accentColor: '#C084FC',
  },

  // ─────────────────────────────────────────────
  // CINEMATIC
  // ─────────────────────────────────────────────
  {
    id: 'film-noir',
    name: 'Midnight Film',
    description: 'Moody black film styling with warm highlights and cinematic analog details',
    theme: 'noir',
    backgroundColor: '#111113',
    borderColor: '#2C2C32',
    textColor: '#F5F5F4',
    accentColor: '#FFD166',
  },

  // ─────────────────────────────────────────────
  // HOLIDAY EDITION (CHRISTMAS & NEW YEAR)
  // ─────────────────────────────────────────────
  {
    id: 'holiday-pine',
    name: 'Nordic Pine',
    description: 'Warm linen paper with draped evergreen garland, glowing fairy lights, and a crimson wax seal',
    theme: 'holiday-pine',
    category: 'holiday',
    seasonTag: 'Christmas',
    backgroundColor: '#FBF8F3',
    borderColor: '#1B4332',
    textColor: '#1B4332',
    accentColor: '#B91C1C',
  },
  {
    id: 'holiday-crimson',
    name: 'Crimson Holiday',
    description: 'Luxury tartan gift-wrap stock with satin gold ribbon bow, hanging ornaments, and cream photo mats',
    theme: 'holiday-crimson',
    category: 'holiday',
    seasonTag: 'Christmas',
    backgroundColor: '#7F1D1D',
    borderColor: '#D4AF37',
    textColor: '#FEF3C7',
    accentColor: '#F5D061',
  },
  {
    id: 'holiday-frost',
    name: 'Frosted Snowfall',
    description: 'Winter-sky snowglobe print with sculpted icicle lace, crystal snowflakes, and snowy pine silhouettes',
    theme: 'holiday-frost',
    category: 'holiday',
    seasonTag: 'Winter',
    backgroundColor: '#F0F7FF',
    borderColor: '#93C5FD',
    textColor: '#1E3A5F',
    accentColor: '#3B82F6',
  },
  {
    id: 'holiday-candycane',
    name: 'Candy Cane Vintage',
    description: '1950s North Pole postcard with peppermint-stripe trim, retro red photo corners, and DEC 25 postmark',
    theme: 'holiday-candycane',
    category: 'holiday',
    seasonTag: 'Christmas',
    backgroundColor: '#FFFDF7',
    borderColor: '#DC2626',
    textColor: '#7F1D1D',
    accentColor: '#DC2626',
  },
  {
    id: 'nye-midnight',
    name: 'Midnight 2027',
    description: 'Art Deco Gatsby midnight sky with golden sunburst rays, metallic fireworks, and a 2027 marquee crest',
    theme: 'nye-midnight',
    category: 'holiday',
    seasonTag: 'New Year',
    backgroundColor: '#0C0F1A',
    borderColor: '#D4AF37',
    textColor: '#F8FAFC',
    accentColor: '#F5D061',
  },
  {
    id: 'nye-champagne',
    name: 'Champagne Toast',
    description: 'Warm pearl-champagne stock with rising bubbles, gold & rose-gold streamers, and clinking flutes',
    theme: 'nye-champagne',
    category: 'holiday',
    seasonTag: 'New Year',
    backgroundColor: '#FAF5EB',
    borderColor: '#C8A252',
    textColor: '#3B2F2F',
    accentColor: '#B4842C',
  },

  // ─────────────────────────────────────────────
  // HOLIDAY PALS (CARTOONY CUTE ANIMALS)
  // ─────────────────────────────────────────────
  {
    id: 'holiday-capybara',
    name: 'Yuzu Capybara',
    description: 'Cozy Santa capybaras with balancing yuzu tangerines, red scarves, and warm winter steam swirls',
    theme: 'holiday-capybara',
    category: 'holiday',
    seasonTag: 'Holiday Pals',
    backgroundColor: '#FFF9EB',
    borderColor: '#92400E',
    textColor: '#78350F',
    accentColor: '#EA580C',
  },
  {
    id: 'holiday-cat',
    name: 'Santa Kitty',
    description: 'Cute blushing Christmas kittens with Santa hats, paw prints, dangling baubles, and gift stockings',
    theme: 'holiday-cat',
    category: 'holiday',
    seasonTag: 'Holiday Pals',
    backgroundColor: '#FFF5F7',
    borderColor: '#BE123C',
    textColor: '#881337',
    accentColor: '#E11D48',
  },
  {
    id: 'holiday-dog',
    name: 'Reindeer Pup',
    description: 'Adorable floppy-eared puppies wearing decorated reindeer antlers, bow ties, and peppermint bones',
    theme: 'holiday-dog',
    category: 'holiday',
    seasonTag: 'Holiday Pals',
    backgroundColor: '#FEF6E9',
    borderColor: '#7C2D12',
    textColor: '#7C2D12',
    accentColor: '#DC2626',
  },
  {
    id: 'holiday-monkey',
    name: 'Jingle Monkey',
    description: 'Playful Santa monkeys swinging from fairy-light pine vines with wrapped gifts and festive stars',
    theme: 'holiday-monkey',
    category: 'holiday',
    seasonTag: 'Holiday Pals',
    backgroundColor: '#FEFCE8',
    borderColor: '#854D0E',
    textColor: '#713F12',
    accentColor: '#16A34A',
  },
  {
    id: 'holiday-penguin',
    name: 'Snowy Penguin',
    description: 'Chubby winter penguins in striped knit beanies and scarves surrounded by snow puffs and crystal flakes',
    theme: 'holiday-penguin',
    category: 'holiday',
    seasonTag: 'Holiday Pals',
    backgroundColor: '#EEF8FF',
    borderColor: '#1E3A8A',
    textColor: '#1E3A8A',
    accentColor: '#0284C7',
  },
  {
    id: 'holiday-pig',
    name: 'Festive Piggy',
    description: 'Sweet rosy-cheeked holiday piggies in Santa hats and winter sweaters with hot cocoa and candy swirls',
    theme: 'holiday-pig',
    category: 'holiday',
    seasonTag: 'Holiday Pals',
    backgroundColor: '#FFF2F6',
    borderColor: '#DB2777',
    textColor: '#9D174D',
    accentColor: '#E11D48',
  },
];

export const DEFAULT_CUSTOM_THEME: TemplateConfig = {
  id: 'custom',
  name: 'Custom Theme',
  description: 'Your personalized colors and style',
  theme: 'custom',
  backgroundColor: '#FFF0F5',
  borderColor: '#FFD1DC',
  textColor: '#4A154B',
  accentColor: '#FF6F61',
};

export const HOLIDAY_EMOJI_PRESETS = [
  '🎄', '🎅', '⛄', '❄️', '🎁', '🦌', '🔔', '🥂', '🎆', '🧣', '🍪', '🕯️',
];

export const STICKER_PRESETS = [
  ...HOLIDAY_EMOJI_PRESETS,
  '✨', '💖', '🎀', '⭐', '🌸', '🧸', '🐰', '🍒', '🦋', '🥑', '🕶️', '🔥',
  '📸', '💌', '🐱', '🍕', '🍰', '🎉', '💐', '🍓', '🍭', '🧁', '🌻',
  '🐣', '🐶', '🦄', '🌈', '⚡', '🌙', '💫', '☀️', '🎈', '🎂', '👑', '💎',
  '💄', '💋', '✌️', '🫰', '🥰', '🥳', '😎', '🥹', '🫶', '❤️‍🔥', '🤍', '🎬',
];

export const MEMORY_STAMP_PRESETS = {
  holiday: [
    'Merry Christmas!',
    'Happy 2027!',
    'Winter Memories',
    'Cozy Holiday',
    'Warm Wishes',
  ],
  classic: [
    'Best Night Ever',
    'Good Times',
    'Core Memory',
    'With My Favs',
    'Say Cheese!',
  ],
} as const;

