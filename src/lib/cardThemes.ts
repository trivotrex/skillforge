export type CardThemeId =
  | 'default'
  | 'ember-forge'
  | 'aurora-veil'
  | 'gilded-royal'
  | 'cyber-neon'
  | 'hologram-prism'
  | 'sakura-silk'
  | 'midnight-cosmos';

export type CardEffectId =
  | 'glisten'
  | 'neon-glow'
  | 'animated-border'
  | 'shimmer-foil'
  | 'floating-sparks'
  | 'starfield-twinkle'
  | 'aurora-wave'
  | 'tilt-3d';

export interface CardThemeSpec {
  id: CardThemeId;
  name: string;
  tagline: string;
  priceIdr: number;
  accentHex: string;
  secondaryHex: string;
  swatchGradient: string;
  surfaceClass: string;
  isDarkThemeSurface?: boolean;
}

export interface CardEffectSpec {
  id: CardEffectId;
  name: string;
  description: string;
  priceIdr: number;
  category: 'Light' | 'Border' | 'Particles' | 'Motion';
}

export const CARD_THEMES: readonly CardThemeSpec[] = [
  {
    id: 'default',
    name: 'Classic Paper',
    tagline: 'Standard warm SkillForge card',
    priceIdr: 0,
    accentHex: '#d94826',
    secondaryHex: '#f59e0b',
    swatchGradient: 'linear-gradient(135deg, #f7f4ee 0%, #ebe4d8 100%)',
    surfaceClass: 'sf-theme-default',
  },
  {
    id: 'ember-forge',
    name: 'Ember Forge',
    tagline: 'Kiln-fired terracotta & molten edge',
    priceIdr: 12000,
    accentHex: '#ff5e3a',
    secondaryHex: '#f59e0b',
    swatchGradient: 'linear-gradient(135deg, #ff5e3a 0%, #b91c1c 55%, #1c1917 100%)',
    surfaceClass: 'sf-theme-ember-forge',
  },
  {
    id: 'aurora-veil',
    name: 'Aurora Veil',
    tagline: 'Emerald, cyan & indigo northern lights',
    priceIdr: 15000,
    accentHex: '#10b981',
    secondaryHex: '#38bdf8',
    swatchGradient: 'linear-gradient(135deg, #10b981 0%, #06b6d4 52%, #6366f1 100%)',
    surfaceClass: 'sf-theme-aurora-veil',
  },
  {
    id: 'gilded-royal',
    name: 'Gilded Royal',
    tagline: 'Championship gold & champagne sheen',
    priceIdr: 15000,
    accentHex: '#eab308',
    secondaryHex: '#f59e0b',
    swatchGradient: 'linear-gradient(135deg, #fde047 0%, #d97706 55%, #78350f 100%)',
    surfaceClass: 'sf-theme-gilded-royal',
  },
  {
    id: 'cyber-neon',
    name: 'Cyber Pulse',
    tagline: 'Electric cyan & violet circuit rim',
    priceIdr: 15000,
    accentHex: '#06b6d4',
    secondaryHex: '#a855f7',
    swatchGradient: 'linear-gradient(135deg, #22d3ee 0%, #6366f1 55%, #a855f7 100%)',
    surfaceClass: 'sf-theme-cyber-neon',
  },
  {
    id: 'hologram-prism',
    name: 'Prism Foil',
    tagline: 'Iridescent holographic collectible finish',
    priceIdr: 18000,
    accentHex: '#ec4899',
    secondaryHex: '#38bdf8',
    swatchGradient:
      'linear-gradient(135deg, #f472b6 0%, #facc15 28%, #34d399 56%, #38bdf8 80%, #a78bfa 100%)',
    surfaceClass: 'sf-theme-hologram-prism',
  },
  {
    id: 'sakura-silk',
    name: 'Sakura Silk',
    tagline: 'Soft rose-quartz satin & petal tint',
    priceIdr: 12000,
    accentHex: '#f43f5e',
    secondaryHex: '#fb7185',
    swatchGradient: 'linear-gradient(135deg, #fecdd3 0%, #fb7185 52%, #be123c 100%)',
    surfaceClass: 'sf-theme-sakura-silk',
  },
  {
    id: 'midnight-cosmos',
    name: 'Midnight Cosmos',
    tagline: 'Deep indigo-obsidian starlight depth',
    priceIdr: 18000,
    accentHex: '#818cf8',
    secondaryHex: '#c084fc',
    swatchGradient: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 52%, #7c3aed 100%)',
    surfaceClass: 'sf-theme-midnight-cosmos',
    isDarkThemeSurface: true,
  },
] as const;

export const CARD_EFFECTS: readonly CardEffectSpec[] = [
  {
    id: 'glisten',
    name: 'Glistening Sheen',
    description: 'Diagonal liquid-glass light sweep across the card surface',
    priceIdr: 5000,
    category: 'Light',
  },
  {
    id: 'neon-glow',
    name: 'Radiant Aura Glow',
    description: 'Breathing ambient halo & luminous rim synced to theme color',
    priceIdr: 5000,
    category: 'Light',
  },
  {
    id: 'animated-border',
    name: 'Electric Conic Border',
    description: 'Continuous rotating light beam racing around the card edge',
    priceIdr: 7000,
    category: 'Border',
  },
  {
    id: 'shimmer-foil',
    name: 'Holographic Foil',
    description: 'Prismatic rainbow refraction shifting smoothly across the card',
    priceIdr: 7000,
    category: 'Light',
  },
  {
    id: 'floating-sparks',
    name: 'Rising Ember Sparks',
    description: 'Glowing ember particles drifting softly upward in the background',
    priceIdr: 6000,
    category: 'Particles',
  },
  {
    id: 'starfield-twinkle',
    name: 'Twinkling Starlight',
    description: 'Animated 4-point star glints sparkling around card corners',
    priceIdr: 6000,
    category: 'Particles',
  },
  {
    id: 'aurora-wave',
    name: 'Aurora Ribbon Wave',
    description: 'Flowing translucent northern-lights ribbons drifting behind content',
    priceIdr: 7000,
    category: 'Motion',
  },
  {
    id: 'tilt-3d',
    name: '3D Kinetic Tilt',
    description: 'Interactive 3D perspective tilt with cursor-tracking specular glare',
    priceIdr: 5000,
    category: 'Motion',
  },
] as const;

const THEME_MAP = new Map<string, CardThemeSpec>(CARD_THEMES.map((t) => [t.id, t]));
const EFFECT_MAP = new Map<string, CardEffectSpec>(CARD_EFFECTS.map((e) => [e.id, e]));

export function normalizeCardTheme(value: unknown): CardThemeId {
  if (typeof value === 'string' && THEME_MAP.has(value)) {
    return value as CardThemeId;
  }
  return 'default';
}

export function normalizeCardEffects(value: unknown): CardEffectId[] {
  if (!Array.isArray(value)) return [];
  const unique = new Set<CardEffectId>();
  for (const item of value) {
    if (typeof item === 'string' && EFFECT_MAP.has(item)) {
      unique.add(item as CardEffectId);
    }
  }
  return Array.from(unique);
}

export function getCardThemeSpec(themeId?: string | null): CardThemeSpec {
  return THEME_MAP.get(normalizeCardTheme(themeId)) ?? CARD_THEMES[0];
}

export function getCardEffectSpec(effectId: string): CardEffectSpec | undefined {
  return EFFECT_MAP.get(effectId);
}

/**
 * Calculates the one-time IDR price for a theme + stackable FX add-ons.
 * Admins always get Rp 0 (complimentary).
 */
export function calculateCardStylePriceIdr(
  themeId: CardThemeId,
  effects: CardEffectId[],
  options: { isAdmin?: boolean } = {}
): number {
  if (options.isAdmin) return 0;
  const themePrice = getCardThemeSpec(themeId).priceIdr;
  const effectsPrice = normalizeCardEffects(effects).reduce(
    (sum, id) => sum + (EFFECT_MAP.get(id)?.priceIdr ?? 0),
    0
  );
  return themePrice + effectsPrice;
}

export function hasCustomCardStyle(
  themeId?: string | null,
  effects?: string[] | null
): boolean {
  return normalizeCardTheme(themeId) !== 'default' || normalizeCardEffects(effects).length > 0;
}
