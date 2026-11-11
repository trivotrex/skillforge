'use client';

import React from 'react';
import Link from 'next/link';
import { ExternalLink, Lock } from 'lucide-react';
import type { Profile } from '@/types/database';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { TierBadge } from '@/components/subscription/TierBadge';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';

interface TalentCardProps {
  profile: Profile;
  viewerId?: string;
  isPlusOrHigher: boolean;
  onInvite: (profile: Profile) => void;
  onPortfolio: (profile: Profile) => void;
}

function avatarRing(tier: Profile['subscription_tier']): string {
  if (tier === 'pro') return 'ring-2 ring-amber-400 ring-offset-2 ring-offset-sf-surface';
  if (tier === 'plus') return 'ring-1 ring-[#FF6B4A]/60 ring-offset-2 ring-offset-sf-surface';
  return '';
}

export function TalentCard({
  profile,
  viewerId,
  isPlusOrHigher,
  onInvite,
  onPortfolio,
}: TalentCardProps) {
  const tier = profile.subscription_tier ?? 'free';
  const pro = tier === 'pro';
  const university =
    profile.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === profile.university_id);
  const skills = profile.skill_tags ?? [];
  const isViewer = viewerId === profile.id;

  return (
    <SpotlightCard
      className={`flex h-full flex-col rounded-2xl border p-5 sf-card-hover ${
        pro ? 'sf-pro-card' : 'border-sf-border bg-sf-surface'
      }`}
    >
      <div className="flex items-start gap-3">
        <span className={`shrink-0 rounded-full ${avatarRing(tier)}`}>
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatar_url}
              alt=""
              loading="lazy"
              className="h-12 w-12 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sf-raised text-base font-bold text-sf-foreground">
              {profile.full_name?.charAt(0) || 'S'}
            </span>
          )}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-bold tracking-tight text-sf-foreground">
              {profile.full_name}
            </h3>
            <TierBadge tier={tier} proAsBuilder />
            {isViewer && (
              <span className="rounded-full border border-sf-border bg-sf-raised px-1.5 py-0.5 text-[10px] font-medium text-sf-muted">
                You
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-sf-muted">
            {profile.major || 'Undergraduate'}
            {profile.cohort_year ? ` · Class of ${profile.cohort_year}` : ''}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-md border border-sf-border bg-sf-inset px-2 py-0.5 font-medium text-sf-muted">
              {university?.short_name ?? 'Campus'}
            </span>
            {profile.is_available_for_workmates !== false && (
              <span className="inline-flex items-center gap-1 font-medium text-sf-emerald-soft">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                Available
              </span>
            )}
          </div>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-sf-muted">
        {profile.bio || 'Verified campus builder.'}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {skills.slice(0, 3).map((skill) => (
          <span
            key={skill}
            className="rounded-md border border-sf-border bg-sf-inset px-2 py-0.5 text-xs font-medium text-sf-muted"
          >
            {skill}
          </span>
        ))}
        {skills.length > 3 && (
          <span className="rounded-md px-2 py-0.5 text-xs font-medium text-sf-quiet">
            +{skills.length - 3}
          </span>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-sf-border pt-4">
        {profile.portfolio_url ? (
          <button
            type="button"
            onClick={() => onPortfolio(profile)}
            className="inline-flex items-center gap-1 text-xs font-medium text-sf-muted transition-colors hover:text-sf-foreground"
          >
            {isPlusOrHigher ? (
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Portfolio
          </button>
        ) : (
          <span />
        )}

        {isViewer ? (
          <Link href="/profile" className="sf-btn-secondary h-9 text-xs">
            Your profile
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => onInvite(profile)}
            className={`h-9 text-xs ${isPlusOrHigher ? 'sf-btn-primary' : 'sf-btn-secondary'}`}
          >
            {isPlusOrHigher ? 'Invite to role' : 'Invite · Plus'}
          </button>
        )}
      </div>
    </SpotlightCard>
  );
}
