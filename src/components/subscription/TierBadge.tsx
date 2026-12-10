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

  const isPill = variant === 'pill';
  const baseClasses = isPill
    ? 'inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-[var(--border-subtle)] bg-transparent px-1.5 py-0.5 font-mono text-[11px] font-medium tracking-tight'
    : 'inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-medium tracking-tight';

  if (tier === 'pro') {
    return (
      <span
        title="Pro member — priority visibility across SkillForge"
        className={`${baseClasses} text-[var(--sf-gold)] ${className}`}
      >
        {tierBadgeLabel('pro', proAsBuilder)}
      </span>
    );
  }

  if (tier === 'plus') {
    return (
      <span
        title="Plus member — full builder access"
        className={`${baseClasses} text-[var(--sf-action)] ${className}`}
      >
        {tierBadgeLabel('plus')}
      </span>
    );
  }

  return (
    <span className={`${baseClasses} text-[var(--text-muted)] ${className}`}>
      {tierBadgeLabel('free')}
    </span>
  );
}
