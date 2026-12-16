'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FlaskConical, LogOut } from 'lucide-react';
import { dataService, isSandboxCookieActive } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/components/ui/ToastProvider';
import { PLAN_ORDER } from '@/lib/subscription';
import { translateTierLabel } from '@/lib/i18n';
import type { SubscriptionTier } from '@/types/database';

function getDemoTierExpiryIso(): string {
  return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
}

export function SandboxBanner() {
  const [active, setActive] = useState(false);
  const { user, subscriptionTier, refreshProfile } = useAuth();
  const { language } = useLanguage();
  const isId = language === 'id';
  const { notify } = useToast();

  useEffect(() => {
    setActive(isSandboxCookieActive());
  }, []);

  const exitSandbox = () => {
    document.cookie = 'sf_sandbox=; path=/; max-age=0; SameSite=Lax';
    window.location.href = '/';
  };

  const switchDemoTier = useCallback(
    async (nextTier: SubscriptionTier) => {
      if (!user || nextTier === subscriptionTier) return;
      await dataService.upsertProfile({
        id: user.id,
        subscription_tier: nextTier,
        subscription_expires_at: nextTier === 'free' ? null : getDemoTierExpiryIso(),
      });
      await refreshProfile();
      notify({
        title: isId
          ? `Beralih ke ${translateTierLabel(nextTier, language).toUpperCase()}`
          : `Switched to ${nextTier.toUpperCase()}`,
        description: isId
          ? 'Paket demo diperbarui untuk sesi sandbox kamu.'
          : 'Demo plan updated across your sandbox session.',
        tone: 'success',
      });
    },
    [isId, language, notify, refreshProfile, subscriptionTier, user]
  );

  if (!active) return null;

  return (
    <div className="sticky top-0 z-[120] border-b border-[var(--sf-action)]/30 bg-[var(--sf-rail)]/95 px-4 py-2 text-xs backdrop-blur-md">
      <div className="container mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
          <FlaskConical className="h-3.5 w-3.5 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
          <span>
            <strong>{isId ? 'Mode Demo Sandbox' : 'Sandbox Demo Mode'}</strong> —{' '}
            {isId
              ? 'data kampus simulasi (tanpa akun atau pembayaran asli).'
              : 'pre-seeded campus data (no real account or payment required).'}
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {user && (
            <div
              role="group"
              aria-label={isId ? 'Pengalih paket demo' : 'Demo plan switcher'}
              className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5 text-xs font-semibold"
            >
              {PLAN_ORDER.map((plan) => {
                const isCurrent = subscriptionTier === plan;
                return (
                  <button
                    key={plan}
                    type="button"
                    onClick={() => void switchDemoTier(plan)}
                    className={`rounded-md px-2 py-0.5 capitalize transition-colors ${
                      isCurrent
                        ? 'bg-[var(--sf-action-bg)] text-[var(--sf-foreground)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {translateTierLabel(plan, language)}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={exitSandbox}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            <LogOut className="h-3 w-3" aria-hidden="true" />
            {isId ? 'Keluar Sandbox' : 'Exit Sandbox'}
          </button>
        </div>
      </div>
    </div>
  );
}
