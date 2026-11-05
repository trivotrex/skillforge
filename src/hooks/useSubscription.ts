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
 * Single source of truth for tier-gated UI. Reads the optimistic AuthContext
 * tier so demo switches apply everywhere instantly.
 */
export function useSubscription() {
  const { profile, subscriptionTier, upgradeSubscription } = useAuth();
  const { openUpgradeModal } = useSubscriptionPrompt();
  const tier = normalizeTier(subscriptionTier ?? profile?.subscription_tier);

  return {
    tier,
    isPlusOrHigher: isTierAtLeast(tier, 'plus'),
    isPro: tier === 'pro',
    upgradeTier: upgradeSubscription,
    usageLimits: TIER_LIMITS[tier],
    tierMeta: TIER_META[tier],
    openUpgradeModal,
  };
}
