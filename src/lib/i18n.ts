import type { AppLanguage } from '@/context/LanguageContext';
import type { SubscriptionTier } from '@/types/database';
import type { HeroOpportunityTrack } from '@/lib/taxonomy';
import { PRICING_CATALOG, type PricingCatalogKey } from '@/lib/pricing';
import { TIER_META } from '@/lib/subscription';
import type { CardEffectSpec, CardThemeId } from '@/lib/cardThemes';

const CATEGORY_LABELS_ID: Record<string, string> = {
  // Canonical taxonomy (19 categories)
  Hackathon: 'Hackathon',
  'Startup / MVP': 'Startup / MVP',
  'Web App': 'Aplikasi Web',
  'Mobile App': 'Aplikasi Mobile',
  'AI & Data Science': 'AI & Sains Data',
  'UI/UX & Product Design': 'UI/UX & Desain Produk',
  'Game Development': 'Pengembangan Game',
  'IoT & Hardware': 'IoT & Perangkat Keras',
  'Capstone / Skripsi': 'Tugas Akhir / Skripsi',
  'PKM / Research Paper': 'PKM / Riset',
  'Business Case / Plan': 'Studi & Rencana Bisnis',
  'Competition / Lomba': 'Kompetisi / Lomba',
  'Cybersecurity / CTF': 'Keamanan Siber / CTF',
  'Blockchain / Web3': 'Blockchain / Web3',
  'Content & Media Production': 'Produksi Konten & Media',
  'Social Impact / NGO': 'Dampak Sosial / NGO',
  'Campus Event / UKM Tech': 'Acara Kampus / UKM',
  'Open Source': 'Open Source',
  Other: 'Lainnya',

  // Legacy category aliases
  'Hackathon Team': 'Tim Hackathon',
  'Campus Event': 'Acara Kampus',
  'Campus Startup': 'Startup Kampus',
  'Club/UKM': 'Klub / UKM',
  'Student Project': 'Proyek Mahasiswa',
};

const LOWERCASE_CATEGORY_LABELS_ID: Record<string, string> = Object.fromEntries(
  Object.entries(CATEGORY_LABELS_ID).map(([k, v]) => [k.toLowerCase(), v])
);

export function translateCategory(category: string, language: AppLanguage): string {
  if (language !== 'id' || !category) return category;
  return (
    CATEGORY_LABELS_ID[category] ??
    LOWERCASE_CATEGORY_LABELS_ID[category.trim().toLowerCase()] ??
    category
  );
}

const HERO_TRACK_LABELS_ID: Record<HeroOpportunityTrack, string> = {
  all: 'Semua peluang',
  committees: 'Kepanitiaan & Acara',
  organizations: 'Organisasi & UKM',
  competitions: 'Kompetisi & Hackathon',
  startups: 'Startup & Proyek',
};

export function translateHeroTrack(track: HeroOpportunityTrack, language: AppLanguage): string {
  if (language !== 'id') {
    switch (track) {
      case 'all':
        return 'All opportunities';
      case 'committees':
        return 'Committees & Events';
      case 'organizations':
        return 'Organizations & UKM';
      case 'competitions':
        return 'Competitions & Hackathons';
      case 'startups':
        return 'Startups & Projects';
    }
  }
  return HERO_TRACK_LABELS_ID[track];
}

const SKILL_TRACK_LABELS_ID: Record<string, string> = {
  'Business & Strategy': 'Bisnis & Strategi',
  'Design & Creative': 'Desain & Kreatif',
  'Marketing & Media': 'Pemasaran & Media',
  'Research & Writing': 'Riset & Penulisan',
  'Events & Operations': 'Acara & Operasional',
  'Tech & Software': 'Teknologi & Software',
  'AI & Data': 'AI & Data',
  'Game Dev & Hardware': 'Game & Hardware',
  'Frontend & Web': 'Frontend & Web',
  'Backend & Infra': 'Backend & Infrastruktur',
  Mobile: 'Mobile',
  'Design & Media': 'Desain & Media',
  'Game Dev': 'Pengembangan Game',
  'Hardware & IoT': 'Perangkat Keras & IoT',
  'Business & Product': 'Bisnis & Produk',
};

export function translateSkillTrack(trackName: string, language: AppLanguage): string {
  if (language !== 'id') return trackName;
  return SKILL_TRACK_LABELS_ID[trackName] ?? trackName;
}

const ROLE_FILTER_LABELS_ID: Record<string, string> = {
  All: 'Semua',
  'Business & Strategy': 'Bisnis & Strategi',
  'Design & Creative': 'Desain & Kreatif',
  'Marketing & Media': 'Pemasaran & Media',
  'Research & Data': 'Riset & Data',
  'Events & Ops': 'Acara & Ops',
  'Tech & Dev': 'Teknologi',
  Frontend: 'Frontend',
  Backend: 'Backend',
  'UI/UX': 'UI/UX',
  'AI/Data': 'AI/Data',
  'Product/Biz': 'Produk/Bisnis',
  Mobile: 'Mobile',
};

export function translateRoleFilter(label: string, language: AppLanguage): string {
  if (language !== 'id') return label;
  return ROLE_FILTER_LABELS_ID[label] ?? label;
}

const STATUS_LABELS_ID: Record<string, string> = {
  open: 'Terbuka',
  closed: 'Ditutup',
  filled: 'Terisi',
  'in progress': 'Berjalan',
  completed: 'Selesai',
  pending: 'Menunggu',
  shortlisted: 'Terpilih',
  interviewing: 'Wawancara',
  accepted: 'Diterima',
  declined: 'Ditolak',
  rejected: 'Ditolak',
  withdrawn: 'Dibatalkan',
  unknown: 'Tidak diketahui',
};

export function translateStatus(status: string, language: AppLanguage): string {
  if (language !== 'id' || !status) return status;
  return STATUS_LABELS_ID[status.trim().toLowerCase()] ?? status;
}

export function translateTierLabel(tier: SubscriptionTier, language: AppLanguage): string {
  if (tier === 'pro') return 'Pro';
  if (tier === 'plus') return 'Plus';
  return language === 'id' ? 'Gratis' : 'Free';
}

export function translateTierBadgeLabel(
  tier: SubscriptionTier,
  language: AppLanguage,
  proAsBuilder = false
): string {
  if (tier === 'pro') {
    if (proAsBuilder) return language === 'id' ? 'Builder Pro' : 'Pro builder';
    return 'Pro';
  }
  if (tier === 'plus') return 'Plus';
  return language === 'id' ? 'Gratis' : 'Free';
}

export function getLocalizedTierMeta(tier: SubscriptionTier, language: AppLanguage) {
  const base = TIER_META[tier];
  if (language !== 'id') return base;

  if (tier === 'free') {
    return {
      ...base,
      name: 'Penjelajah Kampus',
      priceUsdLabel: 'Gratis selamanya',
      tagline: 'Jelajahi setiap kampus, proyek, dan profil mahasiswa tanpa biaya.',
      shortLabel: 'Gratis',
      badge: 'Gratis',
    };
  }

  if (tier === 'plus') {
    return {
      ...base,
      name: 'Akses Builder Penuh',
      priceUsdLabel: 'Sudah termasuk PPN',
      tagline: 'Keanggotaan 30 hari dengan lamaran tak terbatas dan rincian celah skill.',
      shortLabel: 'Plus',
      badge: 'Anggota Plus',
    };
  }

  return {
    ...base,
    name: 'Jangkauan Maksimal & Prioritas',
    priceUsdLabel: 'Sudah termasuk PPN',
    tagline: 'Keanggotaan 30 hari dengan penempatan prioritas dan sorotan Builder Pro.',
    shortLabel: 'Pro',
    badge: 'Pro',
  };
}

export function getLocalizedPricingItem(key: PricingCatalogKey, language: AppLanguage) {
  const item = PRICING_CATALOG[key];
  if (language !== 'id') return item;

  switch (key) {
    case 'plus':
      return {
        ...item,
        name: 'Keanggotaan SkillForge Plus',
        shortLabel: 'Plus',
        periodLabel: '/ bln',
        discountBadge: 'Hemat 62%',
        promoLabel: 'Promo Peluncuran',
      };
    case 'pro':
      return {
        ...item,
        name: 'Keanggotaan SkillForge Pro',
        shortLabel: 'Pro',
        periodLabel: '/ bln',
        discountBadge: 'Hemat 68%',
        promoLabel: 'Paling Hemat',
      };
    case 'plusToProUpgrade':
      return {
        ...item,
        name: 'Upgrade ke SkillForge Pro (dari Plus)',
        shortLabel: 'Upgrade ke Pro',
        periodLabel: '/ bln',
        discountBadge: 'Promo Upgrade',
        promoLabel: 'Tarif Anggota Plus',
      };
    case 'projectBoost':
      return {
        ...item,
        name: 'SkillForge Boost Proyek',
        shortLabel: 'Boost Proyek',
        periodLabel: 'sekali bayar · 7 hari',
        discountBadge: 'Hemat 49%',
        promoLabel: 'Harga Peluncuran',
      };
  }
}

const CARD_THEME_TAGLINES_ID: Record<CardThemeId, string> = {
  default: 'Kartu hangat standar SkillForge',
  'ember-forge': 'Terakota bakar & tepian pijar',
  'aurora-veil': 'Cahaya utara zamrud, cyan & nila',
  'gilded-royal': 'Emas juara & kilau sampanye',
  'cyber-neon': 'Tepian sirkuit cyan & ungu elektrik',
  'hologram-prism': 'Lapisan koleksi holografik warna-warni',
  'sakura-silk': 'Satin kuarsa mawar lembut & rona kelopak',
  'midnight-cosmos': 'Kedalaman cahaya bintang indigo obsidian',
};

const CARD_THEME_NAMES_ID: Record<CardThemeId, string> = {
  default: 'Kertas Klasik',
  'ember-forge': 'Ember Forge',
  'aurora-veil': 'Aurora Veil',
  'gilded-royal': 'Gilded Royal',
  'cyber-neon': 'Cyber Pulse',
  'hologram-prism': 'Prism Foil',
  'sakura-silk': 'Sakura Silk',
  'midnight-cosmos': 'Midnight Cosmos',
};

export function translateCardThemeName(themeId: CardThemeId, fallback: string, language: AppLanguage): string {
  if (language !== 'id') return fallback;
  return CARD_THEME_NAMES_ID[themeId] ?? fallback;
}

export function translateCardThemeTagline(themeId: CardThemeId, fallback: string, language: AppLanguage): string {
  if (language !== 'id') return fallback;
  return CARD_THEME_TAGLINES_ID[themeId] ?? fallback;
}

const CARD_EFFECT_CATEGORY_ID: Record<CardEffectSpec['category'], string> = {
  Light: 'Cahaya',
  Border: 'Bingkai',
  Particles: 'Partikel',
  Motion: 'Gerakan',
};

const CARD_EFFECT_ID_MAP: Record<
  CardEffectSpec['id'],
  { name: string; description: string }
> = {
  glisten: {
    name: 'Kilau Berkelip',
    description: 'Sapuan cahaya kaca cair diagonal melintasi permukaan kartu',
  },
  'neon-glow': {
    name: 'Pendar Aura Bercahaya',
    description: 'Halo ambien berdenyut & tepian bercahaya selaras warna tema',
  },
  'animated-border': {
    name: 'Bingkai Konik Elektrik',
    description: 'Berkas cahaya berputar terus-menerus mengelilingi tepi kartu',
  },
  'shimmer-foil': {
    name: 'Foil Holografik',
    description: 'Refraksi pelangi prismatik yang bergeser halus di kartu',
  },
  'floating-sparks': {
    name: 'Percikan Bara Naik',
    description: 'Partikel bara bercahaya melayang lembut ke atas di latar',
  },
  'starfield-twinkle': {
    name: 'Kilau Bintang Berkedip',
    description: 'Kilatan bintang 4 titik animasi berkedip di sudut kartu',
  },
  'aurora-wave': {
    name: 'Gelombang Pita Aurora',
    description: 'Pita cahaya utara transparan mengalir lembut di balik konten',
  },
  'tilt-3d': {
    name: 'Kemiringan Kinetik 3D',
    description: 'Kemiringan perspektif 3D interaktif dengan kilau mengikuti kursor',
  },
};

export function translateCardEffect(
  effect: CardEffectSpec,
  language: AppLanguage
): { name: string; description: string; category: string } {
  if (language !== 'id') {
    return {
      name: effect.name,
      description: effect.description,
      category: effect.category,
    };
  }
  const translated = CARD_EFFECT_ID_MAP[effect.id];
  return {
    name: translated?.name ?? effect.name,
    description: translated?.description ?? effect.description,
    category: CARD_EFFECT_CATEGORY_ID[effect.category] ?? effect.category,
  };
}

export function getLocaleTag(language: AppLanguage): 'id-ID' | 'en-US' {
  return language === 'id' ? 'id-ID' : 'en-US';
}
