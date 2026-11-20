'use client';

import { useAuth } from '@/context/AuthContext';
import { useSubscriptionPrompt } from '@/components/subscription/SubscriptionContext';
import {
  TIER_LIMITS,
  TIER_META,
  isTierAtLeast,
  normalizeTier,
} from '@/lib/subscription';

/**
 * Single source of truth for tier-gated UI.
 */
export function useSubscription() {
  const { profile, subscriptionTier } = useAuth();
  const { openUpgradeModal } = useSubscriptionPrompt();
  const tier = normalizeTier(subscriptionTier ?? profile?.subscription_tier);

  return {
    tier,
    isPlusOrHigher: isTierAtLeast(tier, 'plus'),
    isPro: tier === 'pro',
    usageLimits: TIER_LIMITS[tier],
    tierMeta: TIER_META[tier],
    openUpgradeModal,
  };
}
