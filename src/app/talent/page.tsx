'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, Users, X } from 'lucide-react';
import type { Profile } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useHideOnScrollDown } from '@/hooks/useHideOnScrollDown';
import { useSubscription } from '@/hooks/useSubscription';
import { translateRoleFilter } from '@/lib/i18n';
import { InviteWorkmateModal } from '@/components/InviteWorkmateModal';
import { TalentCard } from '@/components/TalentCard';
import { CampusPartnerBanner } from '@/components/CampusPartnerBanner';
import { CommandSearchBar } from '@/components/ui/designeer-controls';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { TalentCardSkeleton } from '@/components/ui/skeletons';
import { CustomSelect, SearchableSelect, type SelectOption } from '@/components/ui/CustomSelect';
import { SkillCombobox } from '@/components/ui/SkillCombobox';
import { TactileCheckPill } from '@/components/ui/uiverse-micro';
import { MobileSheet } from '@/components/ui/MobileSheet';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { ROLE_FILTERS, matchesRoleFilter } from '@/lib/roleFilters';

type TalentSort = 'recommended' | 'overlap' | 'newest';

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
  const { language, isId } = useLanguage();
  const {
    visible: filterBarVisible,
    onFocusCapture: onFilterBarFocus,
    onBlurCapture: onFilterBarBlur,
  } = useHideOnScrollDown({ minScrollY: 220, delta: 12 });
  const { isPlusOrHigher, openUpgradeModal } = useSubscription();

  const talentSortOptions = useMemo<SelectOption[]>(
    () =>
      isId
        ? [
            { value: 'recommended', label: 'Direkomendasikan' },
            { value: 'overlap', label: 'Kecocokan skill terbaik' },
            { value: 'newest', label: 'Terbaru' },
          ]
        : [
            { value: 'recommended', label: 'Recommended' },
            { value: 'overlap', label: 'Best skill overlap' },
            { value: 'newest', label: 'Newest' },
          ],
    [isId]
  );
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
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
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
      { value: 'all', label: isId ? 'Semua kampus' : 'All campuses' },
      ...(userUniversityId ? [{ value: 'my-campus', label: isId ? 'Kampus saya' : 'My campus' }] : []),
      ...campusOptions.map(({ university, count }) => ({
        value: university.id,
        label: `${university.short_name} (${count})`,
      })),
    ],
    [campusOptions, userUniversityId, isId]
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

  const mobileSheetFilterCount =
    Number(campusFilter !== 'all') +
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
        feature: isId ? 'Undang Langsung ke Tim' : 'Direct Invite to Squad',
        title: isId ? 'Undang rekan tim dengan Plus' : 'Invite teammates with Plus',
        description: isId
          ? 'Plus (Rp 15.000/bln) membuka fitur Undang ke peran langsung di setiap kartu talenta. Pilih salah satu peran terbukamu dan kirim undangan.'
          : 'Plus (Rp 15.000/mo) unlocks direct Invite to role on every talent card. Pick one of your open roles and send the invite.',
        recommendedTier: 'plus',
      });
      return;
    }
    setSelectedCandidate(candidate);
    setIsInviteModalOpen(true);
  };

  const handlePortfolioClick = (candidate: Profile) => {
    const targetUrl = candidate.portfolio_url || candidate.github_url || candidate.cv_url;
    if (targetUrl) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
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
      <PageHeroHeader
        badge={isId ? 'Direktori kampus' : 'Campus directory'}
        badgeIcon={Users}
        title={isId ? 'Mahasiswa siap bergabung' : 'Students ready to build'}
        subtitle={
          isId
            ? 'Mahasiswa terverifikasi lintas kampus, difilter berdasarkan skill yang dibutuhkan proyekmu.'
            : 'Verified students across campuses, filterable by the skills your project needs.'
        }
        accentVariant={1}
        actions={
          <Link href="/projects/create" className="sf-btn-primary text-xs">
            {isId ? 'Buat proyek' : 'Post a project'}
          </Link>
        }
        accent={
          <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-6 py-3.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {isId ? 'Ringkasan direktori' : 'Directory snapshot'}
              </span>
              <span className="font-mono text-xs text-[var(--sf-action)]">.ac.id</span>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[var(--border-subtle)]">
              <div className="px-5 py-5">
                <p className="text-xs text-[var(--text-muted)]">{isId ? 'Mahasiswa' : 'Students'}</p>
                <p className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-medium tabular-nums text-[var(--text-primary)] sm:text-3xl">
                  {isLoading ? '—' : allTalents.length}
                </p>
              </div>
              <div className="px-5 py-5">
                <p className="text-xs text-[var(--text-muted)]">{isId ? 'Kampus' : 'Campuses'}</p>
                <p className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-medium tabular-nums text-[var(--text-primary)] sm:text-3xl">
                  {isLoading ? '—' : campusOptions.length}
                </p>
              </div>
              <div className="px-5 py-5">
                <p className="text-xs text-[var(--text-muted)]">{isId ? 'Tersedia' : 'Available'}</p>
                <p className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-medium tabular-nums text-[var(--text-primary)] sm:text-3xl">
                  {isLoading ? '—' : availableCount}
                </p>
              </div>
            </div>

            {campusOptions.length > 0 && (
              <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  {campusOptions.slice(0, 6).map(({ university, count }) => {
                    const active = campusFilter === university.id;
                    return (
                      <button
                        key={university.id}
                        type="button"
                        onClick={() => setCampusFilter(active ? 'all' : university.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs transition-colors ${
                          active
                            ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action-bg)]/10 text-[var(--sf-action)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span>{university.short_name}</span>
                        <span className="tabular-nums text-[var(--text-muted)]">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        }
      />

      <div
        onFocusCapture={onFilterBarFocus}
        onBlurCapture={onFilterBarBlur}
        className={`sticky top-14 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] py-2.5 backdrop-blur-xl transition-[transform,opacity] duration-200 ease-out ${
          filterBarVisible
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-full opacity-0'
        }`}
      >
        <div className="container mx-auto max-w-7xl px-4 sm:px-6">
          {/* Mobile Compact Filter Bar (< md) */}
          <div className="space-y-2 md:hidden">
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden="true" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder={isId ? 'Cari mahasiswa, jurusan, skill' : 'Search students, majors, skills'}
                  aria-label={isId ? 'Cari mahasiswa, jurusan, atau skill' : 'Search students, majors, or skills'}
                  className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-9 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--sf-action)] focus:outline-none"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    aria-label={isId ? 'Hapus pencarian' : 'Clear search'}
                    className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors active:scale-[0.98] ${
                  mobileSheetFilterCount > 0
                    ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action-bg)]/12 text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4 text-[var(--sf-action)]" aria-hidden="true" />
                <span>{isId ? 'Filter' : 'Filters'}</span>
                {mobileSheetFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--sf-action-bg)] px-1.5 text-xs font-bold tabular-nums text-[var(--sf-foreground)]">
                    {mobileSheetFilterCount}
                  </span>
                )}
              </button>
            </div>

            <div className="sf-no-scrollbar -mx-4 flex snap-x snap-mandatory items-center gap-2 overflow-x-auto px-4 pb-0.5">
              {ROLE_FILTERS.map((filter) => (
                <TactileCheckPill
                  key={filter.label}
                  selected={roleFilter === filter.label}
                  onClick={() => setRoleFilter(filter.label)}
                  className="h-10 snap-start"
                >
                  {translateRoleFilter(filter.label, language)}
                </TactileCheckPill>
              ))}
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex h-10 shrink-0 snap-start items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs font-medium text-[var(--text-secondary)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId ? 'Atur ulang' : 'Reset'} ({activeFilterCount})
                </button>
              )}
            </div>
          </div>

          {/* Desktop Filter Bar (md:) */}
          <div className="hidden md:block">
            <CommandSearchBar
              className="w-full"
              value={searchInput}
              onChange={setSearchInput}
              onClear={() => setSearchInput('')}
              placeholder={isId ? 'Cari mahasiswa atau skill' : 'Search students or skills'}
              activeFilterCount={activeFilterCount}
            >
              <SearchableSelect
                size="sm"
                value={campusFilter}
                onChange={setCampusFilter}
                options={campusSelectOptions}
                searchPlaceholder={isId ? 'Cari kampus' : 'Search campuses'}
                ariaLabel={isId ? 'Filter berdasarkan kampus' : 'Filter by campus'}
              />

              <TactileCheckPill selected={availableOnly} onClick={() => setAvailableOnly((value) => !value)}>
                {isId ? 'Hanya yang tersedia' : 'Available only'}
              </TactileCheckPill>

              <CustomSelect
                size="sm"
                searchable={false}
                value={sortBy}
                onChange={(val) => setSortBy(val as TalentSort)}
                options={talentSortOptions}
                ariaLabel={isId ? 'Urutkan mahasiswa' : 'Sort students'}
              />
            </CommandSearchBar>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {ROLE_FILTERS.map((filter) => (
                <TactileCheckPill
                  key={filter.label}
                  selected={roleFilter === filter.label}
                  onClick={() => setRoleFilter(filter.label)}
                >
                  {translateRoleFilter(filter.label, language)}
                </TactileCheckPill>
              ))}

              <SkillCombobox
                compact
                maxChipsPreview={2}
                value={selectedSkills}
                onChange={setSelectedSkills}
                placeholder={isId ? 'Skill' : 'Skills'}
                ariaLabel={isId ? 'Filter mahasiswa berdasarkan skill' : 'Filter students by skills'}
                className="w-full sm:w-72"
              />

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-sf-muted hover:text-sf-foreground"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId ? 'Atur ulang' : 'Reset'} ({activeFilterCount})
                </button>
              )}
            </div>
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
            <h2 className="text-base font-semibold text-sf-foreground">
              {isId ? 'Tidak ada mahasiswa yang cocok dengan filter ini' : 'No students match these filters'}
            </h2>
            <p className="mt-1 text-sm text-sf-muted">
              {isId ? 'Atur ulang filter atau cari skill yang berbeda.' : 'Reset the filters or search a different skill.'}
            </p>
            <button type="button" onClick={resetFilters} className="sf-btn-secondary mt-5 h-9 text-xs">
              {isId ? 'Atur ulang filter' : 'Reset filters'}
            </button>
          </div>
        ) : (
          <>
            {proTalents.length > 0 && (
              <section className="mb-8">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-medium text-[var(--sf-gold)]">
                    {isId ? 'Pembangun Pro Unggulan' : 'Featured Pro builders'}
                  </h2>
                  <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                    {proTalents.length}
                  </span>
                </div>
                {renderGrid(proTalents)}
              </section>
            )}

            {standardTalents.length > 0 && (
              <section>
                {proTalents.length > 0 && (
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-sf-muted">
                      {isId ? 'Semua mahasiswa' : 'All students'}
                    </h2>
                    <span className="font-mono text-xs tabular-nums text-sf-quiet">{standardTalents.length}</span>
                  </div>
                )}
                {renderGrid(standardTalents)}
              </section>
            )}

            <div className="mt-8">
              <CampusPartnerBanner placement="talent-break" variant="strip" />
            </div>
          </>
        )}
      </div>

      <InviteWorkmateModal
        candidate={selectedCandidate}
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
      />

      <MobileSheet
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        variant="bottom"
        title={isId ? 'Filter mahasiswa' : 'Filter students'}
        subtitle={
          isId
            ? `${filteredTalents.length} mahasiswa cocok`
            : `${filteredTalents.length} matching ${filteredTalents.length === 1 ? 'student' : 'students'}`
        }
        footer={
          <div className="grid grid-cols-[auto_1fr] gap-2.5">
            <button
              type="button"
              onClick={resetFilters}
              className="sf-btn-secondary h-11 px-4 text-xs"
            >
              {isId ? 'Atur ulang' : 'Reset'}
            </button>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="sf-btn-primary h-11 w-full text-xs"
            >
              {isId
                ? `Tampilkan ${filteredTalents.length} mahasiswa`
                : `Show ${filteredTalents.length} ${filteredTalents.length === 1 ? 'student' : 'students'}`}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              {isId ? 'Kampus' : 'Campus'}
            </label>
            <SearchableSelect
              size="md"
              value={campusFilter}
              onChange={setCampusFilter}
              options={campusSelectOptions}
              searchPlaceholder={isId ? 'Cari kampus' : 'Search campuses'}
              ariaLabel={isId ? 'Filter berdasarkan kampus' : 'Filter by campus'}
              className="w-full"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              {isId ? 'Urutkan' : 'Sort by'}
            </label>
            <CustomSelect
              size="md"
              searchable={false}
              value={sortBy}
              onChange={(val) => setSortBy(val as TalentSort)}
              options={talentSortOptions}
              ariaLabel={isId ? 'Urutkan mahasiswa' : 'Sort students'}
              className="w-full"
            />
          </div>

          <button
            type="button"
            aria-pressed={availableOnly}
            onClick={() => setAvailableOnly((value) => !value)}
            className={`flex h-11 w-full items-center justify-between rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
              availableOnly
                ? 'border-[var(--sf-emerald)]/40 bg-[var(--sf-emerald)]/12 text-[var(--sf-emerald-soft)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
            }`}
          >
            <span>{isId ? 'Hanya yang tersedia untuk tim' : 'Available for teammates only'}</span>
            <span className="text-xs font-semibold">
              {availableOnly ? (isId ? 'Aktif' : 'On') : isId ? 'Mati' : 'Off'}
            </span>
          </button>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">
              {isId ? 'Skill' : 'Skills'}
            </label>
            <SkillCombobox
              compact
              maxChipsPreview={3}
              value={selectedSkills}
              onChange={setSelectedSkills}
              placeholder={isId ? 'Skill' : 'Skills'}
              ariaLabel={isId ? 'Filter mahasiswa berdasarkan skill' : 'Filter students by skills'}
              className="w-full"
            />
          </div>
        </div>
      </MobileSheet>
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
