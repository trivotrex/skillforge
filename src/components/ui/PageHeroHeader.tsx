'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { CampusScene, type CampusVariant } from '@/components/campus/CampusScene';
import { HairlineCard } from '@/components/ui/hairline-primitives';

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
  /** Custom right-side accent. Defaults to a campus vignette + stat grid. */
  accent?: React.ReactNode;
  actions?: React.ReactNode;
  accentVariant?: CampusVariant;
  className?: string;
}

export function PageHeroHeader({
  badge,
  badgeIcon: Icon,
  title,
  subtitle,
  stats,
  accent,
  actions,
  accentVariant = 0,
  className = '',
}: PageHeroHeaderProps) {
  return (
    <section
      className={`relative isolate overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] ${className}`}
    >
      <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-8 sm:pb-16">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3 text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            {Icon && <Icon className="h-4 w-4 text-[var(--sf-action)]" aria-hidden="true" />}
            {badge}
          </span>
        </div>

        <div className="mt-8 grid items-end gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div>
            <h1 className="max-w-[22ch] text-balance text-[clamp(2.6rem,5.4vw,4.8rem)] font-bold leading-[0.98] tracking-[-0.045em] text-[var(--text-primary)]">
              {title}
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {subtitle}
            </p>
            {actions && <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div>}
          </div>

          <div className="min-w-0">
            {accent ?? (
              <HairlineCard innerClassName="overflow-hidden p-0">
                <div className="relative">
                  <CampusScene variant={accentVariant} className="h-44 w-full" scrim={false} />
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
                    <div key={stat.label} className="min-w-0 px-3 py-3">
                      <p className="truncate text-lg font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
                        {stat.value}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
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
