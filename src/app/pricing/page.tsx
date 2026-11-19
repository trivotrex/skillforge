'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Lock,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { ScrollReveal } from '@/components/ScrollReveal';
import { BlurFade } from '@/components/ui/magic-primitives';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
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
  { feature: 'Plus Member badge', free: false, plus: true, pro: true },
  { feature: 'Highlighted Pro project posts', free: false, plus: false, pro: true },
  { feature: 'Featured Roles + board priority', free: false, plus: false, pro: true },
  { feature: 'Recommended application pinning', free: false, plus: false, pro: true },
  { feature: 'Pro Builder directory boost', free: false, plus: false, pro: true },
];

const FAQ = [
  {
    q: 'Is the Free plan genuinely free forever?',
    a: 'Yes. Campus Explorer is Rp 0 forever: browse every project, campus, and student profile, and keep up to 2 active applications at a time. No card required.',
  },
  {
    q: 'What do I get with Plus (Rp 15.000/mo)?',
    a: 'A 30-day digital software membership: unlimited applications across campuses, up to 5 active projects, full skill-gap breakdowns, portfolio badges, and direct talent invites. No physical shipping, wallet balance, or credit top-ups.',
  },
  {
    q: 'What makes Pro (Rp 25.000/mo) different?',
    a: 'Pro is a 30-day digital membership with everything in Plus, unlimited active projects, highlighted Pro project posts, priority application pinning, and Pro Builder directory placement. Activates automatically once payment is verified.',
  },
  {
    q: 'Are there any gateway fees or hidden surcharges?',
    a: 'No. Rp 15.000 and Rp 25.000 include VAT (PPN). SkillForge adds zero admin fees or payment surcharges at checkout.',
  },
  {
    q: 'How do payments and receipts work?',
    a: 'Accept the Transaction Terms, scan the QRIS code via BAYAR GG, and your membership activates automatically once verified. Digital receipts are available in Settings and archived for at least 24 months.',
  },
  {
    q: 'Can I cancel my membership anytime?',
    a: 'Yes. Memberships do not auto-renew, and you can cancel anytime from Settings. For duplicate charges or technical activation failures, email support@skillforge.my.id within 7 calendar days with your Order ID.',
  },
];

function FeatureValue({ value }: { value: boolean | string }) {
  if (typeof value === 'string') {
    return <span className="text-xs font-semibold tabular-nums text-[var(--text-primary)]">{value}</span>;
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
            : `${next === 'pro' ? 'Pro' : 'Plus'} activated`,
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
        title="Simple student pricing in Rupiah"
        subtitle="Free to browse. Rp 15.000 for unlimited applications. Rp 25.000 for priority reach."
        accentVariant={0}
        stats={[
          { label: 'Your current plan', value: tierLabel(tier) },
          { label: 'Plus', value: 'Rp 15.000' },
          { label: 'Pro', value: 'Rp 25.000' },
        ]}
        actions={
          <>
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              No card required to start
            </span>
            <Link href="/settings" className="sf-btn-secondary text-xs">
              Manage in Settings
            </Link>
          </>
        }
      />

      <main className="container mx-auto max-w-7xl px-4 py-12">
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
                          ? 'Plus Rp 15.000'
                          : 'Pro Rp 25.000'}
                    </button>
                  );
                })}
              </div>
            </div>
          </ScrollReveal>
        )}

        {/* Plan cards */}
        <div className="mb-6">
          <h2 className="max-w-[22ch] text-balance text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Choose a plan
          </h2>
          <p className="mt-2 max-w-xl text-pretty text-sm text-[var(--text-secondary)]">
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
                className={`relative flex h-full flex-col rounded-2xl border p-5 sm:p-6 ${
                  isPro
                    ? 'border-[var(--sf-gold)]/55 bg-[var(--sf-gold)]/[0.04]'
                    : isPlus
                      ? 'border-[var(--sf-action)]/45 bg-[var(--bg-surface)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sf-quiet">
                      {plan === 'free' ? 'Campus Explorer' : plan === 'plus' ? 'Full Builder Access' : 'Maximum Reach'}
                    </p>
                    <h2 className="mt-1 text-lg font-black tracking-[-0.02em] text-sf-foreground sm:text-xl">
                      {plan === 'pro' ? 'Pro' : plan === 'plus' ? 'Plus' : 'Free'}
                    </h2>
                  </div>
                  <TierBadge tier={plan} showFree variant="pill" />
                </div>

                <div className="mt-3">
                  <p className="flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
                    <span className="text-4xl font-bold tracking-tight text-[var(--text-primary)]">
                      {meta.priceLabel}
                    </span>
                    <span className="text-xs font-semibold text-[var(--text-quiet)]">/ mo</span>
                  </p>
                  <p className="mt-1 text-[10px] font-medium text-[var(--text-quiet)]">{meta.priceUsdLabel}</p>
                </div>
                <p className="mt-1.5 min-h-[2.5rem] text-pretty text-xs leading-relaxed text-[var(--text-secondary)]">{meta.tagline}</p>

                {isPlus && (
                  <span className="mt-3 inline-flex w-fit items-center gap-1 text-[10px] font-semibold text-[var(--sf-action)]">
                    Most popular
                  </span>
                )}
                {isPro && (
                  <span className="mt-3 inline-flex w-fit items-center gap-1 text-[10px] font-semibold text-[var(--sf-gold)]">
                    Max visibility and priority
                  </span>
                )}
                {plan === 'free' && (
                  <span className="mt-3 inline-flex w-fit items-center gap-1 text-[10px] font-semibold text-[var(--text-muted)]">
                    Free forever, no card required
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
                      Manage membership
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ) : (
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
                              ? 'Plus Rp 15.000 per 30 days: unlimited applications, five active projects, skill breakdowns, and direct invites. Tax included, zero hidden fees.'
                              : 'Pro Rp 25.000 per 30 days: highlighted posts, priority applications, and the Pro Builder directory boost. Tax included, zero hidden fees.',
                          recommendedTier: plan,
                        })
                      }
                      className="sf-btn-primary w-full text-xs"
                    >
                      {`Choose ${meta.shortLabel} · ${meta.priceLabel}`}
                      <ArrowRight className="h-3.5 w-3.5 translate-x-[0.5px]" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <p className="mt-2.5 text-center text-[11px] tabular-nums text-[var(--text-muted)]">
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
            <div className="rounded-xl border border-[var(--sf-gold)]/45 bg-[var(--bg-surface)] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-sf-gold/50 bg-sf-gold/15 px-2 py-0.5 text-[10px] font-bold text-sf-gold">
                  Highlighted Pro Project
                </span>
                <span className="rounded-full border border-sf-border bg-sf-raised px-2 py-0.5 text-[10px] font-semibold text-sf-muted">
                  UI · Hackathon
                </span>
              </div>
              <p className="mt-2 text-sm font-bold text-sf-foreground">Campus AI Study Buddy</p>
              <p className="mt-1 text-xs text-sf-quiet">Frontend engineer · 3 roles open · featured first</p>
              <div className="mt-3 rounded-lg border border-sf-gold/35 bg-sf-gold/[0.07] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-sf-gold">Recommended Pro Candidate</span>
                  <span className="text-xs font-bold tabular-nums text-sf-emerald-soft">96%</span>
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
                    <th scope="col" className="px-4 py-3 font-bold text-sf-action"> Plus</th>
                    <th scope="col" className="px-4 py-3 font-bold text-sf-gold"> Pro</th>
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
              id="transaction-terms"
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6"
            >
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Transaction Terms
              </h2>
              <ol className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                <li>1. Choose Plus <strong className="tabular-nums text-[var(--text-primary)]">Rp 15.000/mo</strong> or Pro <strong className="tabular-nums text-[var(--text-primary)]">Rp 25.000/mo</strong>.</li>
                <li>2. Review the Indonesian Rupiah (IDR) summary and accept the transaction terms.</li>
                <li>3. Complete QRIS payment via BAYAR GG using any QRIS-compatible Indonesian banking app or e-wallet.</li>
                <li>4. Your 30-day digital software membership activates automatically once verified. No physical shipping, wallet balance, or credit top-ups.</li>
                <li>5. Digital receipts remain available in Settings and email, archived for at least 24 months.</li>
              </ol>
              <p className="mt-3 rounded-xl border border-[var(--sf-emerald)]/25 bg-[var(--sf-emerald)]/[0.06] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                Prices include VAT (PPN). SkillForge adds zero gateway fees, admin charges, or checkout surcharges above Rp 15.000 and Rp 25.000.
              </p>
            </section>

            <section
              id="refund"
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6"
            >
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Cancellation, Refund &amp; Dispute Policy
              </h2>
              <div className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                <p>
                  If a duplicate charge occurs or a technical failure prevents your paid membership from activating within 24 hours, request a full manual refund within 7 calendar days.
                </p>
                <p>
                  Email <a href="mailto:support@skillforge.my.id" className="font-semibold text-[var(--sf-action)] hover:underline">support@skillforge.my.id</a> with your <strong className="text-[var(--text-primary)]">Order ID</strong> and payment proof.
                </p>
                <p>
                  Approved refunds are processed within 5–14 business days depending on your issuing bank or e-wallet provider. You can also cancel your membership anytime from <Link href="/settings" className="font-semibold text-[var(--sf-action)] hover:underline">/settings</Link>.
                </p>
                <p className="rounded-xl border border-[var(--sf-gold)]/25 bg-[var(--sf-gold)]/[0.06] p-3 text-xs text-[var(--text-secondary)]">
                  Disputes and chargebacks are reviewed alongside BAYAR GG using stored transaction receipts. Memberships do not auto-renew.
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
