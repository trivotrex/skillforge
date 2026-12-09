'use client';

import React from 'react';
import type { SubscriptionTier } from '@/types/database';
import { useLanguage } from '@/context/LanguageContext';
import { translateTierBadgeLabel } from '@/lib/i18n';

interface TierBadgeProps {
  tier: SubscriptionTier;
  variant?: 'pill' | 'compact';
  /** Show the neutral Free badge too (hidden by default in dense cards). */
  showFree?: boolean;
  /** Talent directory wording for Pro students. */
  proAsBuilder?: boolean;
  className?: string;
}

export function TierBadge({
  tier,
  variant = 'pill',
  showFree = false,
  proAsBuilder = false,
  className = '',
}: TierBadgeProps) {
  const { language, isId } = useLanguage();
  if (tier === 'free' && !showFree) return null;

  const size =
    variant === 'compact'
      ? 'px-1.5 py-0.5 text-[10px]'
      : 'px-2 py-0.5 text-xs';

  if (tier === 'pro') {
    return (
      <span
        title={
          isId
            ? 'Anggota Pro — visibilitas prioritas di seluruh SkillForge'
            : 'Pro member — priority visibility across SkillForge'
        }
        className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--sf-gold)]/40 bg-[var(--sf-gold)]/12 font-medium tracking-tight text-[var(--sf-gold)] ${size} ${className}`}
      >
        {translateTierBadgeLabel('pro', language, proAsBuilder)}
      </span>
    );
  }

  if (tier === 'plus') {
    return (
      <span
        title={
          isId
            ? 'Anggota Plus — akses builder penuh'
            : 'Plus member — full builder access'
        }
        className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--sf-action)]/30 bg-[var(--sf-action)]/10 font-medium tracking-tight text-[var(--sf-action)] ${size} ${className}`}
      >
        {translateTierBadgeLabel('plus', language)}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-sf-border bg-sf-raised font-medium tracking-tight text-sf-muted ${size} ${className}`}
    >
      {translateTierBadgeLabel('free', language)}
    </span>
  );
}
