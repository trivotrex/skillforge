'use client';

import React from 'react';
import Link from 'next/link';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import type { Profile } from '@/types/database';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { TierBadge } from '@/components/subscription/TierBadge';
import { CampusStamp } from '@/components/ui/CampusStamp';
import { ProfileAvatar, ProfileBanner } from '@/components/profile/ProfileMedia';
import { BlurFade } from '@/components/ui/magic-primitives';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { useLanguage } from '@/context/LanguageContext';

interface TalentCardProps {
  profile: Profile;
  viewerId?: string;
  isPlusOrHigher: boolean;
  onInvite: (profile: Profile) => void;
  onPortfolio: (profile: Profile) => void;
}

function avatarRing(tier: Profile['subscription_tier']): string {
  if (tier === 'pro') return 'ring-2 ring-amber-400 ring-offset-2 ring-offset-sf-surface';
  if (tier === 'plus') return 'ring-1 ring-[#FF5E3A]/60 ring-offset-2 ring-offset-sf-surface';
  return '';
}

export function TalentCard({
  profile,
  viewerId,
  isPlusOrHigher,
  onInvite,
  onPortfolio,
}: TalentCardProps) {
  const { isId } = useLanguage();
  const tier = profile.subscription_tier ?? 'free';
  const pro = tier === 'pro';
  const university =
    profile.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === profile.university_id);
  const skills = profile.skill_tags ?? [];
  const isViewer = viewerId === profile.id;

  return (
    <BlurFade className="h-full min-w-0">
    <SpotlightCard
      className={`flex h-full min-w-0 max-w-full flex-col overflow-hidden rounded-2xl border sf-card-hover ${
        pro ? 'sf-pro-card' : 'border-sf-border bg-sf-surface'
      }`}
    >
      {profile.banner_url && (
        <div className="aspect-[16/5] w-full shrink-0 overflow-hidden">
          <ProfileBanner url={profile.banner_url} className="h-full w-full" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <Link
          href={`/profile/${profile.id}`}
          aria-label={isId ? `Lihat profil ${profile.full_name}` : `View ${profile.full_name}'s profile`}
          className={`shrink-0 rounded-2xl transition-opacity hover:opacity-90 ${avatarRing(tier)}`}
        >
          <ProfileAvatar
            url={profile.avatar_url}
            name={profile.full_name}
            size={48}
            className="rounded-2xl"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/profile/${profile.id}`}
              className="min-w-0 truncate text-base font-bold tracking-tight text-sf-foreground transition-colors hover:text-[var(--sf-action)]"
            >
              {profile.full_name}
            </Link>
            <TierBadge tier={tier} proAsBuilder />
            {isViewer && (
              <span className="rounded-full border border-sf-border bg-sf-raised px-1.5 py-0.5 text-[10px] font-medium text-sf-muted">
                {isId ? 'Kamu' : 'You'}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-sf-muted">
            {profile.major || (isId ? 'Mahasiswa S1' : 'Undergraduate')}
            {profile.cohort_year ? (isId ? ` · Angkatan ${profile.cohort_year}` : ` · Class of ${profile.cohort_year}`) : ''}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
            <CampusStamp code={university?.short_name} />
            {profile.trust_score != null && (profile.vouch_count ?? 0) > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--sf-emerald-soft)]">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {profile.trust_score}% ({profile.vouch_count})
              </span>
            ) : (
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                {isId ? 'Builder baru' : 'New builder'}
              </span>
            )}
            {profile.is_available_for_workmates !== false && (
              <span className="font-medium text-sf-emerald-soft">
                {isId ? 'Tersedia' : 'Available'}
              </span>
            )}
          </div>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-sf-muted">
        {profile.bio || (isId ? 'Builder kampus terverifikasi.' : 'Verified campus builder.')}
      </p>

      <div className="mt-3 flex items-center gap-1.5 overflow-hidden">
        {skills.slice(0, 3).map((skill) => (
          <span
            key={skill}
            title={skill}
            className="max-w-[118px] shrink-0 truncate rounded-md border border-sf-border bg-sf-inset px-2 py-1 text-xs font-medium text-sf-muted sm:max-w-[140px] sm:py-0.5"
          >
            {skill}
          </span>
        ))}
        {skills.length > 3 && (
          <span className="shrink-0 rounded-md border border-sf-border/60 bg-sf-raised px-2 py-1 text-xs font-semibold tabular-nums text-sf-quiet sm:border-transparent sm:bg-transparent sm:py-0.5">
            +{skills.length - 3}
          </span>
        )}
      </div>

      <div
        className={`mt-auto pt-4 sm:pt-5 ${
          profile.portfolio_url || profile.github_url || profile.cv_url
            ? 'grid grid-cols-2 items-center gap-2.5 sm:flex sm:justify-between sm:gap-3'
            : 'flex items-center justify-end gap-3'
        }`}
      >
        {(profile.portfolio_url || profile.github_url || profile.cv_url) && (
          <button
            type="button"
            onClick={() => onPortfolio(profile)}
            className="sf-btn-secondary h-11 w-full text-xs sm:h-9 sm:w-auto sm:border-0 sm:bg-transparent sm:px-0 sm:text-sf-muted sm:hover:bg-transparent sm:hover:text-sf-foreground"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {profile.portfolio_url ? (isId ? 'Portofolio' : 'Portfolio') : profile.github_url ? 'GitHub' : 'CV'}
            </span>
          </button>
        )}

        {isViewer ? (
          <Link href="/profile" className="sf-btn-secondary h-11 w-full text-xs sm:h-9 sm:w-auto">
            {isId ? 'Profil kamu' : 'Your profile'}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => onInvite(profile)}
            className={`h-11 w-full whitespace-nowrap px-3.5 text-xs sm:h-9 sm:w-auto ${
              isPlusOrHigher ? 'sf-btn-primary' : 'sf-btn-secondary'
            }`}
          >
            {isPlusOrHigher
              ? isId
                ? 'Undang ke peran'
                : 'Invite to role'
              : isId
                ? 'Undang · Plus'
                : 'Invite · Plus'}
          </button>
        )}
      </div>
      </div>
    </SpotlightCard>
    </BlurFade>
  );
}
