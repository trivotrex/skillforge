export interface PricingCatalogItem {
  readonly key: string;
  readonly name: string;
  readonly shortLabel: string;
  readonly durationDays: number;
  readonly periodLabel: string;
  readonly originalPriceIdr: number;
  readonly originalPriceLabel: string;
  readonly priceIdr: number;
  readonly priceLabel: string;
  readonly gatewayAmountIdr: number;
  readonly discountBadge: string;
  readonly promoLabel: string;
  readonly itemName: string;
}

/** Formats an IDR integer amount using Indonesian locale currency rules. */
export function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Centralized read-only catalog for SkillForge memberships and Project Boost pricing. */
export const PRICING_CATALOG = {
  plus: {
    key: 'plus',
    name: 'SkillForge Plus Membership',
    shortLabel: 'Plus',
    durationDays: 30,
    periodLabel: '/ mo',
    originalPriceIdr: 39000,
    originalPriceLabel: 'Rp 39.000',
    priceIdr: 15000,
    priceLabel: 'Rp 15.000',
    gatewayAmountIdr: 14563,
    discountBadge: 'Save 62%',
    promoLabel: 'Launch Offer',
    itemName: 'SkillForge Plus Membership - 30 Hari',
  },
  pro: {
    key: 'pro',
    name: 'SkillForge Pro Membership',
    shortLabel: 'Pro',
    durationDays: 30,
    periodLabel: '/ mo',
    originalPriceIdr: 79000,
    originalPriceLabel: 'Rp 79.000',
    priceIdr: 25000,
    priceLabel: 'Rp 25.000',
    gatewayAmountIdr: 24272,
    discountBadge: 'Save 68%',
    promoLabel: 'Best Value',
    itemName: 'SkillForge Pro Membership - 30 Hari',
  },
  plusToProUpgrade: {
    key: 'plus_to_pro_upgrade',
    name: 'SkillForge Pro Upgrade (from Plus)',
    shortLabel: 'Upgrade to Pro',
    durationDays: 30,
    periodLabel: '/ mo',
    originalPriceIdr: 25000,
    originalPriceLabel: 'Rp 25.000',
    priceIdr: 10000,
    priceLabel: 'Rp 10.000',
    gatewayAmountIdr: 9709,
    discountBadge: 'Upgrade Offer',
    promoLabel: 'Plus Member Rate',
    itemName: 'SkillForge Upgrade Plus to Pro - 30 Hari',
  },
  projectBoost: {
    key: 'project_boost',
    name: 'SkillForge Project Boost',
    shortLabel: 'Project Boost',
    durationDays: 7,
    periodLabel: 'one-time · 7 days',
    originalPriceIdr: 39000,
    originalPriceLabel: 'Rp 39.000',
    priceIdr: 20000,
    priceLabel: 'Rp 20.000',
    gatewayAmountIdr: 19417,
    discountBadge: 'Save 49%',
    promoLabel: 'Launch Price',
    itemName: 'SkillForge Project Boost - 7 Hari',
  },
} as const satisfies Record<string, PricingCatalogItem>;

export type PricingCatalogKey = keyof typeof PRICING_CATALOG;
