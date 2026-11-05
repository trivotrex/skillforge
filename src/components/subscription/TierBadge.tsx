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
      ? 'px-1.5 py-0.5 text-[9px]'
      : 'px-2 py-0.5 text-[10px]';

  if (tier === 'pro') {
    return (
      <span
        title="Pro member — priority visibility across SkillForge"
        className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-sf-gold/55 bg-sf-gold/15 font-bold tracking-tight text-sf-gold shadow-[0_0_18px_-8px_rgba(245,158,11,0.7)] ${size} ${className}`}
      >
        {tierBadgeLabel('pro', proAsBuilder)}
      </span>
    );
  }

  if (tier === 'plus') {
    return (
      <span
        title="Plus member — full builder access"
        className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-sf-emerald/40 bg-sf-emerald/10 font-bold tracking-tight text-sf-emerald-soft ${size} ${className}`}
      >
        {tierBadgeLabel('plus')}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-sf-border bg-sf-raised font-semibold text-sf-muted ${size} ${className}`}
    >
      Free
    </span>
  );
}
