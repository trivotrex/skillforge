'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  GraduationCap,
  Lock,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { ScrollReveal } from '@/components/ScrollReveal';
import { BlurFade, BorderBeam } from '@/components/ui/magic-primitives';
import { LivePulseDot } from '@/components/ui/uiverse-micro';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { StarBorder } from '@/components/react-bits/StarBorder';
import { Magnet } from '@/components/react-bits/Magnet';
import { TierBadge } from '@/components/subscription/TierBadge';
import { useSubscription } from '@/hooks/useSubscription';
import { useToast } from '@/components/ui/ToastProvider';
import type { SubscriptionTier } from '@/types/database';
import {
  PLAN_ORDER,
  TIER_LIMITS,
  TIER_META,
  isTierAtLeast,
  tierLabel,
} from '@/lib/subscription';

const PLAN_FEATURES: Record<SubscriptionTier, string[]> = {
  free: [
    'Browse every project, campus, and talent profile',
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
    'Portfolio / GitHub / CV badge links',
    '✦ Plus Member badge beside your name',
  ],
  pro: [
    'Everything in Plus, with no project limits',
    '⚡ Highlighted Pro project posts',
    'Featured Roles glide + board priority placement',
    '🌟 Recommended applications pinned to #1',
    '🚀 Pro Builder talent directory boost',
    'Unlimited talent invites',
  ],
};

const COMPARISON: Array<{
  feature: string;
  free: boolean | string;
  plus: boolean | string;
  pro: boolean | string;
}> = [
  { feature: 'Browse all campuses & talent', free: true, plus: true, pro: true },
  { feature: 'Role applications', free: '2 active', plus: 'Unlimited', pro: 'Unlimited' },
  { feature: 'Active projects', free: '1', plus: '5', pro: 'Unlimited' },
  { feature: 'Roles per project', free: '2', plus: 'Unlimited', pro: 'Unlimited' },
  { feature: 'Basic match %', free: true, plus: true, pro: true },
  { feature: 'Skill-gap & fit breakdown', free: false, plus: true, pro: true },
  { feature: 'Invite to Squad (talent)', free: false, plus: true, pro: true },
  { feature: 'Portfolio / GitHub / CV badges', free: false, plus: true, pro: true },
  { feature: '✦ Plus Member badge', free: false, plus: true, pro: true },
  { feature: '⚡ Highlighted Pro project posts', free: false, plus: false, pro: true },
  { feature: 'Featured Roles + board priority', free: false, plus: false, pro: true },
  { feature: '🌟 Recommended application pinning', free: false, plus: false, pro: true },
  { feature: '🚀 Pro Builder directory boost', free: false, plus: false, pro: true },
];

const FAQ = [
  {
    q: 'Apakah paket Free benar-benar gratis?',
    a: 'Ya. Campus Explorer adalah Rp 0 selamanya: jelajahi proyek, kampus, dan mahasiswa, serta kirim dua lamaran aktif. Tidak perlu kartu.',
  },
  {
    q: 'Apa yang saya dapat dengan Plus Rp 15.000?',
    a: 'Keanggotaan software digital 30 hari: lamaran tanpa batas, hingga lima proyek aktif, skill-gap breakdown lengkap, dan undangan talenta langsung. Tidak ada pengiriman fisik, saldo dompet, atau top-up kredit.',
  },
  {
    q: 'Apa yang membuat Pro Rp 25.000 berbeda?',
    a: 'Pro adalah keanggotaan digital 30 hari dengan semua fitur Plus, highlighted project posts, aplikasi prioritas, dan Pro Builder boost. Aktif langsung setelah pembayaran terverifikasi.',
  },
  {
    q: 'Apakah ada biaya tambahan atau biaya gateway?',
    a: 'Tidak. Harga Rp 15.000 dan Rp 25.000 sudah termasuk PPN. SkillForge tidak menambahkan biaya admin atau surcharge pembayaran di atas harga tersebut.',
  },
  {
    q: 'Bagaimana pembayaran dan bukti transaksi bekerja?',
    a: 'Setujui Ketentuan Bertransaksi, bayar melalui QRIS BAYAR GG, lalu membership aktif otomatis setelah verifikasi. Bukti transaksi tersedia di Settings dan disimpan minimal 24 bulan.',
  },
  {
    q: 'Bisakah saya membatalkan membership?',
    a: 'Ya. Membership tidak diperpanjang otomatis. Anda dapat membatalkannya kapan saja dari Settings. Untuk refund atas duplikasi atau kegagalan teknis, hubungi support@skillforge.my.id dalam 7 hari kalender dengan Order ID.',
  },
];

function FeatureValue({ value }: { value: boolean | string }) {
  if (typeof value === 'string') {
    return <span className="font-mono text-[11px] font-bold tabular-nums text-sf-foreground">{value}</span>;
  }
  if (value) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sf-emerald-soft">
        <Check className="h-3.5 w-3.5" aria-hidden="true" /> Included
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sf-quiet">
      <Lock className="h-3 w-3" aria-hidden="true" /> Locked
    </span>
  );
}

export default function PricingPage() {
  const { tier, upgradeTier, openUpgradeModal } = useSubscription();
  const { notify } = useToast();
  const demoEnabled = process.env.NEXT_PUBLIC_ENABLE_DEMO_TIER_SWITCH === 'true';

  const switchTier = async (next: SubscriptionTier) => {
    try {
      await upgradeTier(next);
      notify({
        title:
          next === 'free'
            ? 'Switched to Campus Explorer'
            : `${next === 'pro' ? '⚡ Pro' : '✦ Plus'} activated`,
        description: `${TIER_META[next].name} is live across your account.`,
        tone: 'success',
      });
    } catch (err) {
      notify({
        title: 'Could not switch plan',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    }
  };

  return (
    <div className="flex-1 bg-sf-canvas pb-16 text-sf-foreground">
      <PageHeroHeader
        badge="Student-friendly plans · Rp 15.000 & Rp 25.000 per bulan"
        badgeIcon={Sparkles}
        title={
          <>
            Student-friendly pricing.
            <br />
            <span className="sf-serif-italic text-sf-action">Built for campus budgets.</span>
          </>
        }
        subtitle="Free to browse. Rp 15.000 for unlimited applications. Rp 25.000 for priority reach."
        accentVariant={0}
        stats={[
          { label: 'Your current plan', value: tierLabel(tier) },
          { label: 'Plus', value: 'Rp 15.000' },
          { label: 'Pro', value: 'Rp 25.000' },
        ]}
        actions={
          <>
            <span className="inline-flex items-center gap-2 rounded-full border border-sf-border bg-sf-surface px-3 py-2 text-xs font-semibold text-sf-muted">
              <GraduationCap className="h-4 w-4 text-sf-action" aria-hidden="true" />
              No card required to start
            </span>
            <Link href="/settings" className="sf-btn-secondary text-xs">
              Manage in Settings
            </Link>
          </>
        }
      />

      <main className="container mx-auto max-w-6xl px-4 py-12">
        {/* Instant demo switch — hidden in production */}
        {demoEnabled && (
          <ScrollReveal>
            <div className="mb-8 flex flex-col gap-3 rounded-[24px] border border-sf-border bg-sf-surface p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sf-quiet">
                  Instant demo switch · QA shortcut
                </p>
                <p className="mt-1 text-xs text-sf-muted">
                  Test every lock and Pro highlight immediately. Current plan:{' '}
                  <span className="font-bold text-sf-foreground">{tierLabel(tier)}</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {PLAN_ORDER.map((plan) => {
                  const isCurrent = tier === plan;
                  return (
                    <button
                      key={plan}
                      type="button"
                      onClick={() => void switchTier(plan)}
                      disabled={isCurrent}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition-transform active:scale-[0.97] disabled:opacity-60 ${
                        isCurrent
                          ? 'border-sf-emerald/40 bg-sf-emerald/10 text-sf-emerald-soft'
                          : 'border-sf-border bg-sf-inset text-sf-muted hover:border-sf-border-strong hover:text-sf-foreground'
                      }`}
                    >
                      {plan === 'free'
                        ? 'Free Rp 0'
                        : plan === 'plus'
                          ? '✦ Plus Rp 15.000'
                          : '⚡ Pro Rp 25.000'}
                    </button>
                  );
                })}
              </div>
            </div>
          </ScrollReveal>
        )}

        {/* Plan cards */}
        <div className="mb-6">
          <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
            <LivePulseDot tone="emerald" />
            01 / Plans
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-[-0.045em] text-[var(--text-primary)] sm:text-4xl">
            One plan for every stage.
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
            Start free. Upgrade only when the board gives you more work than the free plan can hold.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {PLAN_ORDER.map((plan, index) => {
            const meta = TIER_META[plan];
            const limits = TIER_LIMITS[plan];
            const isCurrent = tier === plan;
            const isPlus = plan === 'plus';
            const isPro = plan === 'pro';

            const card = (
              <SpotlightCard
                className={`relative flex h-full flex-col rounded-[24px] border p-5 sm:p-6 ${
                  isPro
                    ? 'border-sf-gold/55 bg-sf-gold/[0.05] shadow-[0_0_34px_-12px_rgba(245,158,11,0.45)]'
                    : isPlus
                      ? 'border-sf-action/45 bg-sf-surface shadow-[0_0_30px_-16px_rgba(255,107,74,0.45)]'
                      : 'border-sf-border bg-sf-surface'
                }`}
              >
                {isPro && <BorderBeam className="rounded-[24px]" />}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sf-quiet">
                      {plan === 'free' ? 'Campus Explorer' : plan === 'plus' ? 'Full Builder Access' : 'Maximum Reach'}
                    </p>
                    <h2 className="mt-1 text-lg font-black tracking-[-0.02em] text-sf-foreground sm:text-xl">
                      {plan === 'pro' ? '⚡ Pro' : plan === 'plus' ? '✦ Plus' : 'Free'}
                    </h2>
                  </div>
                  <TierBadge tier={plan} showFree variant="pill" />
                </div>

                <div className="mt-3">
                  <p className="flex flex-wrap items-baseline gap-x-1.5">
                    <span className="text-4xl font-black tracking-[-0.04em] text-sf-foreground">
                      {meta.priceLabel}
                    </span>
                    <span className="text-xs font-semibold text-sf-quiet">/ bulan</span>
                  </p>
                  <p className="mt-1 text-[10px] font-medium text-sf-quiet">{meta.priceUsdLabel}</p>
                </div>
                <p className="mt-1.5 min-h-[2.5rem] text-xs leading-relaxed text-sf-muted">{meta.tagline}</p>

                {isPlus && (
                  <span className="mt-3 inline-flex w-fit items-center gap-1 rounded-full border border-sf-action/40 bg-sf-action/10 px-2.5 py-1 text-[10px] font-bold text-sf-action">
                    Most Popular · Unlocks Everything
                  </span>
                )}
                {isPro && (
                  <StarBorder innerClassName="text-sf-gold">
                    Max Visibility &amp; Priority
                  </StarBorder>
                )}
                {plan === 'free' && (
                  <span className="mt-3 inline-flex w-fit items-center gap-1 rounded-full border border-sf-border bg-sf-raised px-2.5 py-1 text-[10px] font-bold text-sf-muted">
                    Selamanya gratis · tanpa kartu
                  </span>
                )}

                <ul className="mt-4 flex-1 space-y-2">
                  {PLAN_FEATURES[plan].map((feature) => (
                    <li key={feature} className="flex gap-2 text-[11.5px] leading-snug text-sf-muted">
                      <Check
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          isPro ? 'text-sf-gold' : isPlus ? 'text-sf-action' : 'text-sf-emerald-soft'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5">
                  {isCurrent ? (
                    <span className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-sf-emerald/35 bg-sf-emerald/10 px-3 py-2.5 text-xs font-bold text-sf-emerald-soft">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Current plan
                    </span>
                  ) : plan === 'free' ? (
                    <Link href="/settings" className="sf-btn-secondary w-full text-xs">
                      Kelola membership
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ) : (
                    <Magnet className="w-full">
                      <button
                        type="button"
                        onClick={() =>
                          openUpgradeModal({
                            feature: `${meta.name} plan`,
                            title:
                              plan === 'plus'
                                ? 'Unlock unlimited applications with Plus'
                                : 'Get maximum campus reach with Pro',
                            description:
                              plan === 'plus'
                                ? 'Plus Rp 15.000 per 30 hari: unlimited applications, five active projects, skill breakdowns, and direct invites. Termasuk PPN, tanpa biaya tambahan.'
                                : 'Pro Rp 25.000 per 30 hari: highlighted posts, priority applications, and the Pro Builder directory boost. Termasuk PPN, tanpa biaya tambahan.',
                            recommendedTier: plan,
                          })
                        }
                        className="sf-btn-primary w-full text-xs"
                      >
                        {`Choose ${meta.shortLabel} · ${meta.priceLabel}`}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </Magnet>
                  )}
                </div>

                <p className="mt-2 text-center font-mono text-[10px] tabular-nums text-sf-quiet">
                  {limits.activeProjects === Number.POSITIVE_INFINITY
                    ? 'Unlimited active projects'
                    : `${limits.activeProjects} active project${limits.activeProjects === 1 ? '' : 's'}`}
                  {' · '}
                  {limits.activeApplications === Number.POSITIVE_INFINITY
                    ? 'unlimited applications'
                    : `${limits.activeApplications} active applications`}
                </p>
              </SpotlightCard>
            );

            return (
              <BlurFade key={plan} delay={index * 0.08} className="h-full">
                {card}
              </BlurFade>
            );
          })}
        </div>

        {/* Pro preview */}
        <ScrollReveal className="mt-10">
          <div className="grid gap-4 rounded-[28px] border border-sf-gold/40 bg-sf-gold/[0.04] p-4 sm:p-6 lg:grid-cols-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sf-gold">
                Live preview · how Pro looks
              </p>
              <h2 className="mt-2 text-xl font-black tracking-[-0.03em] text-sf-foreground">
                Your project glows above the board.
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-sf-muted">
                Pro projects are pinned above standard projects with a gold border and priority placement.
              </p>
            </div>
            <div className="rounded-2xl border border-sf-gold/55 bg-sf-surface p-4 shadow-[0_0_30px_-8px_rgba(245,158,11,0.35)]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-sf-gold/50 bg-sf-gold/15 px-2 py-0.5 text-[9px] font-bold text-sf-gold">
                  ⚡ Highlighted Pro Project
                </span>
                <span className="rounded-full border border-sf-border bg-sf-raised px-2 py-0.5 text-[9px] font-semibold text-sf-muted">
                  UI · Hackathon
                </span>
              </div>
              <p className="mt-2 text-sm font-bold text-sf-foreground">Campus AI Study Buddy</p>
              <p className="mt-1 text-[11px] text-sf-quiet">Frontend engineer · 3 roles open · featured first</p>
              <div className="mt-3 rounded-xl border border-sf-gold/35 bg-sf-gold/[0.07] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold text-sf-gold">🌟 Recommended Pro Candidate</span>
                  <span className="font-mono text-[10px] font-bold text-sf-emerald-soft">96%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sf-raised">
                  <div className="h-full w-[96%] rounded-full bg-amber-500" />
                </div>
                <p className="mt-1 text-[10px] text-sf-muted">Pinned #1 in the creator&apos;s review inbox · Top Priority Match</p>
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* Comparison table */}
        <ScrollReveal className="mt-10">
          <div className="overflow-hidden rounded-[24px] border border-sf-border bg-sf-surface">
            <div className="border-b border-sf-border p-4 sm:p-5">
              <h2 className="text-lg font-bold text-sf-foreground">Compare every tier</h2>
              <p className="mt-1 text-xs text-sf-muted">A plain-English matrix. No asterisks, no hidden caps.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left">
                <thead>
                  <tr className="border-b border-sf-border text-[10px] uppercase tracking-[0.14em] text-sf-quiet">
                    <th scope="col" className="px-4 py-3 font-bold">Feature</th>
                    <th scope="col" className="px-4 py-3 font-bold">Free</th>
                    <th scope="col" className="px-4 py-3 font-bold text-sf-action">✦ Plus</th>
                    <th scope="col" className="px-4 py-3 font-bold text-sf-gold">⚡ Pro</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON.map((row) => (
                    <tr key={row.feature} className="border-b border-sf-border/70 last:border-b-0">
                      <th scope="row" className="px-4 py-2.5 text-[11.5px] font-medium text-sf-muted">
                        {row.feature}
                      </th>
                      <td className="px-4 py-2.5"><FeatureValue value={row.free} /></td>
                      <td className="px-4 py-2.5"><FeatureValue value={row.plus} /></td>
                      <td className="px-4 py-2.5"><FeatureValue value={row.pro} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </ScrollReveal>

        {/* BAYAR GG transaction & refund policy */}
        <ScrollReveal className="mt-10">
          <div className="grid gap-4 lg:grid-cols-2">
            <section
              id="ketentuan-bertransaksi"
              className="rounded-[24px] border border-sf-border bg-sf-surface p-5 sm:p-6"
            >
              <h2 className="text-lg font-bold text-sf-foreground">
                Ketentuan Bertransaksi
              </h2>
              <ol className="mt-3 space-y-2 text-xs leading-relaxed text-sf-muted">
                <li>1. Pilih paket Plus <strong className="text-sf-foreground">Rp 15.000/bulan</strong> atau Pro <strong className="text-sf-foreground">Rp 25.000/bulan</strong>.</li>
                <li>2. Periksa ringkasan harga dalam Rupiah (IDR) dan centang persetujuan transaksi.</li>
                <li>3. Selesaikan pembayaran QRIS melalui BAYAR GG. Kode QRIS dapat dibayar dari aplikasi bank atau e-wallet yang mendukung QRIS.</li>
                <li>4. Membership software digital aktif otomatis setelah pembayaran terverifikasi. Tidak ada pengiriman fisik, saldo dompet, atau top-up kredit.</li>
                <li>5. Bukti transaksi digital tersedia di dashboard/settings dan email, disimpan minimal 24 bulan.</li>
              </ol>
              <p className="mt-3 rounded-xl border border-sf-emerald/25 bg-sf-emerald/[0.06] p-3 text-[11px] leading-relaxed text-sf-muted">
                Harga sudah termasuk PPN. Tidak ada biaya gateway, biaya admin, atau surcharge tambahan di atas Rp 15.000 dan Rp 25.000.
              </p>
            </section>

            <section
              id="refund"
              className="rounded-[24px] border border-sf-border bg-sf-surface p-5 sm:p-6"
            >
              <h2 className="text-lg font-bold text-sf-foreground">
                Kebijakan Pembatalan, Pengembalian Dana (Refund) &amp; Sengketa
              </h2>
              <div className="mt-3 space-y-2 text-xs leading-relaxed text-sf-muted">
                <p>
                  Jika terjadi pembayaran ganda atau kegagalan teknis yang menyebabkan membership berbayar tidak aktif dalam 1x24 jam, ajukan refund penuh secara manual dalam 7 hari kalender.
                </p>
                <p>
                  Kirim email ke <a href="mailto:support@skillforge.my.id" className="font-semibold text-sf-action hover:underline">support@skillforge.my.id</a> dengan <strong className="text-sf-foreground">Order ID</strong> dan bukti pembayaran.
                </p>
                <p>
                  Refund yang disetujui diproses dalam 5–14 hari kerja sesuai kebijakan bank atau penyedia e-wallet penerbit. Pengguna juga dapat membatalkan membership kapan saja dari <Link href="/settings" className="font-semibold text-sf-action hover:underline">/settings</Link>.
                </p>
                <p className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3 text-[11px] text-sf-muted">
                  Sengketa/chargeback akan ditinjau bersama BAYAR GG dan bukti transaksi yang tersimpan. Membership tidak diperpanjang otomatis.
                </p>
              </div>
            </section>
          </div>
        </ScrollReveal>

        {/* FAQ */}
        <ScrollReveal className="mt-10">
          <div className="rounded-[24px] border border-sf-border bg-sf-surface p-5 sm:p-7">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-sf-emerald-soft" aria-hidden="true" />
              <h2 className="text-lg font-bold text-sf-foreground">Student FAQ</h2>
            </div>
            <div className="mt-4 divide-y divide-sf-border">
              {FAQ.map((item) => (
                <details key={item.q} className="group py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-sf-foreground">
                    {item.q}
                    <span className="text-sf-quiet transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                  </summary>
                  <p className="mt-2 max-w-3xl text-xs leading-relaxed text-sf-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </ScrollReveal>

        {/* Closing */}
        <ScrollReveal className="mt-10">
          <div className="flex flex-col items-start justify-between gap-4 rounded-[28px] border border-sf-border bg-sf-surface p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-sf-action/35 bg-sf-action/10 text-sf-action">
                {tier === 'pro' ? <Zap className="h-5 w-5" /> : tier === 'plus' ? <Rocket className="h-5 w-5" /> : <Users className="h-5 w-5" />}
              </span>
              <div>
                <h2 className="text-lg font-bold text-sf-foreground">Ready to build with your campus?</h2>
                <p className="mt-1 text-xs text-sf-muted">
                  Free to browse. Rp 15.000 to unlock everything. Rp 25.000 to be seen first.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/" className="sf-btn-secondary text-xs">Browse opportunities</Link>
              <button
                type="button"
                onClick={() =>
                  openUpgradeModal({
                    feature: 'Campus builder plans',
                    title: 'Pick the plan that fits this semester',
                    description: 'Plus unlocks the work. Pro unlocks the reach. Switch instantly, cancel any time.',
                    recommendedTier: isTierAtLeast(tier, 'plus') ? 'pro' : 'plus',
                  })
                }
                className="sf-btn-primary text-xs"
              >
                Upgrade now
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </ScrollReveal>
      </main>
    </div>
  );
}
