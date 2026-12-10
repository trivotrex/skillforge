'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';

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
  /** Custom right-side content when an inner page needs a focused side card. */
  accent?: React.ReactNode;
  actions?: React.ReactNode;
  accentVariant?: 0 | 1 | 2 | 3 | 4 | 5;
  className?: string;
}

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
  void accentVariant;
  const visibleStats = stats && stats.length > 0 ? stats.slice(0, 3) : null;
  const hasRightColumn = Boolean(accent || visibleStats);

  return (
    <section
      className={`border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] ${className}`}
    >
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 sm:pb-12 sm:pt-8">
        <div
          className={
            hasRightColumn
              ? 'grid items-end gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-10'
              : 'max-w-3xl'
          }
        >
          <div className="min-w-0">
            <div className="mb-3 inline-flex max-w-full items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] sm:mb-4">
              {BadgeIcon && (
                <BadgeIcon className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
              )}
              <span className="truncate">{badge}</span>
            </div>

            <h1 className="sf-hero-heading max-w-[22ch] text-[clamp(2rem,8vw,3.5rem)] leading-[1.08] text-[var(--text-primary)] sm:leading-[1.05]">
              {title}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:mt-4 sm:text-base">
              {subtitle}
            </p>
            {actions && (
              <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-6 sm:gap-3">
                {actions}
              </div>
            )}
          </div>

          {hasRightColumn && (
            <div className="min-w-0">
              {accent ??
                (visibleStats && (
                  <div className="grid grid-cols-3 divide-x divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                    {visibleStats.map((stat) => (
                      <div key={stat.label} className="min-w-0 px-4 py-4">
                        <p className="truncate text-xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
                          {stat.value}
                        </p>
                        <p className="mt-1 truncate text-xs text-[var(--text-muted)]">
                          {stat.label}
                        </p>
                      </div>
                    ))}
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
