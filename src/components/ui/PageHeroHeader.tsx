'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';

export interface HeroStat {
  label: string;
  value: React.ReactNode;
  note?: string;
}

interface PageHeroHeaderProps {
  badge: string;
  badgeIcon?: LucideIcon;
  /** Optional editorial index stamp (e.g. "01") shown in mono next to the badge. */
  indexCode?: string;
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
  indexCode,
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
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <div
          className={
            hasRightColumn
              ? 'grid items-end gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12'
              : 'max-w-3xl'
          }
        >
          <div className="min-w-0">
            <div className="mb-4 inline-flex max-w-full items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium leading-4 text-[var(--text-secondary)]">
              {indexCode && (
                <span className="font-mono text-[var(--sf-action)] tabular-nums">
                  {indexCode}
                </span>
              )}
              {indexCode && (
                <span className="text-[var(--border-strong)]" aria-hidden="true">
                  /
                </span>
              )}
              {BadgeIcon && (
                <BadgeIcon
                  className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
              )}
              <span className="truncate">{badge}</span>
            </div>

            <h1 className="max-w-[20ch] font-[family-name:var(--font-display)] text-[clamp(2rem,4.5vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[var(--text-primary)]">
              {title}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-[var(--text-secondary)] sm:text-base sm:leading-7">
              {subtitle}
            </p>
            {actions && (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {actions}
              </div>
            )}
          </div>

          {hasRightColumn && (
            <div className="min-w-0">
              {accent ??
                (visibleStats && (
                  <div className="flex flex-col divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:flex-row sm:divide-x sm:divide-y-0">
                    {visibleStats.map((stat) => (
                      <div
                        key={stat.label}
                        className="flex flex-auto flex-col justify-between px-5 py-4 sm:px-6 sm:py-5"
                      >
                        <p className="text-xs font-normal leading-4 text-[var(--text-muted)]">
                          {stat.label}
                        </p>
                        <p className="mt-2 whitespace-nowrap text-xl font-medium leading-tight tracking-[-0.015em] tabular-nums text-[var(--text-primary)] sm:text-2xl">
                          {stat.value}
                        </p>
                        {stat.note && (
                          <p className="mt-1.5 text-xs leading-4 text-[var(--text-muted)]">
                            {stat.note}
                          </p>
                        )}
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
