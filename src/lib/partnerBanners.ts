export type PartnerBannerPlacement =
  | 'home-break'
  | 'opportunities-feed'
  | 'talent-break';

export interface PartnerBannerItem {
  id: string;
  placement: PartnerBannerPlacement;
  monogram: string;
  sponsorEn: string;
  sponsorId: string;
  headlineEn: string;
  headlineId: string;
  bodyEn: string;
  bodyId: string;
  ctaLabelEn: string;
  ctaLabelId: string;
  href: string;
  external?: boolean;
  metaEn?: string;
  metaId?: string;
}

/**
 * Subtle editorial partner & house sponsor slots.
 * Swap copy, href, and sponsor names here to rotate paid campus partners
 * without touching page layouts.
 */
export const PARTNER_BANNERS: PartnerBannerItem[] = [
  {
    id: 'campus-partner-home-1',
    placement: 'home-break',
    monogram: 'CP',
    sponsorEn: 'Campus Partner',
    sponsorId: 'Mitra Kampus',
    headlineEn: 'Host your hackathon, UKM oprec, or student perk on SkillForge',
    headlineId: 'Tampilkan hackathon, oprec UKM, atau promo mahasiswa di SkillForge',
    bodyEn:
      'Reach verified .ac.id and .edu builders with quiet editorial placement across the board.',
    bodyId:
      'Jangkau mahasiswa terverifikasi .ac.id dan .edu lewat penempatan editorial yang rapi di seluruh papan.',
    ctaLabelEn: 'Partner with us',
    ctaLabelId: 'Jadi mitra',
    href: '/contact',
    metaEn: 'UI · ITB · UGM · BINUS+',
    metaId: 'UI · ITB · UGM · BINUS+',
  },
  {
    id: 'campus-partner-opps-1',
    placement: 'opportunities-feed',
    monogram: 'PR',
    sponsorEn: 'Featured Partner',
    sponsorId: 'Mitra Pilihan',
    headlineEn: 'Recruiting for a national competition or campus committee?',
    headlineId: 'Sedang membuka rekrutmen lomba nasional atau kepanitiaan?',
    bodyEn:
      'Pin your event poster or project roles at the top of Explore & Opportunities for 7 days via QRIS.',
    bodyId:
      'Sematkan poster acara atau peran proyekmu di urutan teratas Jelajahi & Peluang selama 7 hari via QRIS.',
    ctaLabelEn: 'See boost options',
    ctaLabelId: 'Lihat opsi boost',
    href: '/pricing',
    metaEn: 'Starts at Rp 20.000 · 7 days',
    metaId: 'Mulai Rp 20.000 · 7 hari',
  },
  {
    id: 'campus-partner-talent-1',
    placement: 'talent-break',
    monogram: 'SF',
    sponsorEn: 'Student Perk',
    sponsorId: 'Keuntungan Mahasiswa',
    headlineEn: 'Stand out to campus project leads with verified Pro matching',
    headlineId: 'Lebih mudah ditemukan ketua proyek kampus dengan paket Pro',
    bodyEn:
      'Unlock unlimited applications, full skill-gap breakdowns, and priority placement in team reviews.',
    bodyId:
      'Buka lamaran tanpa batas, rincian celah skill lengkap, dan prioritas di tinjauan tim.',
    ctaLabelEn: 'Explore plans',
    ctaLabelId: 'Lihat paket',
    href: '/pricing',
    metaEn: 'Student pricing · Cancel anytime',
    metaId: 'Harga mahasiswa · Batal kapan saja',
  },
];

export function getPartnerBannerForPlacement(
  placement: PartnerBannerPlacement
): PartnerBannerItem | null {
  return PARTNER_BANNERS.find((item) => item.placement === placement) ?? null;
}
