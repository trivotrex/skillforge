'use client';

import React from 'react';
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

const LEDGER_CAMPUSES = ['UI', 'ITB', 'UGM', 'BINUS', 'UB', 'ITS'];

export function PageHeroHeader({
  badge,
  badgeIcon: BadgeIcon,
  title,
  subtitle,
  stats,
  accent,
  actions,
  accentVariant,
  className = '',
}: PageHeroHeaderProps) {
  void accentVariant;

  return (
    <section
      className={`relative isolate overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] ${className}`}
    >
      <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-8 sm:px-6 sm:pb-14">
        <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div>
            <h1 className="max-w-[22ch] text-balance text-[clamp(2.5rem,5vw,4.25rem)] font-medium leading-[1.02] tracking-[-0.03em] text-[var(--text-primary)]">
              {title}
            </h1>
            <p className="mt-4 max-w-xl text-pretty text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {subtitle}
            </p>
            {actions && <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div>}
          </div>

          <div className="min-w-0">
            {accent ?? (
              <HairlineCard innerClassName="overflow-hidden p-0">
                <div className="relative border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-5 py-5">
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
                      {BadgeIcon && (
                        <BadgeIcon className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                      )}
                      <span>{badge}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      Campus index
                    </span>
                  </div>
                  <div className="relative mt-4 flex flex-wrap items-center gap-1.5">
                    {LEDGER_CAMPUSES.map((code) => (
                      <CampusStamp key={code} code={code} />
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
