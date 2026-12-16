'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, BadgeCheck, Briefcase, Check, FileImage, Lock, MapPin, Search, SlidersHorizontal, Ticket, X } from 'lucide-react';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { translateCategory, translateRoleFilter } from '@/lib/i18n';
import type { CompetitionMajorDivision, ProjectWithRoles } from '@/types/database';
import { ProjectCard } from '@/components/ProjectCard';
import { CampusPartnerBanner } from '@/components/CampusPartnerBanner';
import { MAJOR_DIVISIONS, translateMajorDivision } from '@/components/ui/CompetitionMetaPanel';
import { getCompetitionSearchText } from '@/lib/curatedCompetitions';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { ProjectCardSkeleton } from '@/components/ui/skeletons';
import { CustomSelect, SearchableSelect, type SelectOption } from '@/components/ui/CustomSelect';
import { SkillCombobox } from '@/components/ui/SkillCombobox';
import { MobileSheet } from '@/components/ui/MobileSheet';
import { computeOpenBoardCounts } from '@/lib/boardCounts';
import { sortProjectsForBoard, type BoardSort } from '@/lib/boardSort';
import { isProjectExpired } from '@/lib/projectDeadline';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isValidMediaUrl } from '@/lib/mediaUpload';
import { isProjectBoosted, isProjectPro } from '@/lib/subscription';
import { ROLE_FILTERS, matchesRoleFilter } from '@/lib/roleFilters';
import { PROJECT_CATEGORIES, matchesCategoryFilter } from '@/lib/taxonomy';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';

const GUEST_OPPORTUNITIES_LIMIT = 4;

function normalizeSkillToken(value: string): string {
  return value.toLowerCase().trim().replace(/[.\s_-]/g, '');
}

function OpportunitiesContent() {
  const { user, profile, isLoading: authLoading } = useAuth();
  const isGuest = !authLoading && !user;
  const { language, isId } = useLanguage();
  const searchParams = useSearchParams();
  const campusParam = searchParams.get('campus');
  const roleParam = searchParams.get('role');

  const sortOptions = useMemo<SelectOption[]>(
    () =>
      isId
        ? [
            { value: 'recommended', label: 'Direkomendasikan' },
            { value: 'match', label: 'Kecocokan tertinggi' },
            { value: 'newest', label: 'Terbaru' },
            { value: 'closing', label: 'Segera tutup' },
          ]
        : [
            { value: 'recommended', label: 'Recommended' },
            { value: 'match', label: 'Highest match' },
            { value: 'newest', label: 'Newest' },
            { value: 'closing', label: 'Closing soon' },
          ],
    [isId]
  );

  const [projects, setProjects] = useState<ProjectWithRoles[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [campusFilter, setCampusFilter] = useState(() => campusParam || 'all');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [roleFilter, setRoleFilter] = useState(() =>
    roleParam && ROLE_FILTERS.some((f) => f.label === roleParam) ? roleParam : 'All'
  );
  const [bestMatch, setBestMatch] = useState(false);
  const [openOnly, setOpenOnly] = useState(true);
  const [posterOnly, setPosterOnly] = useState(false);
  const [majorFilter, setMajorFilter] = useState<'all' | CompetitionMajorDivision>('all');
  const [nearUcOnly, setNearUcOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);
  const [sortBy, setSortBy] = useState<BoardSort>('recommended');
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const majorDivisionOptions = useMemo<SelectOption[]>(
    () => [
      { value: 'all', label: isId ? 'Semua jurusan' : 'All majors' },
      ...MAJOR_DIVISIONS.map((division) => ({
        value: division,
        label: translateMajorDivision(division, isId),
      })),
    ],
    [isId]
  );

  const advancedFilterCount =
    (selectedSkills.length > 0 ? 1 : 0) +
    (bestMatch ? 1 : 0) +
    (!openOnly ? 1 : 0) +
    (posterOnly ? 1 : 0) +
    (majorFilter !== 'all' ? 1 : 0) +
    (nearUcOnly ? 1 : 0) +
    (verifiedOnly ? 1 : 0) +
    (freeOnly ? 1 : 0);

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
      .getProjects()
      .then((data) => {
        if (active) setProjects(data);
      })
      .catch((error) => console.error('Failed to load opportunities', error))
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const userSkills = useMemo(() => profile?.skill_tags ?? [], [profile?.skill_tags]);
  const userUniversityId = profile?.university_id;
  const activeProjects = useMemo(
    () => (projects ?? []).filter((project) => !isProjectExpired(project)),
    [projects]
  );
  const counts = projects ? computeOpenBoardCounts(activeProjects) : null;
  const canMatch = userSkills.length > 0;

  const campusOptions = useMemo(() => {
    const countsByCampus = new Map<string, number>();
    for (const project of activeProjects) {
      if (project.status !== 'Open' || !project.university_id) continue;
      const openRoles = project.roles.filter((role) => role.status === 'Open').length;
      if (openRoles === 0) continue;
      countsByCampus.set(project.university_id, (countsByCampus.get(project.university_id) ?? 0) + openRoles);
    }
    return PRESEEDED_UNIVERSITIES
      .map((university) => ({ university, count: countsByCampus.get(university.id) ?? 0 }))
      .filter((option) => option.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [activeProjects]);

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

  const categoryOptions = useMemo<SelectOption[]>(() => {
    const base: SelectOption[] = PROJECT_CATEGORIES.map((cat) => ({
      value: cat,
      label: translateCategory(cat, language),
    }));
    const extras: SelectOption[] = [];
    const seen = new Set<string>();
    for (const project of projects ?? []) {
      const raw = project.category?.trim();
      if (!raw) continue;
      const covered = PROJECT_CATEGORIES.some((cat) => matchesCategoryFilter(raw, cat));
      if (!covered && !seen.has(raw.toLowerCase())) {
        seen.add(raw.toLowerCase());
        extras.push({ value: raw, label: translateCategory(raw, language) });
      }
    }
    return [{ value: 'All', label: isId ? 'Semua kategori' : 'All categories' }, ...base, ...extras];
  }, [projects, isId, language]);

  const filteredProjects = useMemo(() => {
    if (!projects) return [];
    if (isGuest) {
      const openProjects = activeProjects.filter((project) => {
        const hasOpenRole = project.roles.some((role) => role.status === 'Open');
        const isPosterOnly = project.roles.length === 0 && isValidMediaUrl(project.poster_url);
        return project.status === 'Open' && (hasOpenRole || isPosterOnly);
      });
      return sortProjectsForBoard(openProjects, 'recommended', []);
    }

    const filtered = activeProjects.filter((project) => {
      const hasOpenRole = project.roles.some((role) => role.status === 'Open');
      const isPosterOnly = project.roles.length === 0 && isValidMediaUrl(project.poster_url);

      if (openOnly && (project.status !== 'Open' || (!hasOpenRole && !isPosterOnly))) {
        return false;
      }

      if (posterOnly && !isValidMediaUrl(project.poster_url)) {
        return false;
      }

      if (campusFilter === 'my-campus') {
        if (!userUniversityId || project.university_id !== userUniversityId) return false;
      } else if (campusFilter !== 'all' && project.university_id !== campusFilter) {
        return false;
      }

      if (categoryFilter !== 'All' && !matchesCategoryFilter(project.category, categoryFilter)) {
        return false;
      }

      if (majorFilter !== 'all' && project.competition_meta?.major_division !== majorFilter) {
        return false;
      }

      if (nearUcOnly && !project.competition_meta?.near_uc) {
        return false;
      }

      if (verifiedOnly && project.competition_meta?.trust_tier !== 'verified' && !project.is_official) {
        return false;
      }

      if (
        freeOnly &&
        !/gratis|free/i.test(project.competition_meta?.registration_fee ?? '')
      ) {
        return false;
      }

      if (searchQuery.trim()) {
        const tokens = searchQuery
          .toLowerCase()
          .split(/\s+/)
          .filter(Boolean);
        const haystack = [
          project.title,
          project.description,
          project.category,
          project.official_label ?? '',
          ...project.roles.flatMap((role) => [role.role_title, ...role.required_skills]),
          getCompetitionSearchText(project.competition_meta),
        ]
          .join(' ')
          .toLowerCase();
        if (!tokens.every((token) => haystack.includes(token))) return false;
      }

      if (roleFilter !== 'All') {
        const hasRole = project.roles.some(
          (role) => role.status === 'Open' && matchesRoleFilter(role.required_skills, roleFilter)
        );
        if (!hasRole) return false;
      }

      if (selectedSkills.length > 0) {
        const openProjectRoles = project.roles.filter((role) => role.status === 'Open');
        const targetRoles = openProjectRoles.length > 0 ? openProjectRoles : project.roles;
        const hasSkillMatch = targetRoles.some((role) => {
          const roleTitleLower = role.role_title.toLowerCase();
          return selectedSkills.some((sel) => {
            const q = sel.trim().toLowerCase();
            if (!q) return false;
            const normQ = normalizeSkillToken(sel);
            return (
              roleTitleLower.includes(q) ||
              role.required_skills.some((req) => {
                const reqLower = req.toLowerCase();
                return (
                  reqLower === q ||
                  reqLower.includes(q) ||
                  normalizeSkillToken(req) === normQ
                );
              })
            );
          });
        });
        if (!hasSkillMatch) return false;
      }

      if (bestMatch && canMatch) {
        const hasMatch = project.roles.some(
          (role) =>
            role.status === 'Open' &&
            calculateSkillMatch(userSkills, role.required_skills).scorePercentage >= 35
        );
        if (!hasMatch) return false;
      }

      return true;
    });

    return sortProjectsForBoard(filtered, sortBy, userSkills);
  }, [activeProjects, bestMatch, campusFilter, canMatch, categoryFilter, freeOnly, isGuest, majorFilter, nearUcOnly, openOnly, posterOnly, projects, roleFilter, searchQuery, selectedSkills, sortBy, userSkills, userUniversityId, verifiedOnly]);

  const visibleProjects = useMemo(
    () => (isGuest ? filteredProjects.slice(0, GUEST_OPPORTUNITIES_LIMIT) : filteredProjects),
    [filteredProjects, isGuest]
  );
  const fadedTeaserProjects = useMemo(
    () =>
      isGuest
        ? filteredProjects.slice(GUEST_OPPORTUNITIES_LIMIT, GUEST_OPPORTUNITIES_LIMIT + 2)
        : [],
    [filteredProjects, isGuest]
  );
  const hiddenGuestCount = isGuest
    ? Math.max(0, filteredProjects.length - visibleProjects.length)
    : 0;

  const featuredProjects = sortProjectsForBoard(
    visibleProjects.filter((project) => isProjectBoosted(project) || isProjectPro(project)),
    isGuest ? 'recommended' : sortBy,
    userSkills
  );
  const hasBoostedProjects = featuredProjects.some(isProjectBoosted);
  const standardProjects = visibleProjects.filter(
    (project) => !isProjectBoosted(project) && !isProjectPro(project)
  );

  const activeFilterCount =
    Number(Boolean(searchInput.trim())) +
    Number(campusFilter !== 'all') +
    Number(categoryFilter !== 'All') +
    Number(roleFilter !== 'All') +
    Number(selectedSkills.length > 0) +
    Number(bestMatch) +
    Number(!openOnly) +
    Number(posterOnly) +
    Number(majorFilter !== 'all') +
    Number(nearUcOnly) +
    Number(verifiedOnly) +
    Number(freeOnly) +
    Number(sortBy !== 'recommended');

  const mobileSheetFilterCount =
    Number(campusFilter !== 'all') +
    Number(categoryFilter !== 'All') +
    Number(selectedSkills.length > 0) +
    Number(bestMatch) +
    Number(!openOnly) +
    Number(posterOnly) +
    Number(majorFilter !== 'all') +
    Number(nearUcOnly) +
    Number(verifiedOnly) +
    Number(freeOnly) +
    Number(sortBy !== 'recommended');

  const resetFilters = () => {
    setSearchInput('');
    setSearchQuery('');
    setCampusFilter('all');
    setCategoryFilter('All');
    setRoleFilter('All');
    setSelectedSkills([]);
    setBestMatch(false);
    setOpenOnly(true);
    setPosterOnly(false);
    setMajorFilter('all');
    setNearUcOnly(false);
    setVerifiedOnly(false);
    setFreeOnly(false);
    setSortBy('recommended');
  };

  return (
    <div className="flex-1 bg-sf-canvas pb-16 text-sf-foreground">
      <PageHeroHeader
        badge={isId ? 'Peluang kampus' : 'Campus opportunities'}
        badgeIcon={Briefcase}
        title={isId ? 'Peran terbuka lintas kampus' : 'Open roles across campuses'}
        subtitle={
          isId
            ? 'Tim kampus terverifikasi, lomba, dan proyek mahasiswa yang sedang membuka posisi.'
            : 'Verified campus teams, competitions, and student projects hiring now.'
        }
        accentVariant={0}
        actions={
          <Link href="/projects/create" className="sf-btn-primary text-xs">
            {isId ? 'Buat proyek' : 'Post a project'}
          </Link>
        }
        accent={
          <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]">
            <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-6 py-3.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {isId ? 'Ringkasan papan' : 'Board snapshot'}
              </span>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[var(--border-subtle)]">
              <div className="px-5 py-5">
                <p className="text-xs text-[var(--text-muted)]">{isId ? 'Proyek' : 'Projects'}</p>
                <p className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-medium tabular-nums text-[var(--text-primary)] sm:text-3xl">
                  {isLoading ? '—' : counts?.projects ?? 0}
                </p>
              </div>
              <div className="px-5 py-5">
                <p className="text-xs text-[var(--text-muted)]">{isId ? 'Peran terbuka' : 'Open roles'}</p>
                <p className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-medium tabular-nums text-[var(--text-primary)] sm:text-3xl">
                  {isLoading ? '—' : counts?.roles ?? 0}
                </p>
              </div>
              <div className="px-5 py-5">
                <p className="text-xs text-[var(--text-muted)]">{isId ? 'Kampus' : 'Campuses'}</p>
                <p className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-medium tabular-nums text-[var(--text-primary)] sm:text-3xl">
                  {isLoading ? '—' : campusOptions.length}
                </p>
              </div>
            </div>

            {campusOptions.length > 0 && (
              <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  {campusOptions.slice(0, 6).map(({ university, count }) => {
                    const active = !isGuest && campusFilter === university.id;
                    if (isGuest) {
                      return (
                        <Link
                          key={university.id}
                          href="/login?mode=signin&next=/opportunities"
                          title={isId ? 'Masuk untuk filter berdasarkan kampus' : 'Sign in to filter by campus'}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--sf-action)]/45 hover:text-[var(--text-primary)]"
                        >
                          <span>{university.short_name}</span>
                          <span className="tabular-nums text-[var(--text-muted)]">{count}</span>
                        </Link>
                      );
                    }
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

      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 py-3">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6">
          {isGuest ? (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--sf-action)]">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    {isId ? 'Filter & pencarian terkunci untuk tamu' : 'Search & filters require sign in'}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {isId
                      ? 'Masuk gratis dengan email kampus untuk memfilter berdasarkan kampus, jurusan, skill, dan melihat semua peluang.'
                      : 'Sign in free with your campus email to filter by campus, major, skills, and browse all opportunities.'}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href="/login?mode=signin&next=/opportunities"
                  className="sf-btn-primary h-9 px-3.5 text-xs"
                >
                  {isId ? 'Masuk untuk buka filter' : 'Sign in to unlock filters'}
                </Link>
              </div>
            </div>
          ) : (
            <>
          {/* Mobile Compact Filter Bar (< md) */}
          <div className="space-y-2 md:hidden">
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sf-quiet" aria-hidden="true" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder={isId ? 'Cari proyek, peran, skill' : 'Search projects, roles, skills'}
                  aria-label={isId ? 'Cari peluang' : 'Search opportunities'}
                  className="h-11 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] py-2 pl-9 pr-9 text-sm text-sf-foreground placeholder:text-sf-quiet focus:border-[var(--sf-action)] focus:outline-none"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    aria-label={isId ? 'Hapus pencarian' : 'Clear search'}
                    className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-sf-muted hover:text-sf-foreground"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-md border px-3.5 text-xs font-semibold transition-colors active:scale-[0.98] ${
                  mobileSheetFilterCount > 0
                    ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action-bg)]/12 text-[var(--text-primary)]'
                    : 'border-sf-border bg-sf-surface text-sf-foreground'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4 text-[var(--sf-action)]" aria-hidden="true" />
                <span>{isId ? 'Filter' : 'Filters'}</span>
                {mobileSheetFilterCount > 0 && (
                  <span className="sf-on-action inline-flex h-5 min-w-5 items-center justify-center rounded bg-[var(--sf-action-bg)] px-1.5 text-xs font-bold tabular-nums">
                    {mobileSheetFilterCount}
                  </span>
                )}
              </button>
            </div>

            <div className="sf-no-scrollbar -mx-4 flex snap-x snap-mandatory items-center gap-2 overflow-x-auto px-4 pb-0.5">
              {ROLE_FILTERS.map((filter) => (
                <button
                  key={filter.label}
                  type="button"
                  aria-pressed={roleFilter === filter.label}
                  onClick={() => setRoleFilter(filter.label)}
                  className={`inline-flex h-10 shrink-0 snap-start items-center rounded-md border px-3.5 text-xs font-medium transition-colors ${
                    roleFilter === filter.label
                      ? 'border-sf-action/45 bg-sf-action/12 text-sf-foreground'
                      : 'border-sf-border bg-sf-surface text-sf-muted'
                  }`}
                >
                  {translateRoleFilter(filter.label, language)}
                </button>
              ))}
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex h-10 shrink-0 snap-start items-center gap-1 rounded-md border border-sf-border bg-sf-inset px-3 text-xs font-medium text-sf-muted"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId ? 'Atur ulang' : 'Reset'} ({activeFilterCount})
                </button>
              )}
            </div>
          </div>

          {/* Desktop Simplified 2-Row Filter Bar (md:) */}
          <div className="hidden md:block">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[210px] flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sf-quiet" aria-hidden="true" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder={isId ? 'Cari proyek, peran, skill' : 'Search projects, roles, skills'}
                  aria-label={isId ? 'Cari peluang' : 'Search opportunities'}
                  className="h-10 w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] py-2 pl-9 pr-3 text-sm text-sf-foreground placeholder:text-sf-quiet focus:border-[var(--sf-action)] focus:outline-none"
                />
              </div>

              <SearchableSelect
                size="md"
                value={campusFilter}
                onChange={setCampusFilter}
                options={campusSelectOptions}
                searchPlaceholder={isId ? 'Cari kampus' : 'Search campuses'}
                ariaLabel={isId ? 'Filter berdasarkan kampus' : 'Filter by campus'}
              />

              <SearchableSelect
                size="md"
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={categoryOptions}
                searchPlaceholder={isId ? 'Cari kategori' : 'Search categories'}
                ariaLabel={isId ? 'Filter berdasarkan kategori' : 'Filter by category'}
              />

              <CustomSelect
                size="md"
                searchable={false}
                value={sortBy}
                onChange={(val) => setSortBy(val as BoardSort)}
                options={sortOptions}
                ariaLabel={isId ? 'Urutkan peluang' : 'Sort opportunities'}
              />

              <button
                type="button"
                aria-expanded={moreFiltersOpen}
                onClick={() => setMoreFiltersOpen((prev) => !prev)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors cursor-pointer ${
                  moreFiltersOpen || advancedFilterCount > 0
                    ? 'border-sf-action/45 bg-sf-action/12 text-sf-foreground'
                    : 'border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
                <span>{isId ? 'Filter' : 'Filters'}</span>
                {advancedFilterCount > 0 && (
                  <span className="sf-on-action inline-flex h-4 min-w-4 items-center justify-center rounded bg-[var(--sf-action-bg)] px-1 text-xs font-bold tabular-nums">
                    {advancedFilterCount}
                  </span>
                )}
              </button>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex h-10 items-center gap-1 rounded-md border border-sf-border bg-sf-surface px-3 text-xs font-medium text-sf-muted hover:text-sf-foreground"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId ? 'Atur ulang' : 'Reset'}
                </button>
              )}
            </div>

            {/* Row 2: Compact Role Track Pills */}
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {ROLE_FILTERS.map((filter) => (
                <button
                  key={filter.label}
                  type="button"
                  aria-pressed={roleFilter === filter.label}
                  onClick={() => setRoleFilter(filter.label)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    roleFilter === filter.label
                      ? 'border-sf-action/40 bg-sf-action/10 text-sf-foreground'
                      : 'border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
                  }`}
                >
                  {translateRoleFilter(filter.label, language)}
                </button>
              ))}
            </div>

            {/* Expandable Advanced Filters Drawer (closed by default) */}
            {moreFiltersOpen && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-sf-border pt-3">
                <SkillCombobox
                  compact
                  maxChipsPreview={2}
                  value={selectedSkills}
                  onChange={setSelectedSkills}
                  placeholder={isId ? 'Filter skill...' : 'Filter skills...'}
                  ariaLabel={isId ? 'Filter peluang berdasarkan skill' : 'Filter opportunities by skills'}
                  className="w-60"
                />
                <CustomSelect
                  size="sm"
                  searchable={false}
                  value={majorFilter}
                  onChange={(val) => setMajorFilter(val as 'all' | CompetitionMajorDivision)}
                  options={majorDivisionOptions}
                  ariaLabel={isId ? 'Filter berdasarkan jurusan' : 'Filter by major'}
                />
                <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-sf-border" />
                <button
                  type="button"
                  aria-pressed={bestMatch}
                  disabled={!canMatch}
                  onClick={() => setBestMatch((value) => !value)}
                  title={
                    canMatch
                      ? isId
                        ? 'Filter berdasarkan kecocokan skill'
                        : 'Filter by skill match'
                      : isId
                        ? 'Tambahkan skill di profilmu untuk memakai ini'
                        : 'Add skills to your profile to use this'
                  }
                  className={`h-8 rounded-md border px-2.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    bestMatch
                      ? 'border-sf-action/40 bg-sf-action/10 text-sf-foreground'
                      : 'border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
                  }`}
                >
                  {isId ? 'Paling cocok' : 'Best match'}
                </button>
                <button
                  type="button"
                  aria-pressed={openOnly}
                  onClick={() => setOpenOnly((value) => !value)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    openOnly
                      ? 'border-sf-emerald/35 bg-sf-emerald/10 text-sf-emerald-soft'
                      : 'border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
                  }`}
                >
                  {openOnly && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  {isId ? 'Proyek terbuka' : 'Open projects'}
                </button>
                <button
                  type="button"
                  aria-pressed={posterOnly}
                  onClick={() => setPosterOnly((value) => !value)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    posterOnly
                      ? 'border-sf-action/45 bg-sf-action/12 text-sf-foreground'
                      : 'border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
                  }`}
                >
                  <FileImage className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {isId ? 'Hanya poster' : 'Posters only'}
                </button>
                <button
                  type="button"
                  aria-pressed={nearUcOnly}
                  onClick={() => setNearUcOnly((v) => !v)}
                  className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    nearUcOnly
                      ? 'border-sf-action/45 bg-sf-action/12 text-sf-action'
                      : 'border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
                  }`}
                >
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {isId ? 'Dekat UC · Jatim' : 'Near UC · East Java'}
                </button>
                <button
                  type="button"
                  aria-pressed={verifiedOnly}
                  onClick={() => setVerifiedOnly((v) => !v)}
                  className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    verifiedOnly
                      ? 'border-sf-emerald/40 bg-sf-emerald/12 text-sf-emerald-soft'
                      : 'border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
                  }`}
                >
                  <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                  {isId ? 'Resmi Terverifikasi' : 'Verified Official'}
                </button>
                <button
                  type="button"
                  aria-pressed={freeOnly}
                  onClick={() => setFreeOnly((v) => !v)}
                  className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    freeOnly
                      ? 'border-sf-action/40 bg-sf-action/10 text-sf-foreground'
                      : 'border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
                  }`}
                >
                  <Ticket className="h-3 w-3" aria-hidden="true" />
                  {isId ? 'Gratis' : 'Free'}
                </button>
              </div>
            )}
          </div>
            </>
          )}
        </div>
      </div>

      <div className="container mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((item) => (
              <ProjectCardSkeleton key={item} />
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="rounded-2xl border border-sf-border bg-sf-surface p-10 text-center">
            <h2 className="text-base font-medium text-sf-foreground">
              {isId ? 'Tidak ada peluang yang cocok dengan filter ini' : 'No opportunities match these filters'}
            </h2>
            <p className="mt-1.5 text-sm text-sf-muted">
              {isId ? 'Atur ulang filter atau cari peran yang berbeda.' : 'Reset the filters or search a different role.'}
            </p>
            <button type="button" onClick={resetFilters} className="sf-btn-secondary mt-5 h-9 text-xs">
              {isId ? 'Atur ulang filter' : 'Reset filters'}
            </button>
          </div>
        ) : (
          <>
            {featuredProjects.length > 0 && (
              <section className="mb-8">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-medium text-[var(--sf-gold)]">
                    {hasBoostedProjects
                      ? isId
                        ? 'Proyek Boost & Unggulan Pro'
                        : 'Boosted & Featured Pro projects'
                      : isId
                        ? 'Proyek Unggulan Pro'
                        : 'Featured Pro projects'}
                  </h2>
                  <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                    {featuredProjects.length}
                  </span>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {featuredProjects.map((project) => (
                    <ProjectCard key={project.id} project={project} matchSkills={userSkills} />
                  ))}
                </div>
              </section>
            )}

            {standardProjects.length > 0 && (
              <section>
                {featuredProjects.length > 0 && (
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-sf-muted">
                      {isId ? 'Semua peluang' : 'All opportunities'}
                    </h2>
                    <span className="font-mono text-xs tabular-nums text-sf-quiet">{standardProjects.length}</span>
                  </div>
                )}
                <div className="grid gap-4 md:grid-cols-2">
                  {standardProjects.map((project, index) => (
                    <React.Fragment key={project.id}>
                      <ProjectCard project={project} matchSkills={userSkills} />
                      {index === Math.min(3, standardProjects.length - 1) && standardProjects.length >= 2 && (
                        <CampusPartnerBanner
                          placement="opportunities-feed"
                          variant="feed-card"
                        />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </section>
            )}
            {isGuest && hiddenGuestCount > 0 && (
              <div className="relative mt-4 overflow-hidden rounded-2xl">
                {/* Faded teaser cards dissolving into black */}
                {fadedTeaserProjects.length > 0 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none select-none grid gap-4 md:grid-cols-2 opacity-60 blur-[1px]"
                  >
                    {fadedTeaserProjects.map((project) => (
                      <ProjectCard key={`teaser-${project.id}`} project={project} matchSkills={[]} />
                    ))}
                  </div>
                )}

                {/* Fade-to-black curtain with sign-in unlock prompt */}
                <div
                  className={`${
                    fadedTeaserProjects.length > 0
                      ? 'absolute inset-0 flex flex-col items-center justify-end bg-gradient-to-b from-black/20 via-black/85 to-black px-6 pb-8 pt-24 text-center'
                      : 'flex flex-col items-center justify-center bg-gradient-to-b from-black/80 to-black px-6 py-10 text-center'
                  }`}
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--sf-border)]/15 bg-[var(--sf-foreground)]/10 text-[var(--sf-action)] backdrop-blur-sm">
                    <Lock className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h2 className="mt-3.5 text-lg font-semibold tracking-tight text-[var(--sf-foreground)] sm:text-xl">
                    {isId
                      ? `Masuk untuk membuka +${hiddenGuestCount} peluang lainnya`
                      : `Sign in to unlock +${hiddenGuestCount} more opportunities`}
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-neutral-300 sm:text-sm">
                    {isId
                      ? 'Seluruh peluang kampus, poster lomba, dan semua filter akan terbuka otomatis setelah kamu masuk gratis.'
                      : 'All campus opportunities, competition posters, and filters unlock automatically as soon as you sign in for free.'}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    <Link
                      href="/login?mode=signin&next=/opportunities"
                      className="sf-btn-primary h-10 px-5 text-xs"
                    >
                      {isId ? 'Masuk untuk membuka' : 'Sign in to unlock'}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/login?mode=signup&next=/opportunities"
                      className="inline-flex h-10 items-center justify-center rounded-md border border-[var(--sf-border)]/20 bg-[var(--sf-foreground)]/10 px-5 text-xs font-semibold text-[var(--sf-foreground)] transition-colors hover:bg-[var(--sf-foreground)]/15"
                    >
                      {isId ? 'Buat akun gratis' : 'Create free account'}
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <MobileSheet
        open={!isGuest && mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        variant="bottom"
        title={isId ? 'Filter peluang' : 'Filter opportunities'}
        subtitle={
          isId
            ? `${filteredProjects.length} proyek cocok`
            : `${filteredProjects.length} matching ${filteredProjects.length === 1 ? 'project' : 'projects'}`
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
                ? `Tampilkan ${filteredProjects.length} proyek`
                : `Show ${filteredProjects.length} ${filteredProjects.length === 1 ? 'project' : 'projects'}`}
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
              {isId ? 'Kategori' : 'Category'}
            </label>
            <SearchableSelect
              size="md"
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={categoryOptions}
              searchPlaceholder={isId ? 'Cari kategori' : 'Search categories'}
              ariaLabel={isId ? 'Filter berdasarkan kategori' : 'Filter by category'}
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
              onChange={(val) => setSortBy(val as BoardSort)}
              options={sortOptions}
              ariaLabel={isId ? 'Urutkan peluang' : 'Sort opportunities'}
              className="w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              aria-pressed={openOnly}
              onClick={() => setOpenOnly((value) => !value)}
              className={`inline-flex h-11 items-center justify-center gap-2 rounded-md border px-3 text-xs font-semibold transition-colors ${
                openOnly
                  ? 'border-sf-emerald/40 bg-sf-emerald/12 text-sf-emerald-soft'
                  : 'border-sf-border bg-sf-inset text-sf-muted'
              }`}
            >
              {openOnly && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              {isId ? 'Proyek terbuka' : 'Open projects'}
            </button>

            <button
              type="button"
              aria-pressed={posterOnly}
              onClick={() => setPosterOnly((value) => !value)}
              className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors ${
                posterOnly
                  ? 'border-sf-action/45 bg-sf-action/12 text-sf-foreground'
                  : 'border-sf-border bg-sf-inset text-sf-muted'
              }`}
            >
              <FileImage className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {isId ? 'Hanya poster' : 'Posters only'}
            </button>

            <button
              type="button"
              aria-pressed={bestMatch}
              disabled={!canMatch}
              onClick={() => setBestMatch((value) => !value)}
              className={`col-span-2 inline-flex h-11 items-center justify-center rounded-md border px-3 text-xs font-semibold transition-colors disabled:opacity-50 ${
                bestMatch
                  ? 'border-sf-action/45 bg-sf-action/12 text-sf-foreground'
                  : 'border-sf-border bg-sf-inset text-sf-muted'
              }`}
            >
              {isId ? 'Paling cocok' : 'Best match'}
            </button>
          </div>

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
              ariaLabel={isId ? 'Filter peluang berdasarkan skill' : 'Filter opportunities by skills'}
              className="w-full"
            />
          </div>
        </div>
      </MobileSheet>
    </div>
  );
}

export default function OpportunitiesPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((item) => (
              <ProjectCardSkeleton key={item} />
            ))}
          </div>
        </div>
      }
    >
      <OpportunitiesContent />
    </Suspense>
  );
}
