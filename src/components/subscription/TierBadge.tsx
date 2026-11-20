'use client';

import React from 'react';
import type { SubscriptionTier } from '@/types/database';
import { tierBadgeLabel } from '@/lib/subscription';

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
  if (tier === 'free' && !showFree) return null;

  const size =
    variant === 'compact'
      ? 'px-1.5 py-0.5 text-[10px]'
      : 'px-2 py-0.5 text-xs';

  if (tier === 'pro') {
    return (
      <span
        title="Pro member — priority visibility across SkillForge"
        className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--sf-gold)]/40 bg-[var(--sf-gold)]/12 font-medium tracking-tight text-[var(--sf-gold)] ${size} ${className}`}
      >
        {tierBadgeLabel('pro', proAsBuilder)}
      </span>
    );
  }

  if (tier === 'plus') {
    return (
      <span
        title="Plus member — full builder access"
        className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--sf-action)]/30 bg-[var(--sf-action)]/10 font-medium tracking-tight text-[var(--sf-action)] ${size} ${className}`}
      >
        {tierBadgeLabel('plus')}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-sf-border bg-sf-raised font-medium tracking-tight text-sf-muted ${size} ${className}`}
    >
      {tierBadgeLabel('free')}
    </span>
  );
}
