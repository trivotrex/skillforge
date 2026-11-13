'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import type { Profile } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { useSubscription } from '@/hooks/useSubscription';
import { InviteWorkmateModal } from '@/components/InviteWorkmateModal';
import { TalentCard } from '@/components/TalentCard';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { ROLE_FILTERS, matchesRoleFilter } from '@/lib/roleFilters';

type TalentSort = 'recommended' | 'overlap' | 'newest';

function overlapCount(profile: Profile, viewerSkills: string[]): number {
  return (profile.skill_tags ?? []).filter((skill) => viewerSkills.includes(skill)).length;
}

export default function TalentDirectoryPage() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const { isPlusOrHigher, openUpgradeModal } = useSubscription();
  const [talents, setTalents] = useState<Profile[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [campusFilter, setCampusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('All');
  const [availableOnly, setAvailableOnly] = useState(true);
  const [sortBy, setSortBy] = useState<TalentSort>('recommended');
  const [selectedCandidate, setSelectedCandidate] = useState<Profile | null>(null);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearchQuery(searchInput), 150);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    dataService
      .getTalentProfiles()
      .then((data) => {
        if (active) setTalents(data);
      })
      .catch((error) => console.error('Failed to load talent', error))
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const allTalents = useMemo(() => {
    if (!talents) return [];
    if (profile?.skill_tags?.length) {
      const exists = talents.some((item) => item.id === profile.id);
      if (!exists) return [profile, ...talents];
    }
    return talents;
  }, [profile, talents]);

  const viewerSkills = useMemo(() => profile?.skill_tags ?? [], [profile?.skill_tags]);
  const userUniversityId = profile?.university_id;

  const campusOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const talent of allTalents) {
      if (!talent.university_id) continue;
      counts.set(talent.university_id, (counts.get(talent.university_id) ?? 0) + 1);
    }
    return PRESEEDED_UNIVERSITIES
      .map((university) => ({ university, count: counts.get(university.id) ?? 0 }))
      .filter((option) => option.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [allTalents]);

  const filteredTalents = useMemo(() => {
    const filtered = allTalents.filter((talent) => {
      if (campusFilter === 'my-campus') {
        if (!userUniversityId || talent.university_id !== userUniversityId) return false;
      } else if (campusFilter !== 'all' && talent.university_id !== campusFilter) {
        return false;
      }

      if (availableOnly && talent.is_available_for_workmates === false) return false;

      if (roleFilter !== 'All' && !matchesRoleFilter(talent.skill_tags ?? [], roleFilter)) {
        return false;
      }

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matches =
          talent.full_name?.toLowerCase().includes(query) ||
          talent.major?.toLowerCase().includes(query) ||
          talent.skill_tags?.some((skill) => skill.toLowerCase().includes(query));
        if (!matches) return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      const proDiff =
        Number(b.subscription_tier === 'pro') - Number(a.subscription_tier === 'pro');

      if (sortBy === 'overlap') {
        const overlapDiff = overlapCount(b, viewerSkills) - overlapCount(a, viewerSkills);
        if (overlapDiff !== 0) return overlapDiff;
        return proDiff;
      }

      if (sortBy === 'newest') {
        return new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime();
      }

      if (proDiff !== 0) return proDiff;
      return new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime();
    });
  }, [allTalents, availableOnly, campusFilter, roleFilter, searchQuery, sortBy, userUniversityId, viewerSkills]);

  const proTalents = filteredTalents.filter((talent) => talent.subscription_tier === 'pro');
  const standardTalents = filteredTalents.filter((talent) => talent.subscription_tier !== 'pro');

  const activeFilterCount =
    Number(Boolean(searchInput.trim())) +
    Number(campusFilter !== 'all') +
    Number(roleFilter !== 'All') +
    Number(!availableOnly) +
    Number(sortBy !== 'recommended');

  const resetFilters = () => {
    setSearchInput('');
    setSearchQuery('');
    setCampusFilter('all');
    setRoleFilter('All');
    setAvailableOnly(true);
    setSortBy('recommended');
  };

  const handleOpenInvite = (candidate: Profile) => {
    if (!user) {
      router.push('/login');
      return;
    }
    if (!isPlusOrHigher) {
      openUpgradeModal({
        feature: 'Direct Invite to Squad',
        title: 'Invite workmates with Plus',
        description:
          'Plus (Rp 32.000/bulan) unlocks direct Invite to role on every talent card. Pick one of your open roles and send the invite.',
        recommendedTier: 'plus',
      });
      return;
    }
    setSelectedCandidate(candidate);
    setIsInviteModalOpen(true);
  };

  const handlePortfolioClick = (candidate: Profile) => {
    if (!isPlusOrHigher) {
      openUpgradeModal({
        feature: 'Portfolio & CV badges',
        title: 'See full portfolio links with Plus',
        description:
          'Plus (Rp 32.000/bulan) unlocks portfolio, GitHub, and CV links on student profiles.',
        recommendedTier: 'plus',
      });
      return;
    }
    if (candidate.portfolio_url) {
      window.open(candidate.portfolio_url, '_blank', 'noopener,noreferrer');
    }
  };

  const renderGrid = (items: Profile[]) => (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {items.map((talent) => (
        <TalentCard
          key={talent.id}
          profile={talent}
          viewerId={user?.id}
          isPlusOrHigher={isPlusOrHigher}
          onInvite={handleOpenInvite}
          onPortfolio={handlePortfolioClick}
        />
      ))}
    </div>
  );

  return (
    <div className="flex-1 bg-sf-canvas pb-16 text-sf-foreground">
      <div className="container mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-3 px-4 pb-4 pt-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Find workmates</h1>
          <p className="mt-1 text-xs text-sf-muted">
            {talents ? `${allTalents.length} verified students` : 'Loading students…'}
          </p>
        </div>
        <Link href="/projects/create" className="sf-btn-secondary h-9 text-xs">
          Post a project
        </Link>
      </div>

      <div
        className="sticky z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] py-3 backdrop-blur-xl transition-[top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ top: 'var(--navbar-offset, 64px)' }}
      >
        <div className="container mx-auto max-w-6xl px-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[210px] flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sf-quiet" aria-hidden="true" />
              <input
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search students, majors, or skills"
                aria-label="Search students"
                className="h-10 w-full rounded-xl border border-sf-border bg-sf-surface py-2 pl-9 pr-3 text-sm text-sf-foreground placeholder:text-sf-quiet focus:border-[#FF5E3A] focus:outline-none"
              />
            </div>

            <select
              value={campusFilter}
              onChange={(event) => setCampusFilter(event.target.value)}
              aria-label="Filter by campus"
              className="h-10 rounded-xl border border-sf-border bg-sf-surface px-3 text-xs font-medium text-sf-foreground"
            >
              <option value="all">All campuses</option>
              {userUniversityId && <option value="my-campus">My campus</option>}
              {campusOptions.map(({ university, count }) => (
                <option key={university.id} value={university.id}>
                  {university.short_name} ({count})
                </option>
              ))}
            </select>

            <button
              type="button"
              aria-pressed={availableOnly}
              onClick={() => setAvailableOnly((value) => !value)}
              className={`h-10 rounded-xl border px-3 text-xs font-medium transition-colors ${
                availableOnly
                  ? 'border-sf-emerald/35 bg-sf-emerald/10 text-sf-emerald-soft'
                  : 'border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
              }`}
            >
              Available only
            </button>

            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as TalentSort)}
              aria-label="Sort students"
              className="h-10 rounded-xl border border-sf-border bg-sf-surface px-3 text-xs font-medium text-sf-foreground"
            >
              <option value="recommended">Recommended</option>
              <option value="overlap">Best skill overlap</option>
              <option value="newest">Newest</option>
            </select>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {ROLE_FILTERS.map((filter) => (
              <button
                key={filter.label}
                type="button"
                aria-pressed={roleFilter === filter.label}
                onClick={() => setRoleFilter(filter.label)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium tracking-tight transition-colors ${
                  roleFilter === filter.label
                    ? 'border-sf-action/40 bg-sf-action/10 text-sf-foreground'
                    : 'border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
                }`}
              >
                {filter.label}
              </button>
            ))}

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-sf-muted hover:text-sf-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Reset ({activeFilterCount})
              </button>
            )}
          </div>
        </div>
      </div>

      <main className="container mx-auto max-w-6xl px-4 py-6">
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div key={item} className="h-56 animate-pulse rounded-2xl border border-sf-border bg-sf-surface" />
            ))}
          </div>
        ) : filteredTalents.length === 0 ? (
          <div className="rounded-2xl border border-sf-border bg-sf-surface p-10 text-center">
            <h2 className="text-base font-bold text-sf-foreground">No students match these filters</h2>
            <p className="mt-1 text-sm text-sf-muted">Reset the filters or search a different skill.</p>
            <button type="button" onClick={resetFilters} className="sf-btn-secondary mt-5 h-9 text-xs">
              Reset filters
            </button>
          </div>
        ) : (
          <>
            {proTalents.length > 0 && (
              <section className="mb-8">
                <div className="mb-3 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-amber-300">Featured Pro Builders</h2>
                </div>
                {renderGrid(proTalents)}
              </section>
            )}

            {standardTalents.length > 0 && (
              <section>
                {proTalents.length > 0 && (
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-sf-muted">All students</h2>
                    <span className="text-xs text-sf-quiet">{standardTalents.length}</span>
                  </div>
                )}
                {renderGrid(standardTalents)}
              </section>
            )}
          </>
        )}
      </main>

      <InviteWorkmateModal
        candidate={selectedCandidate}
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
      />
    </div>
  );
}
