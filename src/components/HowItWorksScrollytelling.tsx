'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Check,
  CheckCircle2,
  GraduationCap,
  Mail,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import { CampusStamp } from '@/components/ui/CampusStamp';
import { INITIAL_VOUCHES, computeTrustSummary } from '@/lib/vouch';

const SAMPLE_VOUCH_SUMMARY = computeTrustSummary(
  INITIAL_VOUCHES.filter((v) => v.vouchee_id === 'user-demo-1'),
  ['Next.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL / Supabase']
);

const STEPS = [
  {
    id: 'verify',
    title: 'Verify your campus',
    body: 'Sign in with a .ac.id or .edu email so every profile maps to a real student.',
    icon: GraduationCap,
  },
  {
    id: 'vouch',
    title: 'Build your skill profile',
    body: 'Add your major, cohort, and peer-vouched skills so teams see your Trust Score.',
    icon: ShieldCheck,
  },
  {
    id: 'apply',
    title: 'Apply or post a role',
    body: 'Send a 30-second pitch with your live skill match and unlock squad chat on shortlist.',
    icon: Send,
  },
] as const;

export function HowItWorksScrollytelling() {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <section id="how-it-works" className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
      <div className="container mx-auto max-w-7xl scroll-mt-24 px-4 py-10 sm:px-6 md:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="max-w-[22ch] text-balance text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-4xl">
              How campus matching works
            </h2>
            <p className="mt-1.5 text-pretty text-sm text-[var(--text-secondary)] sm:mt-2">
              Verify your student email, add the skills you want to use, then apply to a real role.
            </p>
          </div>
          <a
            href="#opportunities-board"
            className="sf-btn-secondary h-11 pl-3.5 pr-3 text-xs sm:h-9"
          >
            Skip to projects
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        {/* Mobile compact 3-step segmented tabs (< lg) */}
        <div className="mt-5 grid grid-cols-3 gap-2 lg:hidden" role="tablist" aria-label="How it works steps">
          {STEPS.map((step, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveIndex(index)}
                className={`flex min-h-[44px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors ${
                  isActive
                    ? 'border-[var(--sf-action)]/45 bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]'
                }`}
              >
                <span className="font-mono text-[10px] font-semibold tabular-nums text-[var(--sf-action)]">
                  0{index + 1}
                </span>
                <span className="mt-0.5 line-clamp-1 text-xs font-semibold">
                  {index === 0 ? 'Verify' : index === 1 ? 'Profile' : 'Apply'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-6 lg:mt-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
          <div className="hidden space-y-3 lg:block">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const isActive = index === activeIndex;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-pressed={isActive}
                  className={`w-full rounded-2xl border p-5 text-left transition-colors active:scale-[0.99] ${
                    isActive
                      ? 'border-[var(--sf-action)]/45 bg-[var(--bg-surface)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                        isActive
                          ? 'border-[var(--sf-action)]/35 bg-[var(--sf-action)]/12 text-[var(--sf-action)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">
                          {step.title}
                        </h3>
                        <span className="font-mono text-xs font-semibold tabular-nums text-[var(--text-muted)]">
                          0{index + 1}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {step.body}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <HairlineCard className="lg:sticky lg:top-20" innerClassName="p-5 sm:p-6">
            {activeIndex === 0 && (
              <div key="verify" className="sf-tab-enter space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    Campus email verification
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--sf-emerald-soft)]">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Verified .ac.id
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 space-y-3">
                  <div className="flex min-w-0 items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)]">
                    <Mail className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                    <span className="truncate">nadia.putri@ui.ac.id</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-3 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                      <CheckCircle2 className="h-4 w-4 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                      Universitas Indonesia (UI)
                    </span>
                    <span className="font-semibold text-[var(--sf-emerald-soft)]">Detected</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span>6-digit OTP verification</span>
                    <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                      482 910
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeIndex === 1 && (
              <div key="vouch" className="sf-tab-enter space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    Verified student profile
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--sf-emerald-soft)]">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {SAMPLE_VOUCH_SUMMARY.trustScore ?? 96}% Trust Score ({SAMPLE_VOUCH_SUMMARY.vouchCount} vouches)
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-sm font-bold text-[var(--text-primary)]">
                      AP
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                          Adrian Pratama
                        </p>
                        <CampusStamp code="UI" />
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Computer Science · Class of 2024
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {SAMPLE_VOUCH_SUMMARY.verifiedSkills.slice(0, 4).map((item) => (
                      <span
                        key={item.skill}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                      >
                        <Check className="h-3.5 w-3.5 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                        {item.skill}
                        <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
                          +{item.count}
                        </span>
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span className="tabular-nums">
                      Peer vouches from {SAMPLE_VOUCH_SUMMARY.vouchCount} completed squads
                    </span>
                    <span className="font-semibold text-[var(--sf-emerald-soft)]">Available</span>
                  </div>
                </div>
              </div>
            )}

            {activeIndex === 2 && (
              <div key="apply" className="sf-tab-enter space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    Quick Apply preview
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--sf-emerald-soft)]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    88% match
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 space-y-3">
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      Frontend Engineer · Campus AI Study Buddy
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      UI · Hackathon Team · 3 matched skills
                    </p>
                  </div>

                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Built our faculty portal in Next.js + TypeScript last semester. Ready to own the
                    dashboard UI and ship before Sunday&apos;s demo.
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-[var(--text-muted)]">
                      WhatsApp unlocks once shortlisted
                    </span>
                    <a href="#opportunities-board" className="sf-btn-primary h-9 rounded-lg pl-3.5 pr-2.5 text-xs">
                      Try on live board
                      <ArrowRight className="h-4 w-4 translate-x-[0.5px]" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            )}
          </HairlineCard>
        </div>
      </div>
    </section>
  );
}
