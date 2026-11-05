import type {
  Application,
  Profile,
  Project,
  SubscriptionTier,
} from '@/types/database';

export const PLAN_ORDER: SubscriptionTier[] = ['free', 'plus', 'pro'];

export const subscriptionStorageKeyFor = (userId: string) =>
  `skillforge_subscription_tier_${userId}`;

export const TIER_ORDER: Record<SubscriptionTier, number> = {
  free: 0,
  plus: 1,
  pro: 2,
};

export function isTierAtLeast(tier: SubscriptionTier, required: SubscriptionTier): boolean {
  return TIER_ORDER[tier] >= TIER_ORDER[required];
}

export function normalizeTier(value: unknown): SubscriptionTier {
  return value === 'plus' || value === 'pro' ? value : 'free';
}

export interface TierMeta {
  id: SubscriptionTier;
  name: string;
  price: number;
  priceLabel: string;
  tagline: string;
  shortLabel: string;
  badge: string;
}

export const TIER_META: Record<SubscriptionTier, TierMeta> = {
  free: {
    id: 'free',
    name: 'Campus Explorer',
    price: 0,
    priceLabel: '$0',
    tagline: 'Browse every campus, project, and student on SkillForge.',
    shortLabel: 'Free',
    badge: 'Free',
  },
  plus: {
    id: 'plus',
    name: 'Full Builder Access',
    price: 2,
    priceLabel: '$2',
    tagline: 'Apply without limits, see the full skill-gap story, and invite workmates.',
    shortLabel: 'Plus',
    badge: '✦ Plus Member',
  },
  pro: {
    id: 'pro',
    name: 'Maximum Reach & Priority Match',
    price: 5,
    priceLabel: '$5',
    tagline: 'Put your projects and applications at the top of every campus feed.',
    shortLabel: 'Pro',
    badge: '⚡ Pro',
  },
};

export interface TierLimits {
  /** Active (Pending + Shortlisted) applications before an upgrade is needed. */
  activeApplications: number;
  activeProjects: number;
  rolesPerProject: number;
  talentInvites: number;
  detailedSkillGap: boolean;
  portfolioBadges: boolean;
  priorityPlacement: boolean;
}

export const TIER_LIMITS: Record<SubscriptionTier, TierLimits> = {
  free: {
    activeApplications: 2,
    activeProjects: 1,
    rolesPerProject: 2,
    talentInvites: 0,
    detailedSkillGap: false,
    portfolioBadges: false,
    priorityPlacement: false,
  },
  plus: {
    activeApplications: Number.POSITIVE_INFINITY,
    activeProjects: 5,
    rolesPerProject: Number.POSITIVE_INFINITY,
    talentInvites: Number.POSITIVE_INFINITY,
    detailedSkillGap: true,
    portfolioBadges: true,
    priorityPlacement: false,
  },
  pro: {
    activeApplications: Number.POSITIVE_INFINITY,
    activeProjects: Number.POSITIVE_INFINITY,
    rolesPerProject: Number.POSITIVE_INFINITY,
    talentInvites: Number.POSITIVE_INFINITY,
    detailedSkillGap: true,
    portfolioBadges: true,
    priorityPlacement: true,
  },
};

export function tierLabel(tier: SubscriptionTier): string {
  if (tier === 'pro') return '⚡ Pro';
  if (tier === 'plus') return '✦ Plus';
  return 'Free';
}

export function tierBadgeLabel(tier: SubscriptionTier, proAsBuilder = false): string {
  if (tier === 'pro') return proAsBuilder ? '🚀 Pro Builder' : '⚡ Pro';
  if (tier === 'plus') return '✦ Plus Member';
  return 'Free';
}

/** A project is Pro-surfaced if it was boosted or belongs to a Pro owner. */
export function isProjectPro(project: Pick<Project, 'is_pro_highlighted' | 'owner_tier'>): boolean {
  return Boolean(project.is_pro_highlighted || project.owner_tier === 'pro');
}

type ApplicationTierSource = Pick<Application, 'applicant_tier'> & {
  applicant?: Pick<Profile, 'subscription_tier'> | null;
};

export function applicationTier(application: ApplicationTierSource): SubscriptionTier {
  return normalizeTier(application.applicant_tier ?? application.applicant?.subscription_tier);
}

export function isApplicationPro(application: ApplicationTierSource): boolean {
  return applicationTier(application) === 'pro';
}
