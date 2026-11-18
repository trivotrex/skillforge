'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { CampusScene, type CampusVariant } from '@/components/campus/CampusScene';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import { Aurora } from '@/components/ui/magic-primitives';
import { LivePulseDot } from '@/components/ui/uiverse-micro';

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
      <Aurora className="opacity-55" />
      <div aria-hidden="true" className="sf-grid-field absolute inset-0 opacity-70" />
      <div aria-hidden="true" className="absolute -right-24 top-0 h-72 w-72 rounded-full bg-[var(--sf-action)]/10 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-6 sm:pb-16">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-2">
            <LivePulseDot tone="emerald" />
            SkillForge / Campus Network
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            {Icon && <Icon className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />}
            {badge}
          </span>
        </div>

        <div className="mt-8 grid items-end gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div>
            <h1 className="max-w-3xl text-[clamp(2.6rem,5.4vw,4.8rem)] font-black leading-[0.98] tracking-[-0.055em] text-[var(--text-primary)]">
              {title}
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {subtitle}
            </p>
            {actions && <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div>}
          </div>

          <div className="min-w-0">
            {accent ?? (
              <HairlineCard innerClassName="overflow-hidden p-0">
                <div className="relative">
                  <CampusScene variant={accentVariant} className="h-44 w-full" scrim={false} />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,rgba(7,8,14,0.78)_100%)]"
                  />
                  <div className="absolute inset-x-4 bottom-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-white/85 backdrop-blur-md">
                      <LivePulseDot tone="emerald" />
                      Live campus scene
                    </span>
                    <span className="rounded-full border border-white/15 bg-black/35 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-white/70 backdrop-blur-md">
                      SF / 2026
                    </span>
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
                    <div key={stat.label} className="min-w-0 px-3 py-3">
                      <p className="truncate text-lg font-black tracking-tight text-[var(--text-primary)]">
                        {stat.value}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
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
