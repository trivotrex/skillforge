'use client';

import React from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import { CampusStamp } from '@/components/ui/CampusStamp';

export interface HeroStat {
  label: string;
  value: React.ReactNode;
}

interface PageHeroHeaderProps {
  badge: string;
  badgeIcon?: LucideIcon;
  title: React.ReactNode;
  subtitle: string;
  stats?: HeroStat[];
  /** Custom right-side accent. Defaults to a warm editorial campus ledger card. */
  accent?: React.ReactNode;
  actions?: React.ReactNode;
  accentVariant?: 0 | 1 | 2 | 3 | 4 | 5;
  className?: string;
}

const LEDGER_CAMPUSES = [
  { id: 'univ-ui', code: 'UI' },
  { id: 'univ-itb', code: 'ITB' },
  { id: 'univ-ugm', code: 'UGM' },
  { id: 'univ-binus', code: 'BINUS' },
  { id: 'univ-ub', code: 'UB' },
  { id: 'univ-its', code: 'ITS' },
];

const ACCENT_ATMOSPHERES = [
  {
    color: 'var(--sf-action)',
    wash: 'radial-gradient(ellipse 68% 85% at 88% 12%, color-mix(in srgb, var(--sf-action) 13%, transparent), transparent 68%)',
    cardWash: 'radial-gradient(circle at 92% 14%, color-mix(in srgb, var(--sf-action) 16%, transparent), transparent 62%)',
  },
  {
    color: 'var(--sf-emerald)',
    wash: 'radial-gradient(ellipse 68% 85% at 88% 12%, color-mix(in srgb, var(--sf-emerald) 12%, transparent), transparent 68%)',
    cardWash: 'radial-gradient(circle at 92% 14%, color-mix(in srgb, var(--sf-emerald) 15%, transparent), transparent 62%)',
  },
  {
    color: 'var(--sf-gold)',
    wash: 'radial-gradient(ellipse 68% 85% at 88% 12%, color-mix(in srgb, var(--sf-gold) 13%, transparent), transparent 68%)',
    cardWash: 'radial-gradient(circle at 92% 14%, color-mix(in srgb, var(--sf-gold) 16%, transparent), transparent 62%)',
  },
  {
    color: 'var(--sf-action)',
    wash: 'radial-gradient(ellipse 72% 85% at 84% 18%, color-mix(in srgb, var(--sf-action) 11%, transparent), transparent 68%)',
    cardWash: 'radial-gradient(circle at 88% 18%, color-mix(in srgb, var(--sf-action) 14%, transparent), transparent 62%)',
  },
  {
    color: 'var(--sf-gold)',
    wash: 'radial-gradient(ellipse 70% 85% at 86% 16%, color-mix(in srgb, var(--sf-gold) 12%, transparent), transparent 68%)',
    cardWash: 'radial-gradient(circle at 90% 16%, color-mix(in srgb, var(--sf-gold) 15%, transparent), transparent 62%)',
  },
  {
    color: 'var(--sf-emerald)',
    wash: 'radial-gradient(ellipse 68% 85% at 85% 14%, color-mix(in srgb, var(--sf-emerald) 11%, transparent), transparent 68%)',
    cardWash: 'radial-gradient(circle at 90% 14%, color-mix(in srgb, var(--sf-emerald) 14%, transparent), transparent 62%)',
  },
];

export function PageHeroHeader({
  badge,
  badgeIcon: BadgeIcon,
  title,
  subtitle,
  stats,
  accent,
  actions,
  accentVariant = 0,
  className = '',
}: PageHeroHeaderProps) {
  const atmosphere = ACCENT_ATMOSPHERES[accentVariant % ACCENT_ATMOSPHERES.length];

  return (
    <section
      className={`relative isolate overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] ${className}`}
    >
      {/* Subtle sunlit paper wash + architectural drafting grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: `${atmosphere.wash}, radial-gradient(color-mix(in srgb, var(--text-primary) 9%, transparent) 1px, transparent 1px)`,
          backgroundSize: '100% 100%, 24px 24px',
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 sm:pb-14 sm:pt-8">
        <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-10">
          <div className="min-w-0">
            <div className="mb-3 inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-3 py-1 text-xs font-medium text-[var(--text-secondary)] sm:mb-4">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: atmosphere.color }}
                aria-hidden="true"
              />
              {BadgeIcon && (
                <BadgeIcon className="h-3.5 w-3.5 shrink-0" style={{ color: atmosphere.color }} aria-hidden="true" />
              )}
              <span className="truncate">{badge}</span>
            </div>

            <h1 className="max-w-[22ch] text-balance text-[clamp(2rem,8vw,4.25rem)] font-medium leading-[1.05] tracking-[-0.03em] text-[var(--text-primary)] sm:leading-[1.02]">
              {title}
            </h1>
            <p className="mt-3 max-w-xl text-pretty text-sm leading-relaxed text-[var(--text-secondary)] sm:mt-4 sm:text-base">
              {subtitle}
            </p>
            {actions && <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-6 sm:gap-3">{actions}</div>}
          </div>

          <div className="min-w-0">
            {accent ?? (
              <HairlineCard innerClassName="relative overflow-hidden p-0">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[3px]"
                  style={{ backgroundColor: atmosphere.color }}
                />
                <div
                  className="relative border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-5 py-5"
                  style={{ backgroundImage: atmosphere.cardWash }}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-50"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(to bottom, transparent, transparent 23px, var(--border-subtle) 23px, var(--border-subtle) 24px)',
                    }}
                  />
                  <div className="relative flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: atmosphere.color }}
                        aria-hidden="true"
                      />
                      <span>Verified campus ledger</span>
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      Campus index
                    </span>
                  </div>
                  <div className="relative mt-4 flex flex-wrap items-center gap-1.5">
                    {LEDGER_CAMPUSES.map((campus) => (
                      <Link
                        key={campus.id}
                        href={`/opportunities?campus=${encodeURIComponent(campus.id)}`}
                        className="transition-transform active:scale-[0.97]"
                        title={`Browse open roles at ${campus.code}`}
                      >
                        <CampusStamp
                          code={campus.code}
                          className="cursor-pointer transition-colors hover:border-[var(--sf-action)] hover:text-[var(--text-primary)]"
                        />
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 divide-x divide-[var(--border-subtle)]">
                  {(stats && stats.length > 0
                    ? stats.slice(0, 3)
                    : [
                        { label: 'Network', value: 'Campus' },
                        { label: 'Status', value: 'Live' },
                        { label: 'Access', value: 'Free' },
                      ]
                  ).map((stat) => (
                    <div key={stat.label} className="min-w-0 px-4 py-3.5">
                      <p className="truncate text-xl font-medium tracking-tight tabular-nums text-[var(--text-primary)]">
                        {stat.value}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>
              </HairlineCard>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
