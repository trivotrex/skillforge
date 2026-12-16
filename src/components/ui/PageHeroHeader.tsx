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
  title: React.ReactNode;
  subtitle: string;
  stats?: HeroStat[];
  /** Custom right-side content when an inner page needs a focused side card. */
  accent?: React.ReactNode;
  actions?: React.ReactNode;
  accentVariant?: 0 | 1 | 2 | 3 | 4 | 5;
  className?: string;
}

const ACCENT_TONE: Record<0 | 1 | 2 | 3 | 4 | 5, string> = {
  0: 'var(--sf-action)',
  1: 'var(--sf-action)',
  2: 'var(--sf-action)',
  3: 'var(--sf-gold)',
  4: 'var(--sf-action)',
  5: 'var(--sf-emerald-soft)',
};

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
  const visibleStats = stats && stats.length > 0 ? stats.slice(0, 3) : null;
  const hasRightColumn = Boolean(accent || visibleStats);
  const accentColor = ACCENT_TONE[accentVariant];

  return (
    <section
      className={`relative overflow-hidden border-b border-[var(--border-strong)] bg-[var(--bg-surface)] ${className}`}
    >
      {/* Subtle architectural print grid + soft radial accent spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.45]"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--border-subtle) 1px, transparent 1px), linear-gradient(to bottom, var(--border-subtle) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage:
            'radial-gradient(ellipse 90% 85% at 32% 20%, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.2) 72%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 90% 85% at 32% 20%, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.2) 72%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 46% 70% at 86% 18%, color-mix(in srgb, ${accentColor} 8%, transparent) 0%, transparent 72%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
        style={{
          background: `linear-gradient(90deg, ${accentColor} 0%, color-mix(in srgb, ${accentColor} 35%, transparent) 40%, transparent 75%)`,
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-14">
        <div
          className={
            hasRightColumn
              ? 'grid items-center gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-12'
              : 'max-w-3xl'
          }
        >
          <div className="min-w-0">
            <div className="mb-4 inline-flex max-w-full items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium leading-4 text-[var(--text-primary)] shadow-2xs">
              {BadgeIcon && (
                <BadgeIcon
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: accentColor }}
                  aria-hidden="true"
                />
              )}
              <span className="truncate">{badge}</span>
            </div>

            <h1 className="max-w-[18ch] font-[family-name:var(--font-display)] text-[clamp(2.35rem,5.2vw,3.85rem)] font-bold leading-[1.02] tracking-[-0.035em] text-[var(--text-primary)]">
              {title}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-[var(--text-secondary)] sm:mt-4 sm:text-base sm:leading-7">
              {subtitle}
            </p>
            {actions && (
              <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-7">
                {actions}
              </div>
            )}
          </div>

          {hasRightColumn && (
            <div className="min-w-0">
              {accent ??
                (visibleStats && (
                  <div className="sf-hero-card-shadow relative overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                      style={{
                        background: `linear-gradient(90deg, ${accentColor} 0%, transparent 65%)`,
                      }}
                    />
                    <div className="flex flex-col divide-y divide-[var(--border-subtle)] sm:flex-row sm:divide-x sm:divide-y-0">
                      {visibleStats.map((stat) => (
                        <div
                          key={stat.label}
                          className="flex flex-auto flex-col justify-between px-5 py-4 sm:px-6 sm:py-5"
                        >
                          <p className="text-xs font-medium leading-4 text-[var(--text-muted)]">
                            {stat.label}
                          </p>
                          <p className="mt-2 whitespace-nowrap text-2xl font-semibold leading-tight tracking-[-0.02em] tabular-nums text-[var(--text-primary)] sm:text-[1.65rem]">
                            {stat.value}
                          </p>
                          {stat.note && (
                            <p className="mt-1.5 text-xs leading-4 text-[var(--text-secondary)]">
                              {stat.note}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
