'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useSubscription } from '@/hooks/useSubscription';
import { getLocalizedPricingItem } from '@/lib/i18n';
import { useTopBannerSlot } from '@/components/banners/TopBannerGate';

const DISMISS_STORAGE_KEY = 'sf_dismissed_launch_promo_v1';

export function LaunchPromoBar() {
  const pathname = usePathname();
  const { language, isId } = useLanguage();
  const { tier, isAdmin } = useSubscription();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      const wasDismissed = window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === '1';
      setDismissed(wasDismissed);
    } catch {
      setDismissed(false);
    }
  }, []);

  const routeExcluded =
    pathname?.startsWith('/pricing') ||
    pathname?.startsWith('/login') ||
    pathname?.startsWith('/onboarding') ||
    pathname?.startsWith('/admin');
  const eligible = !dismissed && !isAdmin && tier !== 'pro' && !routeExcluded;
  const ownsSlot = useTopBannerSlot('launch-promo', eligible);

  if (!eligible || !ownsSlot) return null;

  const plusCatalog = getLocalizedPricingItem('plus', language);
  const proCatalog = getLocalizedPricingItem('pro', language);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage failures
    }
  };

  return (
    <div
      role="region"
      aria-label={isId ? 'Promo peluncuran SkillForge' : 'SkillForge launch promotion'}
      className="border-b border-[var(--sf-action)]/20 bg-[var(--sf-action-bg)]/[0.07] px-4 py-2 text-xs text-[var(--text-primary)]"
    >
      <div className="container mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--sf-action)]/35 bg-[var(--sf-action-bg)]/12 px-2 py-0.5 text-xs font-semibold text-[var(--sf-action)]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {isId ? 'Promo · Hemat hingga 68%' : 'Promo · Save up to 68%'}
          </span>
          <span className="text-[var(--text-secondary)]">
            {isId ? (
              <>
                <strong className="font-semibold text-[var(--text-primary)]">
                  Plus {plusCatalog.priceLabel}
                </strong>{' '}
                &amp;{' '}
                <strong className="font-semibold text-[var(--text-primary)]">
                  Pro {proCatalog.priceLabel}
                </strong>
                /bln · Sekali bayar QRIS, gratis selamanya untuk fitur inti.
              </>
            ) : (
              <>
                <strong className="font-semibold text-[var(--text-primary)]">
                  Plus {plusCatalog.priceLabel}
                </strong>{' '}
                &amp;{' '}
                <strong className="font-semibold text-[var(--text-primary)]">
                  Pro {proCatalog.priceLabel}
                </strong>
                /mo · One-time QRIS, core features free forever.
              </>
            )}
          </span>
          <Link
            href="/pricing"
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-[var(--sf-action)] hover:underline"
          >
            {isId ? 'Lihat promo' : 'View promo'}
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label={isId ? 'Tutup info promo' : 'Dismiss promotion banner'}
          className="shrink-0 rounded-md p-1 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
