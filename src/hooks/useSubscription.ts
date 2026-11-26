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
 * Admin accounts automatically receive complimentary Pro tier with unlimited access.
 */
export function useSubscription() {
  const { profile, subscriptionTier, isAdmin } = useAuth();
  const { openUpgradeModal } = useSubscriptionPrompt();
  const tier = isAdmin ? 'pro' : normalizeTier(subscriptionTier ?? profile?.subscription_tier);

  return {
    tier,
    isAdmin,
    isPlusOrHigher: isAdmin || isTierAtLeast(tier, 'plus'),
    isPro: isAdmin || tier === 'pro',
    usageLimits: TIER_LIMITS[tier],
    tierMeta: TIER_META[tier],
    openUpgradeModal,
  };
}
