'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import {
  getPartnerBannerForPlacement,
  type PartnerBannerPlacement,
} from '@/lib/partnerBanners';

interface CampusPartnerBannerProps {
  placement: PartnerBannerPlacement;
  variant?: 'strip' | 'feed-card';
  className?: string;
}

function getStorageKey(bannerId: string): string {
  return `sf_partner_dismissed:${bannerId}`;
}

/**
 * Understated Warm Campus Press editorial partner / sponsor unit.
 * Designed to blend cleanly with the paper/charcoal surface ramp:
 * quiet hairline border, muted mono disclosure label, zero loud display-ad styling.
 */
export function CampusPartnerBanner({
  placement,
  variant = 'strip',
  className = '',
}: CampusPartnerBannerProps) {
  const { isId } = useLanguage();
  const banner = getPartnerBannerForPlacement(placement);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!banner || typeof window === 'undefined') return;
    try {
      if (window.sessionStorage.getItem(getStorageKey(banner.id)) === '1') {
        setDismissed(true);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, [banner]);

  if (!banner || dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(getStorageKey(banner.id), '1');
    } catch {
      // Ignore storage errors
    }
  };

  const sponsor = isId ? banner.sponsorId : banner.sponsorEn;
  const headline = isId ? banner.headlineId : banner.headlineEn;
  const body = isId ? banner.bodyId : banner.bodyEn;
  const ctaLabel = isId ? banner.ctaLabelId : banner.ctaLabelEn;
  const meta = isId ? banner.metaId : banner.metaEn;

  const ctaContent = (
    <>
      <span>{ctaLabel}</span>
      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    </>
  );

  if (variant === 'feed-card') {
    return (
      <aside
        aria-label={isId ? 'Catatan mitra kampus' : 'Campus partner note'}
        className={`flex h-full flex-col justify-between rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] p-5 transition-colors hover:border-[var(--sf-border-strong)] ${className}`}
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded border border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)] font-mono text-[10px] font-semibold text-[var(--sf-text-muted)]">
                {banner.monogram}
              </span>
              <span className="font-mono text-[11px] text-[var(--sf-text-quiet)]">
                {sponsor}
              </span>
              {meta && (
                <span className="hidden font-mono text-[11px] text-[var(--sf-text-quiet)] sm:inline">
                  · {meta}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={isId ? 'Tutup catatan mitra' : 'Dismiss partner note'}
              className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--sf-text-quiet)] transition-colors hover:text-[var(--sf-foreground)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div>
            <h3 className="text-base font-semibold leading-snug text-[var(--sf-foreground)]">
              {headline}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--sf-text-muted)]">
              {body}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--sf-border)] pt-3.5">
          <span className="font-mono text-[11px] text-[var(--sf-text-quiet)]">
            {isId ? 'Slot sponsor editorial' : 'Editorial partner slot'}
          </span>
          {banner.external ? (
            <a
              href={banner.href}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sf-action)] transition-colors hover:underline"
            >
              {ctaContent}
            </a>
          ) : (
            <Link
              href={banner.href}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sf-action)] transition-colors hover:underline"
            >
              {ctaContent}
            </Link>
          )}
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label={isId ? 'Catatan mitra kampus' : 'Campus partner note'}
      className={`rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface)] px-4 py-3 ${className}`}
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-start gap-3 sm:items-center">
          <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)] font-mono text-[10px] font-semibold text-[var(--sf-text-muted)] sm:mt-0">
            {banner.monogram}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-mono text-[11px] text-[var(--sf-text-quiet)]">
                {sponsor}
              </span>
              <span className="text-xs font-semibold text-[var(--sf-foreground)]">
                {headline}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[var(--sf-text-muted)]">
              {body}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2">
          {banner.external ? (
            <a
              href={banner.href}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)] px-3 text-xs font-medium text-[var(--sf-foreground)] transition-colors hover:border-[var(--sf-action)] hover:text-[var(--sf-action)]"
            >
              {ctaContent}
            </a>
          ) : (
            <Link
              href={banner.href}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)] px-3 text-xs font-medium text-[var(--sf-foreground)] transition-colors hover:border-[var(--sf-action)] hover:text-[var(--sf-action)]"
            >
              {ctaContent}
            </Link>
          )}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={isId ? 'Tutup catatan mitra' : 'Dismiss partner note'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--sf-text-quiet)] transition-colors hover:text-[var(--sf-foreground)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
