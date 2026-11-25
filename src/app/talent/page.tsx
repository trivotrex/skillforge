'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { X } from 'lucide-react';
import type { Profile } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { useSubscription } from '@/hooks/useSubscription';
import { InviteWorkmateModal } from '@/components/InviteWorkmateModal';
import { TalentCard } from '@/components/TalentCard';
import { CommandSearchBar } from '@/components/ui/designeer-controls';
import { NumberTicker } from '@/components/ui/magic-primitives';
import { TalentCardSkeleton } from '@/components/ui/skeletons';
import { CustomSelect, SearchableSelect, type SelectOption } from '@/components/ui/CustomSelect';
import { SkillCombobox } from '@/components/ui/SkillCombobox';
import { TactileCheckPill } from '@/components/ui/uiverse-micro';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { ROLE_FILTERS, matchesRoleFilter } from '@/lib/roleFilters';

type TalentSort = 'recommended' | 'overlap' | 'newest';

const TALENT_SORT_OPTIONS: SelectOption[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'overlap', label: 'Best skill overlap' },
  { value: 'newest', label: 'Newest' },
];

function normalizeSkillToken(value: string): string {
  return value.toLowerCase().trim().replace(/[.\s_-]/g, '');
}

function overlapCount(profile: Profile, viewerSkills: string[]): number {
  return (profile.skill_tags ?? []).filter((skill) => viewerSkills.includes(skill)).length;
}

function TalentDirectoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const campusParam = searchParams.get('campus');
  const roleParam = searchParams.get('role');

  const { user, profile } = useAuth();
  const { isPlusOrHigher, openUpgradeModal } = useSubscription();
  const [talents, setTalents] = useState<Profile[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [campusFilter, setCampusFilter] = useState(() => campusParam || 'all');
  const [roleFilter, setRoleFilter] = useState(() =>
    roleParam && ROLE_FILTERS.some((f) => f.label === roleParam) ? roleParam : 'All'
  );
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [availableOnly, setAvailableOnly] = useState(true);
  const [sortBy, setSortBy] = useState<TalentSort>('recommended');
  const [selectedCandidate, setSelectedCandidate] = useState<Profile | null>(null);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  useEffect(() => {
    if (campusParam) setCampusFilter(campusParam);
  }, [campusParam]);

  useEffect(() => {
    if (roleParam && ROLE_FILTERS.some((f) => f.label === roleParam)) {
      setRoleFilter(roleParam);
    }
  }, [roleParam]);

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

  const campusSelectOptions = useMemo<SelectOption[]>(
    () => [
      { value: 'all', label: 'All campuses' },
      ...(userUniversityId ? [{ value: 'my-campus', label: 'My campus' }] : []),
      ...campusOptions.map(({ university, count }) => ({
        value: university.id,
        label: `${university.short_name} (${count})`,
      })),
    ],
    [campusOptions, userUniversityId]
  );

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

      if (selectedSkills.length > 0) {
        const tags = talent.skill_tags ?? [];
        const matchesAllSelected = selectedSkills.every((sel) => {
          const q = sel.trim().toLowerCase();
          if (!q) return true;
          const normQ = normalizeSkillToken(sel);
          return tags.some((t) => {
            const tl = t.toLowerCase();
            return tl === q || tl.includes(q) || normalizeSkillToken(t) === normQ;
          });
        });
        if (!matchesAllSelected) return false;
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
  }, [allTalents, availableOnly, campusFilter, roleFilter, searchQuery, selectedSkills, sortBy, userUniversityId, viewerSkills]);

  const proTalents = filteredTalents.filter((talent) => talent.subscription_tier === 'pro');
  const standardTalents = filteredTalents.filter((talent) => talent.subscription_tier !== 'pro');
  const availableCount = allTalents.filter(
    (talent) => talent.is_available_for_workmates !== false
  ).length;

  const activeFilterCount =
    Number(Boolean(searchInput.trim())) +
    Number(campusFilter !== 'all') +
    Number(roleFilter !== 'All') +
    Number(selectedSkills.length > 0) +
    Number(!availableOnly) +
    Number(sortBy !== 'recommended');

  const resetFilters = () => {
    setSearchInput('');
    setSearchQuery('');
    setCampusFilter('all');
    setRoleFilter('All');
    setSelectedSkills([]);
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
          'Plus (Rp 15.000/mo) unlocks direct Invite to role on every talent card. Pick one of your open roles and send the invite.',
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
          'Plus (Rp 15.000/mo) unlocks portfolio, GitHub, and CV links on student profiles.',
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
      <section className="relative isolate overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 68% 90% at 88% 10%, color-mix(in srgb, var(--sf-emerald) 11%, transparent), transparent 68%), radial-gradient(color-mix(in srgb, var(--text-primary) 9%, transparent) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 24px 24px',
          }}
        />
        <div className="relative z-10 container mx-auto max-w-7xl px-4 pb-7 pt-8 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--sf-emerald)]" aria-hidden="true" />
                <span>Verified student network</span>
              </div>
              <h1 className="max-w-[20ch] text-balance text-[clamp(2.2rem,4.6vw,3.6rem)] font-medium leading-[1.02] tracking-[-0.03em] text-[var(--text-primary)]">
                Students ready to join a project
              </h1>
              <p className="mt-3 max-w-xl text-pretty text-sm text-[var(--text-secondary)]">
                Verified students across campuses, filterable by the skills your project actually
                needs.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-5 sm:gap-7">
            <div>
              <NumberTicker
                value={allTalents.length}
                className="block text-3xl font-medium leading-none text-[var(--text-primary)]"
              />
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Students
              </p>
            </div>
            <div>
              <NumberTicker
                value={campusOptions.length}
                className="block text-3xl font-medium leading-none text-[var(--text-primary)]"
              />
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Campuses
              </p>
            </div>
            <div>
              <NumberTicker
                value={availableCount}
                className="block text-3xl font-medium leading-none text-[var(--text-primary)]"
              />
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Available now
              </p>
            </div>
            <Link href="/projects/create" className="sf-btn-primary h-10 text-xs">
              Post a project
            </Link>
          </div>
        </div>
      </div>
      </section>

      <div className="sticky top-14 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] py-2.5 backdrop-blur-xl">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6">
          <CommandSearchBar
            className="w-full"
            value={searchInput}
            onChange={setSearchInput}
            onClear={() => setSearchInput('')}
            placeholder="Search students, majors, or skills"
            activeFilterCount={activeFilterCount}
          >
            <SearchableSelect
              size="sm"
              value={campusFilter}
              onChange={setCampusFilter}
              options={campusSelectOptions}
              searchPlaceholder="Search campuses..."
              ariaLabel="Filter by campus"
            />

            <TactileCheckPill selected={availableOnly} onClick={() => setAvailableOnly((value) => !value)}>
              Available only
            </TactileCheckPill>

            <CustomSelect
              size="sm"
              searchable={false}
              value={sortBy}
              onChange={(val) => setSortBy(val as TalentSort)}
              options={TALENT_SORT_OPTIONS}
              ariaLabel="Sort students"
            />
          </CommandSearchBar>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {ROLE_FILTERS.map((filter) => (
              <TactileCheckPill
                key={filter.label}
                selected={roleFilter === filter.label}
                onClick={() => setRoleFilter(filter.label)}
              >
                {filter.label}
              </TactileCheckPill>
            ))}

            <SkillCombobox
              compact
              maxChipsPreview={2}
              value={selectedSkills}
              onChange={setSelectedSkills}
              placeholder="Filter by skills..."
              ariaLabel="Filter students by skills"
              className="w-full sm:w-72"
            />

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

      <div className="container mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <TalentCardSkeleton key={item} />
            ))}
          </div>
        ) : filteredTalents.length === 0 ? (
          <div className="rounded-2xl border border-sf-border bg-sf-surface p-10 text-center">
            <h2 className="text-base font-semibold text-sf-foreground">No students match these filters</h2>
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
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--sf-gold)]" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-[var(--sf-gold)]">Featured Pro builders</h2>
                </div>
                {renderGrid(proTalents)}
              </section>
            )}

            {standardTalents.length > 0 && (
              <section>
                {proTalents.length > 0 && (
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-sf-muted">All students</h2>
                    <span className="font-mono text-xs tabular-nums text-sf-quiet">{standardTalents.length}</span>
                  </div>
                )}
                {renderGrid(standardTalents)}
              </section>
            )}
          </>
        )}
      </div>

      <InviteWorkmateModal
        candidate={selectedCandidate}
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
      />
    </div>
  );
}

export default function TalentDirectoryPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <TalentCardSkeleton key={item} />
            ))}
          </div>
        </div>
      }
    >
      <TalentDirectoryContent />
    </Suspense>
  );
}
