'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Heart,
  Lock,
  Rocket,
  ShieldCheck,
  CreditCard,
  Users,
  Zap,
} from 'lucide-react';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { DonateModal } from '@/components/DonateModal';
import { CardStylePicker } from '@/components/CardStylePicker';
import type { CardEffectId, CardThemeId } from '@/lib/cardThemes';
import { ScrollReveal } from '@/components/ScrollReveal';
import { BlurFade } from '@/components/ui/magic-primitives';
import { TierBadge } from '@/components/subscription/TierBadge';
import { useSubscription } from '@/hooks/useSubscription';
import { useLanguage } from '@/context/LanguageContext';
import type { SubscriptionTier } from '@/types/database';
import {
  PLAN_ORDER,
  TIER_LIMITS,
  isTierAtLeast,
} from '@/lib/subscription';
import { PRICING_CATALOG } from '@/lib/pricing';
import {
  getLocalizedPricingItem,
  getLocalizedTierMeta,
  translateTierLabel,
} from '@/lib/i18n';

const PLAN_FEATURES: Record<SubscriptionTier, string[]> = {
  free: [
    'Browse every project, campus, and talent profile',
    'Portfolio, GitHub & CV links on your profile',
    'Basic overall match % on project cards',
    '2 active role applications at a time',
    '1 active project with up to 2 roles',
  ],
  plus: [
    'Unlimited role applications across all campuses',
    'Cross-campus collaboration, always available',
    'Up to 5 active projects with unlimited roles',
    'Full skill-gap & role-fit breakdown drawer',
    'Direct “Invite to Squad” on the talent board',
    'Plus Member badge beside your name',
  ],
  pro: [
    'Everything in Plus, with no project limits',
    'Highlighted Pro project posts',
    'Featured Roles glide + board priority placement',
    'Recommended applications pinned to #1',
    'Pro Builder talent directory boost',
    'Unlimited talent invites',
  ],
};

const PLAN_FEATURES_ID: Record<SubscriptionTier, string[]> = {
  free: [
    'Jelajahi semua proyek, kampus, dan profil talenta',
    'Tautan portofolio, GitHub & CV di profilmu',
    'Persentase kecocokan dasar di kartu proyek',
    'Maksimal 2 lamaran peran aktif bersamaan',
    '1 proyek aktif dengan hingga 2 peran',
  ],
  plus: [
    'Lamaran peran tanpa batas di semua kampus',
    'Kolaborasi lintas kampus, selalu terbuka',
    'Hingga 5 proyek aktif dengan peran tanpa batas',
    'Rincian lengkap celah skill & kecocokan peran',
    'Fitur “Undang ke Tim” langsung di papan talenta',
    'Lencana Anggota Plus di sebelah namamu',
  ],
  pro: [
    'Semua fitur Plus, tanpa batas jumlah proyek',
    'Postingan proyek Pro yang disorot',
    'Tampil di Peran Unggulan + prioritas papan proyek',
    'Lamaran unggulan disematkan di posisi #1',
    'Dorongan visibilitas Pro Builder di direktori talenta',
    'Undangan talenta tanpa batas',
  ],
};

const COMPARISON: Array<{
  feature: string;
  featureId: string;
  free: boolean | string;
  freeId?: boolean | string;
  plus: boolean | string;
  plusId?: boolean | string;
  pro: boolean | string;
  proId?: boolean | string;
}> = [
  { feature: 'Browse all campuses & talent', featureId: 'Jelajahi semua kampus & talenta', free: true, plus: true, pro: true },
  { feature: 'Role applications', featureId: 'Lamaran peran', free: '2 active', freeId: '2 aktif', plus: 'Unlimited', plusId: 'Tanpa batas', pro: 'Unlimited', proId: 'Tanpa batas' },
  { feature: 'Active projects', featureId: 'Proyek aktif', free: '1', plus: '5', pro: 'Unlimited', proId: 'Tanpa batas' },
  { feature: 'Roles per project', featureId: 'Peran per proyek', free: '2', plus: 'Unlimited', plusId: 'Tanpa batas', pro: 'Unlimited', proId: 'Tanpa batas' },
  { feature: 'Basic match %', featureId: 'Persentase cocok dasar', free: true, plus: true, pro: true },
  { feature: 'Skill-gap & fit breakdown', featureId: 'Rincian celah skill & kecocokan', free: false, plus: true, pro: true },
  { feature: 'Invite to Squad (talent)', featureId: 'Undang ke Tim (talenta)', free: false, plus: true, pro: true },
  { feature: 'Portfolio / GitHub / CV links', featureId: 'Tautan Portofolio / GitHub / CV', free: true, plus: true, pro: true },
  { feature: 'Plus Member badge', featureId: 'Lencana Anggota Plus', free: false, plus: true, pro: true },
  { feature: 'Highlighted Pro project posts', featureId: 'Postingan proyek Pro tersorot', free: false, plus: false, pro: true },
  { feature: 'Featured Roles + board priority', featureId: 'Peran Unggulan + prioritas papan', free: false, plus: false, pro: true },
  { feature: 'Recommended application pinning', featureId: 'Sematkan lamaran direkomendasikan', free: false, plus: false, pro: true },
  { feature: 'Pro Builder directory boost', featureId: 'Dorongan direktori Pro Builder', free: false, plus: false, pro: true },
];

const FAQ = [
  {
    q: 'Is the Free plan genuinely free forever?',
    qId: 'Apakah paket Gratis benar-benar gratis selamanya?',
    a: 'Yes. Campus Explorer is Rp 0 forever: browse every project, campus, and student profile, and keep up to 2 active applications at a time. No card required.',
    aId: 'Ya. Penjelajah Kampus gratis Rp 0 selamanya: jelajahi semua proyek, kampus, dan profil mahasiswa, serta simpan hingga 2 lamaran aktif bersamaan. Tanpa perlu kartu.',
  },
  {
    q: `What do I get with Plus (${PRICING_CATALOG.plus.priceLabel}/mo)?`,
    qId: `Apa yang didapat dengan Plus (${PRICING_CATALOG.plus.priceLabel}/bln)?`,
    a: 'A 30-day digital software membership: unlimited applications across campuses, up to 5 active projects, full skill-gap breakdowns, and direct talent invites. No physical shipping, wallet balance, or credit top-ups.',
    aId: 'Keanggotaan perangkat lunak digital 30 hari: lamaran tanpa batas lintas kampus, hingga 5 proyek aktif, rincian lengkap celah skill, dan undangan talenta langsung. Bukan pengiriman fisik, saldo dompet, atau top-up kredit.',
  },
  {
    q: `What makes Pro (${PRICING_CATALOG.pro.priceLabel}/mo) different?`,
    qId: `Apa kelebihan Pro (${PRICING_CATALOG.pro.priceLabel}/bln)?`,
    a: 'Pro is a 30-day digital membership with everything in Plus, unlimited active projects, highlighted Pro project posts, priority application pinning, and Pro Builder directory placement. Activates automatically once payment is verified.',
    aId: 'Pro adalah keanggotaan digital 30 hari dengan seluruh fitur Plus, proyek aktif tanpa batas, postingan proyek Pro tersorot, penyematan lamaran prioritas, dan penempatan unggulan di direktori Pro Builder. Aktif otomatis setelah pembayaran terverifikasi.',
  },
  {
    q: 'Are there any gateway fees or hidden surcharges?',
    qId: 'Apakah ada biaya gateway atau biaya tambahan tersembunyi?',
    a: `No. ${PRICING_CATALOG.plus.priceLabel} and ${PRICING_CATALOG.pro.priceLabel} include VAT (PPN). SkillForge adds zero admin fees or payment surcharges at checkout.`,
    aId: `Tidak ada. ${PRICING_CATALOG.plus.priceLabel} dan ${PRICING_CATALOG.pro.priceLabel} sudah termasuk PPN. SkillForge tidak menambahkan biaya admin atau biaya tambahan pembayaran saat checkout.`,
  },
  {
    q: 'How do payments and receipts work?',
    qId: 'Bagaimana cara pembayaran dan bukti transaksi bekerja?',
    a: 'Accept the Transaction Terms, scan the QRIS code at checkout, and your membership activates automatically once verified. Digital receipts are available in Settings and archived for at least 24 months.',
    aId: 'Setujui Ketentuan Transaksi, pindai kode QRIS saat checkout, dan keanggotaanmu aktif otomatis setelah terverifikasi. Bukti transaksi digital tersedia di Pengaturan dan diarsipkan minimal 24 bulan.',
  },
  {
    q: 'Can I cancel my membership anytime?',
    qId: 'Bisakah saya membatalkan keanggotaan kapan saja?',
    a: 'Yes. Memberships do not auto-renew, and you can cancel anytime from Settings. For duplicate charges or technical activation failures, email na.bonafena@gmail.com within 7 calendar days with your Order ID.',
    aId: 'Ya. Keanggotaan tidak diperpanjang otomatis, dan kamu bisa membatalkannya kapan saja dari Pengaturan. Untuk penagihan ganda atau gagal aktivasi teknis, email ke na.bonafena@gmail.com dalam 7 hari kalender beserta Order ID kamu.',
  },
];

function FeatureValue({ value, isId }: { value: boolean | string; isId: boolean }) {
  if (typeof value === 'string') {
    return <span className="text-xs font-medium tabular-nums text-[var(--text-primary)]">{value}</span>;
  }
  if (value) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--sf-emerald-soft)]">
        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
        {isId ? 'Termasuk' : 'Included'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
      <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {isId ? 'Terkunci' : 'Locked'}
    </span>
  );
}

export default function PricingPage() {
  const { tier, isAdmin, openUpgradeModal } = useSubscription();
  const { language, isId } = useLanguage();
  const [donateOpen, setDonateOpen] = useState(false);
  const [mobilePlanTab, setMobilePlanTab] = useState<'free' | 'plus' | 'pro' | 'boost'>('plus');
  const [previewTheme, setPreviewTheme] = useState<CardThemeId>('gilded-royal');
  const [previewEffects, setPreviewEffects] = useState<CardEffectId[]>([
    'glisten',
    'neon-glow',
    'starfield-twinkle',
  ]);

  const plusCatalog = getLocalizedPricingItem('plus', language);
  const proCatalog = getLocalizedPricingItem('pro', language);
  const plusToProCatalog = getLocalizedPricingItem('plusToProUpgrade', language);
  const boostCatalog = getLocalizedPricingItem('projectBoost', language);

  return (
    <div className="flex-1 bg-sf-canvas pb-16 text-sf-foreground">
      <PageHeroHeader
        badge={
          isAdmin
            ? isId
              ? 'Akun Admin · Semua paket & boost gratis'
              : 'Admin account · All plans & boosts complimentary'
            : isId
              ? `Paket mahasiswa · ${plusCatalog.priceLabel} & ${proCatalog.priceLabel} / bln`
              : `Student plans · ${plusCatalog.priceLabel} & ${proCatalog.priceLabel} / mo`
        }
        badgeIcon={CreditCard}
        title={isId ? 'Harga mahasiswa yang simpel' : 'Simple student pricing'}
        subtitle={
          isAdmin
            ? isId
              ? 'Masuk sebagai admin platform. Fitur Pro, edit tanpa batas, dan Boost Proyek 7 hari terbuka dengan Rp 0.'
              : 'Signed in as platform admin. Pro features, unlimited edits, and 7-day Project Boosts are unlocked at Rp 0.'
            : isId
              ? `Gratis untuk menjelajah. ${plusCatalog.priceLabel} untuk lamaran tanpa batas. ${proCatalog.priceLabel} untuk jangkauan prioritas.`
              : `Free to browse. ${plusCatalog.priceLabel} for unlimited applications. ${proCatalog.priceLabel} for priority reach.`
        }
        accentVariant={0}
        accent={
          <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-6 py-3.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {isId ? 'Kartu keanggotaan aktif' : 'Active membership pass'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--sf-emerald)]/35 bg-[var(--sf-emerald)]/10 px-2 py-0.5 font-mono text-xs text-[var(--sf-emerald-soft)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--sf-emerald-soft)]" aria-hidden="true" />
                {isAdmin ? (isId ? 'Gratis Admin' : 'Admin Free') : isId ? 'Aktif' : 'Active'}
              </span>
            </div>

            <div className="px-6 py-5">
              <p className="text-xs text-[var(--text-muted)]">
                {isId ? 'Paketmu saat ini' : 'Your current plan'}
              </p>
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3">
                <p className="font-[family-name:var(--font-display)] text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)]">
                  {isAdmin ? 'Pro' : translateTierLabel(tier, language)}
                </p>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  {isAdmin
                    ? isId
                      ? 'Akses penuh · Rp 0'
                      : 'Full access · Rp 0'
                    : isId
                      ? 'QRIS · Termasuk PPN'
                      : 'QRIS · VAT included'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 divide-x divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div className="px-6 py-4">
                <p className="text-xs text-[var(--text-muted)]">{plusCatalog.shortLabel}</p>
                <p className="mt-1.5 text-xl font-medium tabular-nums text-[var(--text-primary)]">
                  {isAdmin ? 'Rp 0' : plusCatalog.priceLabel}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {isId ? 'Per 30 hari' : 'Per 30 days'}
                </p>
              </div>
              <div className="px-6 py-4">
                <p className="text-xs text-[var(--sf-gold)]">{proCatalog.shortLabel}</p>
                <p className="mt-1.5 text-xl font-medium tabular-nums text-[var(--text-primary)]">
                  {isAdmin ? 'Rp 0' : proCatalog.priceLabel}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {isId ? 'Per 30 hari' : 'Per 30 days'}
                </p>
              </div>
            </div>
          </div>
        }
        actions={
          <>
            <span className="text-xs font-medium text-[var(--text-muted)]">
              {isId ? 'Mulai tanpa kartu kredit' : 'No card required to start'}
            </span>
            <button
              type="button"
              onClick={() => setDonateOpen(true)}
              className="sf-btn-secondary text-xs"
            >
              <Heart className="h-4 w-4 text-[var(--sf-action)]" aria-hidden="true" />
              {isId ? 'Donasi' : 'Donate'}
            </button>
            <Link href="/settings" className="sf-btn-secondary text-xs">
              {isId ? 'Kelola di Pengaturan' : 'Manage in Settings'}
            </Link>
          </>
        }
      />

      <div className="container mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {/* Plan cards */}
        <div className="mb-8">
          <h2 className="max-w-[22ch] font-[family-name:var(--font-display)] text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
            {isId ? 'Pilih paket' : 'Choose a plan'}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--text-secondary)]">
            {isId
              ? 'Mulai gratis. Upgrade hanya ketika papan peluang memberimu lebih banyak proyek daripada batas paket gratis.'
              : 'Start free. Upgrade only when the board gives you more work than the free plan can hold.'}
          </p>
        </div>

        {/* Mobile segmented plan switcher (< lg) */}
        <div
          role="tablist"
          aria-label={isId ? 'Pilih paket harga' : 'Choose pricing tier'}
          className="mb-6 grid grid-cols-4 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-1 lg:hidden"
        >
          {(
            [
              { id: 'free', label: isId ? 'Gratis' : 'Free' },
              { id: 'plus', label: 'Plus' },
              { id: 'pro', label: 'Pro' },
              { id: 'boost', label: 'Boost' },
            ] as const
          ).map((tab) => {
            const active = mobilePlanTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobilePlanTab(tab.id)}
                className={`min-h-[40px] rounded-lg px-2 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {PLAN_ORDER.map((plan, index) => {
            const meta = getLocalizedTierMeta(plan, language);
            const limits = TIER_LIMITS[plan];
            const isCurrent = tier === plan;
            const isPlus = plan === 'plus';
            const isPro = plan === 'pro';
            const isPlusToProUpgrade = isPro && tier === 'plus';
            const catalogEntry = isPlus
              ? plusCatalog
              : isPro
                ? isPlusToProUpgrade
                  ? plusToProCatalog
                  : proCatalog
                : null;
            const featuresList = isId ? PLAN_FEATURES_ID[plan] : PLAN_FEATURES[plan];

            const card = (
              <div
                className={`relative flex h-full flex-col rounded-2xl border p-6 ${
                  isPro
                    ? 'border-[var(--sf-gold)]/45 bg-[var(--bg-surface)]'
                    : isPlus
                      ? 'border-[var(--sf-action)]/45 bg-[var(--bg-surface)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {plan === 'free'
                        ? isId
                          ? 'Penjelajah Kampus'
                          : 'Campus Explorer'
                        : plan === 'plus'
                          ? isId
                            ? 'Akses Pembangun Penuh'
                            : 'Full Builder Access'
                          : isId
                            ? 'Jangkauan Maksimal'
                            : 'Maximum Reach'}
                    </p>
                    <h3 className="mt-1 font-[family-name:var(--font-display)] text-xl font-medium tracking-[-0.015em] text-[var(--text-primary)]">
                      {plan === 'pro' ? 'Pro' : plan === 'plus' ? 'Plus' : isId ? 'Gratis' : 'Free'}
                    </h3>
                  </div>
                  <TierBadge tier={plan} showFree variant="pill" />
                </div>

                {catalogEntry && (
                  <div className="mt-4">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-medium ${
                        isPro
                          ? 'border-[var(--sf-gold)]/35 bg-[var(--sf-gold)]/10 text-[var(--sf-gold)]'
                          : 'border-[var(--sf-action)]/35 bg-[var(--sf-action)]/10 text-[var(--sf-action)]'
                      }`}
                    >
                      <span>{catalogEntry.discountBadge}</span>
                      <span aria-hidden="true">·</span>
                      <span>{catalogEntry.promoLabel}</span>
                    </span>
                  </div>
                )}

                <div className="mt-4">
                  <p className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
                    <span className="text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl">
                      {catalogEntry ? catalogEntry.priceLabel : meta.priceLabel}
                    </span>
                    {catalogEntry && (
                      <span className="text-sm font-normal text-[var(--text-muted)] line-through tabular-nums">
                        {catalogEntry.originalPriceLabel}
                      </span>
                    )}
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      {catalogEntry ? catalogEntry.periodLabel : isId ? '/ bln' : '/ mo'}
                    </span>
                  </p>
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                    {isPlusToProUpgrade
                      ? isId
                        ? 'Harga upgrade anggota Plus · sudah termasuk semua biaya'
                        : 'Plus member upgrade price · all fees included'
                      : meta.priceUsdLabel}
                  </p>
                </div>

                <p className="mt-3 min-h-[2.75rem] text-sm leading-5 text-[var(--text-secondary)]">
                  {meta.tagline}
                </p>

                <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
                  {isPlus && (
                    <span className="inline-flex text-xs font-medium text-[var(--sf-action)]">
                      {isId ? 'Paling populer' : 'Most popular'}
                    </span>
                  )}
                  {isPro && (
                    <span className="inline-flex text-xs font-medium text-[var(--sf-gold)]">
                      {isId ? 'Visibilitas & prioritas maksimal' : 'Max visibility and priority'}
                    </span>
                  )}
                  {plan === 'free' && (
                    <span className="inline-flex text-xs font-medium text-[var(--text-muted)]">
                      {isId ? 'Gratis selamanya, tanpa kartu kredit' : 'Free forever, no card required'}
                    </span>
                  )}
                </div>

                <ul className="mt-4 flex-1 space-y-2.5">
                  {featuresList.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm leading-5 text-[var(--text-secondary)]">
                      <Check
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          isPro ? 'text-[var(--sf-gold)]' : isPlus ? 'text-[var(--sf-action)]' : 'text-[var(--sf-emerald-soft)]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6">
                  {isCurrent ? (
                    <span className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--sf-emerald)]/35 bg-[var(--sf-emerald)]/10 px-4 py-2.5 text-xs font-medium text-[var(--sf-emerald-soft)]">
                      <Check className="h-4 w-4" aria-hidden="true" />
                      {isId ? 'Paket saat ini' : 'Current plan'}
                    </span>
                  ) : plan === 'free' ? (
                    <Link href="/settings" className="sf-btn-secondary w-full text-xs">
                      {isId ? 'Kelola keanggotaan' : 'Manage membership'}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        openUpgradeModal({
                          feature: isId ? `Paket ${meta.name}` : `${meta.name} plan`,
                          title:
                            plan === 'plus'
                              ? isId
                                ? 'Buka lamaran tanpa batas dengan Plus'
                                : 'Unlock unlimited applications with Plus'
                              : isPlusToProUpgrade
                                ? isId
                                  ? `Upgrade dari Plus ke Pro seharga ${plusToProCatalog.priceLabel}`
                                  : `Upgrade from Plus to Pro for ${plusToProCatalog.priceLabel}`
                                : isId
                                  ? 'Dapatkan jangkauan kampus maksimal dengan Pro'
                                  : 'Get maximum campus reach with Pro',
                          description:
                            plan === 'plus'
                              ? isId
                                ? `Plus ${plusCatalog.priceLabel} per 30 hari: lamaran tanpa batas, lima proyek aktif, rincian skill, dan undangan langsung. Sudah termasuk pajak, tanpa biaya tersembunyi.`
                                : `Plus ${plusCatalog.priceLabel} per 30 days: unlimited applications, five active projects, skill breakdowns, and direct invites. Tax included, zero hidden fees.`
                              : isPlusToProUpgrade
                                ? isId
                                  ? `Upgrade keanggotaan Plus kamu ke Pro seharga ${plusToProCatalog.priceLabel}: postingan tersorot, lamaran prioritas, dan dorongan direktori Pro Builder. Termasuk semua biaya.`
                                  : `Upgrade your Plus membership to Pro for ${plusToProCatalog.priceLabel}: highlighted posts, priority applications, and the Pro Builder directory boost. All fees included.`
                                : isId
                                  ? `Pro ${proCatalog.priceLabel} per 30 hari: postingan tersorot, lamaran prioritas, dan dorongan direktori Pro Builder. Termasuk pajak, tanpa biaya tersembunyi.`
                                  : `Pro ${proCatalog.priceLabel} per 30 days: highlighted posts, priority applications, and the Pro Builder directory boost. Tax included, zero hidden fees.`,
                          recommendedTier: plan,
                        })
                      }
                      className="sf-btn-primary w-full text-xs"
                    >
                      {isPlusToProUpgrade
                        ? isId
                          ? `Upgrade ke Pro · ${plusToProCatalog.priceLabel}`
                          : `Upgrade to Pro · ${plusToProCatalog.priceLabel}`
                        : isId
                          ? `Pilih ${meta.shortLabel} · ${meta.priceLabel}`
                          : `Choose ${meta.shortLabel} · ${meta.priceLabel}`}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <p className="mt-3 text-center text-xs tabular-nums text-[var(--text-muted)]">
                  {limits.activeProjects === Number.POSITIVE_INFINITY
                    ? isId
                      ? 'Proyek aktif tanpa batas'
                      : 'Unlimited active projects'
                    : isId
                      ? `${limits.activeProjects} proyek aktif`
                      : `${limits.activeProjects} active project${limits.activeProjects === 1 ? '' : 's'}`}
                  {' · '}
                  {limits.activeApplications === Number.POSITIVE_INFINITY
                    ? isId
                      ? 'lamaran tanpa batas'
                      : 'unlimited applications'
                    : isId
                      ? `${limits.activeApplications} lamaran aktif`
                      : `${limits.activeApplications} active applications`}
                </p>
              </div>
            );

            return (
              <BlurFade
                key={plan}
                delay={index * 0.05}
                className={`h-full ${mobilePlanTab === plan ? 'block' : 'hidden lg:block'}`}
              >
                {card}
              </BlurFade>
            );
          })}
        </div>

        {/* Project Boost callout */}
        <ScrollReveal
          className={`mt-6 lg:mt-8 ${mobilePlanTab === 'boost' ? 'block' : 'hidden lg:block'}`}
        >
          <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[var(--sf-action)]/35 bg-[var(--bg-surface)] p-6 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--sf-action)]/35 bg-[var(--sf-action)]/10 px-2.5 py-1 font-mono text-xs font-medium text-[var(--sf-action)]">
                {`${boostCatalog.discountBadge} · ${boostCatalog.promoLabel}`}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Rocket className="h-4 w-4 text-[var(--sf-action)]" aria-hidden="true" />
                <h3 className="text-lg font-medium tracking-[-0.015em] text-[var(--text-primary)]">
                  {`${boostCatalog.shortLabel} · ${boostCatalog.priceLabel}`}
                </h3>
              </div>
              <p className="max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
                {isId
                  ? 'Sematkan proyek terbuka mana pun di bagian atas Jelajahi & Peluang selama 7 hari tanpa langganan berulang.'
                  : 'Pin any open project to the top of Explore & Opportunities for 7 days without a recurring subscription.'}
              </p>
            </div>

            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center lg:shrink-0">
              <div className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
                <span className="text-2xl font-medium tracking-[-0.015em] text-[var(--text-primary)]">
                  {boostCatalog.priceLabel}
                </span>
                <span className="text-sm font-normal text-[var(--text-muted)] line-through tabular-nums">
                  {boostCatalog.originalPriceLabel}
                </span>
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  {boostCatalog.periodLabel}
                </span>
              </div>
              <Link href="/dashboard" className="sf-btn-primary text-xs">
                {isId ? 'Boost proyek dari Dasbor' : 'Boost a project from Dashboard'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </ScrollReveal>

        {/* Pro preview */}
        <ScrollReveal className="mt-12">
          <div className="grid gap-6 rounded-2xl border border-[var(--sf-gold)]/35 bg-[var(--bg-surface)] p-6 lg:grid-cols-2 lg:items-center lg:p-8">
            <div>
              <p className="font-mono text-xs font-medium text-[var(--sf-gold)]">
                {isId ? 'Pratinjau langsung · tampilan Pro' : 'Live preview · how Pro looks'}
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-2xl">
                {isId
                  ? 'Proyekmu tampil di posisi teratas papan peluang'
                  : 'Your project sits at the top of the board'}
              </h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-[var(--text-secondary)]">
                {isId
                  ? 'Proyek Pro disematkan di atas proyek standar dengan bingkai emas dan penempatan prioritas.'
                  : 'Pro projects are pinned above standard projects with a gold border and priority placement.'}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--sf-gold)]/40 bg-[var(--bg-inset)] p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-[var(--sf-gold)]/40 bg-[var(--sf-gold)]/10 px-2 py-0.5 text-xs font-medium text-[var(--sf-gold)]">
                  {isId ? 'Proyek Pro Tersorot' : 'Highlighted Pro Project'}
                </span>
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs text-[var(--text-muted)]">
                  {isId ? 'UI · Lomba / Hackathon' : 'UI · Hackathon'}
                </span>
              </div>
              <p className="mt-3 text-base font-medium text-[var(--text-primary)]">Campus AI Study Buddy</p>
              <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
                {isId
                  ? 'Frontend engineer · 3 peran terbuka · tampil pertama'
                  : 'Frontend engineer · 3 roles open · featured first'}
              </p>
              <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--sf-gold)]">
                    {isId ? 'Kandidat Pro Direkomendasikan' : 'Recommended Pro Candidate'}
                  </span>
                  <span className="font-mono text-xs font-medium tabular-nums text-[var(--sf-emerald-soft)]">96%</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  <div className="h-full w-[96%] rounded-full bg-[var(--sf-gold)]" />
                </div>
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  {isId
                    ? 'Disematkan #1 di kotak masuk pembuat proyek · Kecocokan Prioritas Utama'
                    : "Pinned #1 in the creator's review inbox · Top Priority Match"}
                </p>
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* Comparison table */}
        <ScrollReveal className="mt-12">
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="border-b border-[var(--border-subtle)] p-6">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-medium text-[var(--text-primary)]">
                {isId ? 'Bandingkan setiap paket' : 'Compare every tier'}
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {isId
                  ? 'Perbandingan langsung yang jelas. Tanpa syarat tersembunyi.'
                  : 'A plain-English matrix. No asterisks, no hidden caps.'}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] text-xs font-medium text-[var(--text-muted)]">
                    <th scope="col" className="px-6 py-3 font-medium">
                      {isId ? 'Fitur' : 'Feature'}
                    </th>
                    <th scope="col" className="px-6 py-3 font-medium">
                      {isId ? 'Gratis' : 'Free'}
                    </th>
                    <th scope="col" className="px-6 py-3 font-medium text-[var(--sf-action)]">
                      Plus
                    </th>
                    <th scope="col" className="px-6 py-3 font-medium text-[var(--sf-gold)]">
                      Pro
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {COMPARISON.map((row) => (
                    <tr key={row.feature} className="transition-colors hover:bg-[var(--bg-inset)]/60">
                      <th scope="row" className="px-6 py-3 text-sm font-normal text-[var(--text-secondary)]">
                        {isId ? row.featureId : row.feature}
                      </th>
                      <td className="px-6 py-3">
                        <FeatureValue value={isId && row.freeId !== undefined ? row.freeId : row.free} isId={isId} />
                      </td>
                      <td className="px-6 py-3">
                        <FeatureValue value={isId && row.plusId !== undefined ? row.plusId : row.plus} isId={isId} />
                      </td>
                      <td className="px-6 py-3">
                        <FeatureValue value={isId && row.proId !== undefined ? row.proId : row.pro} isId={isId} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </ScrollReveal>

        {/* Transaction & refund policy — collapsible accordions on mobile, open grid on md: */}
        <ScrollReveal className="mt-8 sm:mt-10">
          <div className="space-y-3 md:hidden">
            <details
              id="transaction-terms-mobile"
              className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-1"
            >
              <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[var(--text-primary)]">
                <span>{isId ? 'Ketentuan Transaksi (QRIS & PPN)' : 'Transaction Terms (QRIS & VAT)'}</span>
                <span className="text-lg font-normal text-[var(--text-muted)] transition-transform group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <div className="border-t border-[var(--border-subtle)] pb-4 pt-3">
                <ol className="space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {isId ? (
                    <>
                      <li>
                        1. Pilih Plus <strong className="tabular-nums text-[var(--text-primary)]">{plusCatalog.priceLabel}/bln</strong> atau Pro{' '}
                        <strong className="tabular-nums text-[var(--text-primary)]">{proCatalog.priceLabel}/bln</strong>.
                      </li>
                      <li>2. Tinjau ringkasan pesanan dan setujui ketentuan transaksi.</li>
                      <li>3. Selesaikan pembayaran QRIS menggunakan aplikasi m-banking atau e-wallet yang mendukung QRIS.</li>
                      <li>4. Keanggotaan perangkat lunak digital 30 harimu aktif otomatis setelah terverifikasi. Tanpa pengiriman fisik, saldo dompet, atau top-up kredit.</li>
                      <li>5. Bukti transaksi digital tetap tersedia di Pengaturan dan email, diarsipkan minimal 24 bulan.</li>
                    </>
                  ) : (
                    <>
                      <li>
                        1. Choose Plus <strong className="tabular-nums text-[var(--text-primary)]">{plusCatalog.priceLabel}/mo</strong> or Pro{' '}
                        <strong className="tabular-nums text-[var(--text-primary)]">{proCatalog.priceLabel}/mo</strong>.
                      </li>
                      <li>2. Review the order summary and accept the transaction terms.</li>
                      <li>3. Complete QRIS payment using any QRIS-compatible banking app or e-wallet.</li>
                      <li>4. Your 30-day digital software membership activates automatically once verified. No physical shipping, wallet balance, or credit top-ups.</li>
                      <li>5. Digital receipts remain available in Settings and email, archived for at least 24 months.</li>
                    </>
                  )}
                </ol>
                <p className="mt-3 rounded-xl border border-[var(--sf-emerald)]/25 bg-[var(--sf-emerald)]/[0.06] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {isId
                    ? `Harga sudah termasuk PPN. SkillForge tidak menambahkan biaya gateway, biaya admin, atau biaya tambahan checkout di atas ${plusCatalog.priceLabel} dan ${proCatalog.priceLabel}.`
                    : `Prices include VAT (PPN). SkillForge adds zero gateway fees, admin charges, or checkout surcharges above ${plusCatalog.priceLabel} and ${proCatalog.priceLabel}.`}
                </p>
              </div>
            </details>

            <details
              id="refund-mobile"
              className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-1"
            >
              <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[var(--text-primary)]">
                <span>
                  {isId ? 'Kebijakan Pembatalan, Refund & Sengketa' : 'Cancellation, Refund & Dispute Policy'}
                </span>
                <span className="text-lg font-normal text-[var(--text-muted)] transition-transform group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <div className="space-y-2 border-t border-[var(--border-subtle)] pb-4 pt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                {isId ? (
                  <>
                    <p>
                      Jika terjadi penagihan ganda atau kendala teknis membuat keanggotaan berbayar gagal aktif dalam 24 jam, ajukan pengembalian dana penuh manual dalam 7 hari kalender.
                    </p>
                    <p>
                      Email ke{' '}
                      <a href="mailto:na.bonafena@gmail.com" className="font-semibold text-[var(--sf-action)] hover:underline">
                        na.bonafena@gmail.com
                      </a>{' '}
                      dengan <strong className="text-[var(--text-primary)]">Order ID</strong> dan bukti pembayaranmu.
                    </p>
                    <p>
                      Refund yang disetujui diproses dalam 5–14 hari kerja tergantung bank penerbit atau penyedia e-wallet. Kamu juga bisa membatalkan keanggotaan kapan saja dari{' '}
                      <Link href="/settings" className="font-semibold text-[var(--sf-action)] hover:underline">
                        /settings
                      </Link>
                      .
                    </p>
                    <p className="rounded-xl border border-[var(--sf-gold)]/25 bg-[var(--sf-gold)]/[0.06] p-3 text-xs text-[var(--text-secondary)]">
                      Sengketa dan chargeback ditinjau menggunakan bukti transaksi tersimpan. Keanggotaan tidak diperpanjang otomatis.
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      If a duplicate charge occurs or a technical failure prevents your paid membership from activating within 24 hours, request a full manual refund within 7 calendar days.
                    </p>
                    <p>
                      Email{' '}
                      <a href="mailto:na.bonafena@gmail.com" className="font-semibold text-[var(--sf-action)] hover:underline">
                        na.bonafena@gmail.com
                      </a>{' '}
                      with your <strong className="text-[var(--text-primary)]">Order ID</strong> and payment proof.
                    </p>
                    <p>
                      Approved refunds are processed within 5–14 business days depending on your issuing bank or e-wallet provider. You can also cancel your membership anytime from{' '}
                      <Link href="/settings" className="font-semibold text-[var(--sf-action)] hover:underline">
                        /settings
                      </Link>
                      .
                    </p>
                    <p className="rounded-xl border border-[var(--sf-gold)]/25 bg-[var(--sf-gold)]/[0.06] p-3 text-xs text-[var(--text-secondary)]">
                      Disputes and chargebacks are reviewed using stored transaction receipts. Memberships do not auto-renew.
                    </p>
                  </>
                )}
              </div>
            </details>
          </div>

          <div className="hidden gap-4 md:grid lg:grid-cols-2">
            <section
              id="transaction-terms"
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6"
            >
              <h2 className="text-lg font-medium text-[var(--text-primary)]">
                {isId ? 'Ketentuan Transaksi' : 'Transaction Terms'}
              </h2>
              <ol className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {isId ? (
                  <>
                    <li>
                      1. Pilih Plus <strong className="tabular-nums text-[var(--text-primary)]">{plusCatalog.priceLabel}/bln</strong> atau Pro{' '}
                      <strong className="tabular-nums text-[var(--text-primary)]">{proCatalog.priceLabel}/bln</strong>.
                    </li>
                    <li>2. Tinjau ringkasan pesanan dan setujui ketentuan transaksi.</li>
                    <li>3. Selesaikan pembayaran QRIS menggunakan aplikasi m-banking atau e-wallet yang mendukung QRIS.</li>
                    <li>4. Keanggotaan perangkat lunak digital 30 harimu aktif otomatis setelah terverifikasi. Tanpa pengiriman fisik, saldo dompet, atau top-up kredit.</li>
                    <li>5. Bukti transaksi digital tetap tersedia di Pengaturan dan email, diarsipkan minimal 24 bulan.</li>
                  </>
                ) : (
                  <>
                    <li>
                      1. Choose Plus <strong className="tabular-nums text-[var(--text-primary)]">{plusCatalog.priceLabel}/mo</strong> or Pro{' '}
                      <strong className="tabular-nums text-[var(--text-primary)]">{proCatalog.priceLabel}/mo</strong>.
                    </li>
                    <li>2. Review the order summary and accept the transaction terms.</li>
                    <li>3. Complete QRIS payment using any QRIS-compatible banking app or e-wallet.</li>
                    <li>4. Your 30-day digital software membership activates automatically once verified. No physical shipping, wallet balance, or credit top-ups.</li>
                    <li>5. Digital receipts remain available in Settings and email, archived for at least 24 months.</li>
                  </>
                )}
              </ol>
              <p className="mt-3 rounded-xl border border-[var(--sf-emerald)]/25 bg-[var(--sf-emerald)]/[0.06] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                {isId
                  ? `Harga sudah termasuk PPN. SkillForge tidak menambahkan biaya gateway, biaya admin, atau biaya tambahan checkout di atas ${plusCatalog.priceLabel} dan ${proCatalog.priceLabel}.`
                  : `Prices include VAT (PPN). SkillForge adds zero gateway fees, admin charges, or checkout surcharges above ${plusCatalog.priceLabel} and ${proCatalog.priceLabel}.`}
              </p>
            </section>

            <section
              id="refund"
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6"
            >
              <h2 className="text-lg font-medium text-[var(--text-primary)]">
                {isId ? 'Kebijakan Pembatalan, Refund & Sengketa' : 'Cancellation, Refund & Dispute Policy'}
              </h2>
              <div className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {isId ? (
                  <>
                    <p>
                      Jika terjadi penagihan ganda atau kendala teknis membuat keanggotaan berbayar gagal aktif dalam 24 jam, ajukan pengembalian dana penuh manual dalam 7 hari kalender.
                    </p>
                    <p>
                      Email ke{' '}
                      <a href="mailto:na.bonafena@gmail.com" className="font-semibold text-[var(--sf-action)] hover:underline">
                        na.bonafena@gmail.com
                      </a>{' '}
                      dengan <strong className="text-[var(--text-primary)]">Order ID</strong> dan bukti pembayaranmu.
                    </p>
                    <p>
                      Refund yang disetujui diproses dalam 5–14 hari kerja tergantung bank penerbit atau penyedia e-wallet. Kamu juga bisa membatalkan keanggotaan kapan saja dari{' '}
                      <Link href="/settings" className="font-semibold text-[var(--sf-action)] hover:underline">
                        /settings
                      </Link>
                      .
                    </p>
                    <p className="rounded-xl border border-[var(--sf-gold)]/25 bg-[var(--sf-gold)]/[0.06] p-3 text-xs text-[var(--text-secondary)]">
                      Sengketa dan chargeback ditinjau menggunakan bukti transaksi tersimpan. Keanggotaan tidak diperpanjang otomatis.
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      If a duplicate charge occurs or a technical failure prevents your paid membership from activating within 24 hours, request a full manual refund within 7 calendar days.
                    </p>
                    <p>
                      Email{' '}
                      <a href="mailto:na.bonafena@gmail.com" className="font-semibold text-[var(--sf-action)] hover:underline">
                        na.bonafena@gmail.com
                      </a>{' '}
                      with your <strong className="text-[var(--text-primary)]">Order ID</strong> and payment proof.
                    </p>
                    <p>
                      Approved refunds are processed within 5–14 business days depending on your issuing bank or e-wallet provider. You can also cancel your membership anytime from{' '}
                      <Link href="/settings" className="font-semibold text-[var(--sf-action)] hover:underline">
                        /settings
                      </Link>
                      .
                    </p>
                    <p className="rounded-xl border border-[var(--sf-gold)]/25 bg-[var(--sf-gold)]/[0.06] p-3 text-xs text-[var(--text-secondary)]">
                      Disputes and chargebacks are reviewed using stored transaction receipts. Memberships do not auto-renew.
                    </p>
                  </>
                )}
              </div>
            </section>
          </div>
        </ScrollReveal>

        {/* FAQ */}
        <ScrollReveal className="mt-10">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
              <h2 className="font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                {isId ? 'FAQ Mahasiswa' : 'Student FAQ'}
              </h2>
            </div>
            <div className="mt-4 divide-y divide-[var(--border-subtle)]">
              {FAQ.map((item) => (
                <details key={item.q} className="group py-2">
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 py-2 text-sm font-medium text-[var(--text-primary)]">
                    <span>{isId ? item.qId : item.q}</span>
                    <span className="shrink-0 font-mono text-[var(--text-muted)] transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                  </summary>
                  <p className="max-w-3xl pb-3 text-sm leading-6 text-[var(--text-secondary)]">
                    {isId ? item.aId : item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </ScrollReveal>

        {/* Interactive Card Themes & Animation Add-Ons Studio */}
        <ScrollReveal className="mt-10">
          <section
            id="card-themes"
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
          >
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-medium text-[var(--text-primary)]">
                  {isId ? 'Tema Kartu & Add-On Animasi' : 'Card Themes & Animation Add-Ons'}
                </h2>
                <p className="mt-1.5 text-sm leading-6 text-[var(--text-secondary)]">
                  {isId
                    ? 'Sesuaikan kartu proyek apa saja dengan tema unik serta add-on kilau, tepian animasi, percikan, bintang, aurora, dan kemiringan 3D.'
                    : 'Customize any project card with unique themes and stackable glowing, glistening, conic-border, spark, starlight, aurora, and 3D tilt add-ons.'}
                </p>
              </div>
              <Link href="/projects/create" className="sf-btn-secondary h-9 text-xs">
                {isId ? 'Coba di proyek baru' : 'Try on a new project'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <CardStylePicker
              theme={previewTheme}
              effects={previewEffects}
              onChangeTheme={setPreviewTheme}
              onChangeEffects={setPreviewEffects}
              isAdmin={isAdmin}
              previewTitle="SkillForge Campus Hackathon 2026"
              previewCategory="Hackathon"
              previewOfficial={isAdmin}
              previewOfficialLabel={isId ? 'Resmi' : 'Official'}
            />
          </section>
        </ScrollReveal>

        {/* Closing */}
        <ScrollReveal className="mt-10">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-start gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-action)]">
                {tier === 'pro' ? <Zap className="h-4 w-4" /> : tier === 'plus' ? <Rocket className="h-4 w-4" /> : <Users className="h-4 w-4" />}
              </span>
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                  {isId ? 'Siap membangun bersama kampusmu?' : 'Ready to build with your campus?'}
                </h2>
                <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
                  {isId
                    ? `Gratis untuk menjelajah. ${plusCatalog.priceLabel} untuk membuka semuanya. ${proCatalog.priceLabel} untuk tampil paling depan.`
                    : `Free to browse. ${plusCatalog.priceLabel} to unlock everything. ${proCatalog.priceLabel} to be seen first.`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setDonateOpen(true)}
                className="sf-btn-secondary text-xs"
              >
                <Heart className="h-4 w-4 text-[var(--sf-action)]" aria-hidden="true" />
                {isId ? 'Donasi nominal bebas' : 'Donate custom amount'}
              </button>
              <Link href="/" className="sf-btn-secondary text-xs">
                {isId ? 'Jelajahi peluang' : 'Browse opportunities'}
              </Link>
              <button
                type="button"
                onClick={() =>
                  openUpgradeModal({
                    feature: isId ? 'Paket pembangun kampus' : 'Campus builder plans',
                    title: isId ? 'Pilih paket yang cocok untuk semester ini' : 'Pick the plan that fits this semester',
                    description: isId
                      ? 'Plus membuka semua aksi. Pro membuka jangkauan prioritas. Beralih instan, batalkan kapan saja.'
                      : 'Plus unlocks the work. Pro unlocks the reach. Switch instantly, cancel any time.',
                    recommendedTier: isTierAtLeast(tier, 'plus') ? 'pro' : 'plus',
                  })
                }
                className="sf-btn-primary text-xs"
              >
                {isId ? 'Upgrade sekarang' : 'Upgrade now'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </ScrollReveal>
      </div>
      <DonateModal open={donateOpen} onClose={() => setDonateOpen(false)} />
    </div>
  );
}
