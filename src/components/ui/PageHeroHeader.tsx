'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { CampusScene, type CampusVariant } from '@/components/campus/CampusScene';
import { Aurora } from '@/components/react-bits/Aurora';
import { StarBorder } from '@/components/react-bits/StarBorder';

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
  /** Custom right-side accent. Defaults to a campus vignette + glass stat pills. */
  accent?: React.ReactNode;
  actions?: React.ReactNode;
  accentVariant?: CampusVariant;
  className?: string;
}

const GLASS =
  'border border-sf-border bg-sf-surface shadow-[0_18px_40px_-34px_rgba(31,42,36,0.26)]';

/**
 * Shared Apple-HIG-style page banner. Keeps secondary routes from opening as
 * plain text on flat navy: translucent badge, optical headline, and a glass
 * right-hand accent (campus vignette + floating stats by default).
 */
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
    <section className={`relative isolate overflow-hidden border-b border-sf-border bg-sf-canvas ${className}`}>
      <Aurora className="-z-10 opacity-50" />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_82%_0%,rgba(255,107,74,0.14),transparent_55%),radial-gradient(ellipse_at_10%_100%,rgba(16,185,129,0.08),transparent_45%)]"
      />
      <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div>
            <StarBorder innerClassName="text-sf-foreground">
              {Icon && <Icon className="h-3.5 w-3.5 text-sf-action" aria-hidden="true" />}
              {badge}
            </StarBorder>
            <h1 className="mt-4 text-3xl font-black leading-[1.04] tracking-[-0.03em] text-white sm:text-4xl lg:text-[2.75rem]">
              {title}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {subtitle}
            </p>
            {actions && <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div>}
          </div>

          <div className="min-w-0">
            {accent ?? (
              <div className={`relative rounded-[28px] p-2.5 ${GLASS}`}>
                <div className="relative overflow-hidden rounded-[18px] border border-white/[0.12]">
                  <CampusScene variant={accentVariant} className="h-44 w-full" scrim={false} />
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
                  {stats && stats.length > 0 && (
                    <div className="absolute inset-x-3 bottom-3 flex flex-wrap gap-2">
                      {stats.map((stat) => (
                        <span
                          key={stat.label}
                          className={`rounded-xl px-3 py-1.5 text-[11px] leading-tight ${GLASS}`}
                        >
                          <strong className="block text-base font-extrabold tabular-nums text-white">
                            {stat.value}
                          </strong>
                          <span className="text-slate-300">{stat.label}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
