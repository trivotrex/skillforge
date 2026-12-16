'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  ChevronRight,
  Clock,
  FileImage,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Ticket,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { CompetitionMajorDivision, ProjectWithRoles, RoleNeeded } from '@/types/database';
import { CategoryPill } from '@/components/ui/CategoryPill';
import { CampusStamp } from '@/components/ui/CampusStamp';
import {
  CompetitionMetaPanel,
  MAJOR_DIVISIONS,
  translateMajorDivision,
} from '@/components/ui/CompetitionMetaPanel';
import { getCompetitionSearchText } from '@/lib/curatedCompetitions';
import { ProProjectPill } from '@/components/subscription/ProProjectPill';
import { CommandSearchBar } from '@/components/ui/designeer-controls';
import { NumberTicker } from '@/components/ui/magic-primitives';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import { CustomSelect, SearchableSelect, type SelectOption } from '@/components/ui/CustomSelect';
import { SkillCombobox } from '@/components/ui/SkillCombobox';
import { DashboardListSkeleton } from '@/components/ui/skeletons';
import { TactileCheckPill } from '@/components/ui/uiverse-micro';
import { MobileSheet } from '@/components/ui/MobileSheet';
import { InteractivePosterFrame } from '@/components/ui/InteractivePosterFrame';
import { PosterLightboxModal } from '@/components/ui/PosterLightboxModal';
import { RoleApplyModal } from '@/components/RoleApplyModal';
import { ProfileAvatar } from '@/components/profile/ProfileMedia';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useDelayedLoading } from '@/hooks/useDelayedLoading';
import { getLocaleTag, translateCategory, translateHeroTrack, translateRoleFilter } from '@/lib/i18n';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isValidMediaUrl } from '@/lib/mediaUpload';
import { formatProjectDeadline, isProjectExpired } from '@/lib/projectDeadline';
import { isProjectBoosted, isProjectPro } from '@/lib/subscription';
import {
  PROJECT_CATEGORIES,
  matchesCategoryFilter,
  matchesHeroTrack,
  type HeroOpportunityTrack,
} from '@/lib/taxonomy';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';

const GUEST_EXPLORE_LIMIT = 4;

const QUICK_FILTERS = [
  { id: 'Business & Strategy', skills: ['business', 'strategy', 'marketing', 'sales', 'finance', 'financial', 'product', 'pitch', 'consulting', 'ibm', 'economics'] },
  { id: 'Design & Creative', skills: ['design', 'figma', 'ui', 'ux', 'graphic', 'video', 'motion', 'illustration', 'branding', 'vcd', '3d', 'prototype'] },
  { id: 'Marketing & Media', skills: ['marketing', 'social media', 'public relations', 'pr', 'copywriting', 'content', 'communication', 'media', 'seo', 'journalism'] },
  { id: 'Research & Data', skills: ['research', 'academic', 'pkm', 'kti', 'essay', 'paper', 'policy', 'data', 'ai', 'ml', 'pandas', 'statistics', 'analytics'] },
  { id: 'Events & Ops', skills: ['event', 'logistics', 'sponsorship', 'committee', 'operations', 'project management', 'public speaking', 'hospitality'] },
  { id: 'Tech & Dev', skills: ['react', 'vue', 'next', 'typescript', 'javascript', 'frontend', 'backend', 'node', 'python', 'java', 'go', 'sql', 'flutter', 'mobile', 'iot'] },
] as const;

function normalizeSkillToken(value: string): string {
  return value.toLowerCase().trim().replace(/[.\s_-]/g, '');
}

export interface ExploreCampusOption {
  id: string;
  shortName: string;
  count: number;
}

interface ExploreSectionProps {
  projects: ProjectWithRoles[];
  matchSkills: string[];
  isLoading?: boolean;
  campusName?: string | null;
  campusId?: string;
  campusOptions?: ExploreCampusOption[];
  externalSearch?: {
    query: string;
    track: HeroOpportunityTrack;
    nonce: number;
  } | null;
  onSelectCampus?: (universityId: string) => void;
  onClearCampus?: () => void;
  onRefresh?: () => void;
}

function projectMatch(project: ProjectWithRoles, skills: string[]): number {
  const required = Array.from(
    new Set(
      project.roles
        .filter((role) => role.status === 'Open')
        .flatMap((role) => role.required_skills)
    )
  );
  if (required.length === 0 || skills.length === 0) return 0;
  return calculateSkillMatch(skills, required).scorePercentage;
}

function openRoles(project: ProjectWithRoles) {
  return project.roles.filter((role) => role.status === 'Open');
}

function campusFor(project: ProjectWithRoles) {
  return (
    project.university ||
    PRESEEDED_UNIVERSITIES.find((university) => university.id === project.university_id)
  );
}

export function ExploreSection({
  projects,
  matchSkills,
  isLoading = false,
  campusName,
  campusId = 'all',
  campusOptions = [],
  externalSearch = null,
  onSelectCampus,
  onClearCampus,
  onRefresh,
}: ExploreSectionProps) {
  const { user, profile: viewerProfile, isLoading: authLoading } = useAuth();
  const isGuest = !authLoading && !user;
  const { language, isId } = useLanguage();
  const showDelayedSkeleton = useDelayedLoading(isLoading, 300);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [heroTrack, setHeroTrack] = useState<HeroOpportunityTrack>('all');
  const [quickFilter, setQuickFilter] = useState<string | null>(null);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [openOnly, setOpenOnly] = useState(false);
  const [posterOnly, setPosterOnly] = useState(false);
  const [majorFilter, setMajorFilter] = useState<'all' | CompetitionMajorDivision>('all');
  const [nearUcOnly, setNearUcOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);
  const [sort, setSort] = useState<'recommended' | 'match' | 'newest'>('recommended');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [posterLightbox, setPosterLightbox] = useState<{
    src: string;
    title: string;
    fallbackUrl?: string | null;
    fallbackLabel?: string | null;
  } | null>(null);
  const [applyTarget, setApplyTarget] = useState<{
    project: ProjectWithRoles;
    role: RoleNeeded;
  } | null>(null);

  useEffect(() => {
    if (!externalSearch || isGuest) return;
    setSearchInput(externalSearch.query);
    setQuery(externalSearch.query.trim().toLowerCase());
    setHeroTrack(externalSearch.track);
    if (externalSearch.track !== 'all') {
      setCategory('All');
    }
  }, [externalSearch, isGuest]);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(searchInput.trim().toLowerCase()), 150);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const sortOptions = useMemo<SelectOption[]>(
    () => [
      { value: 'recommended', label: isId ? 'Pro & Rekomendasi' : 'Pro & Recommended' },
      { value: 'match', label: isId ? 'Kecocokan Tertinggi' : 'Highest Match' },
      { value: 'newest', label: isId ? 'Terbaru' : 'Newest' },
    ],
    [isId]
  );

  const campusSelectOptions = useMemo<SelectOption[]>(
    () => [
      { value: '', label: isId ? 'Semua kampus' : 'All campuses' },
      ...campusOptions.map((campus) => ({
        value: campus.id,
        label: `${campus.shortName} (${campus.count})`,
      })),
    ],
    [campusOptions, isId]
  );

  const categoryOptions = useMemo<SelectOption[]>(() => {
    const base: SelectOption[] = PROJECT_CATEGORIES.map((cat) => ({
      value: cat,
      label: translateCategory(cat, language),
    }));
    const extras: SelectOption[] = [];
    const seen = new Set<string>();
    for (const project of projects) {
      const raw = project.category?.trim();
      if (!raw) continue;
      const covered = PROJECT_CATEGORIES.some((cat) => matchesCategoryFilter(raw, cat));
      if (!covered && !seen.has(raw.toLowerCase())) {
        seen.add(raw.toLowerCase());
        extras.push({ value: raw, label: translateCategory(raw, language) });
      }
    }
    return [{ value: 'All', label: isId ? 'Semua kategori' : 'All categories' }, ...base, ...extras];
  }, [isId, language, projects]);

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

  const nonExpiredProjects = useMemo(
    () => projects.filter((project) => !isProjectExpired(project)),
    [projects]
  );

  const filtered = useMemo(() => {
    if (isGuest) {
      return [...nonExpiredProjects].sort((a, b) => {
        const aOpen = openRoles(a).length > 0;
        const bOpen = openRoles(b).length > 0;
        if (aOpen !== bOpen) return bOpen ? 1 : -1;
        const boostDiff = Number(isProjectBoosted(b)) - Number(isProjectBoosted(a));
        if (boostDiff !== 0) return boostDiff;
        return Number(isProjectPro(b)) - Number(isProjectPro(a));
      });
    }

    const list = nonExpiredProjects.filter((project) => {
      const hasPoster = isValidMediaUrl(project.poster_url);
      const isPosterOnly = project.roles.length === 0 && hasPoster;
      if (openOnly && (project.status !== 'Open' || (openRoles(project).length === 0 && !isPosterOnly))) {
        return false;
      }
      if (posterOnly && !hasPoster) {
        return false;
      }
      if (heroTrack !== 'all' && !matchesHeroTrack(project.category, heroTrack)) return false;
      if (category !== 'All' && !matchesCategoryFilter(project.category, category)) return false;
      if (majorFilter !== 'all' && project.competition_meta?.major_division !== majorFilter) {
        return false;
      }
      if (nearUcOnly && !project.competition_meta?.near_uc) return false;
      if (verifiedOnly && project.competition_meta?.trust_tier !== 'verified' && !project.is_official) {
        return false;
      }
      if (freeOnly && !/gratis|free/i.test(project.competition_meta?.registration_fee ?? '')) {
        return false;
      }
      if (quickFilter) {
        const filter = QUICK_FILTERS.find((item) => item.id === quickFilter);
        const haystack = [
          ...project.roles.flatMap((role) => [role.role_title, ...role.required_skills]),
          getCompetitionSearchText(project.competition_meta),
        ]
          .join(' ')
          .toLowerCase();
        if (filter && !filter.skills.some((skill) => haystack.includes(skill))) return false;
      }
      if (selectedSkills.length > 0) {
        const currentOpenRoles = openRoles(project);
        const targetRoles = currentOpenRoles.length > 0 ? currentOpenRoles : project.roles;
        const metaText = getCompetitionSearchText(project.competition_meta);
        const hasRoleSkillMatch = targetRoles.some((role) => {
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
        const hasMetaSkillMatch =
          Boolean(metaText) &&
          selectedSkills.some((sel) => {
            const q = sel.trim().toLowerCase();
            return Boolean(q) && metaText.includes(q);
          });
        if (!hasRoleSkillMatch && !hasMetaSkillMatch) return false;
      }
      if (!query) return true;
      const tokens = query.split(/\s+/).filter(Boolean);
      const fullHaystack = [
        project.title,
        project.description,
        project.category,
        project.official_label ?? '',
        ...project.roles.flatMap((role) => [role.role_title, ...role.required_skills]),
        getCompetitionSearchText(project.competition_meta),
      ]
        .join(' ')
        .toLowerCase();
      return tokens.every((token) => fullHaystack.includes(token));
    });

    return [...list].sort((a, b) => {
      const aOpen = openRoles(a).length > 0;
      const bOpen = openRoles(b).length > 0;
      if (aOpen !== bOpen) return bOpen ? 1 : -1;

      if (sort === 'newest') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sort === 'match') {
        return projectMatch(b, matchSkills) - projectMatch(a, matchSkills);
      }
      const boostDiff = Number(isProjectBoosted(b)) - Number(isProjectBoosted(a));
      if (boostDiff !== 0) return boostDiff;
      const proDiff = Number(isProjectPro(b)) - Number(isProjectPro(a));
      if (proDiff !== 0) return proDiff;
      return projectMatch(b, matchSkills) - projectMatch(a, matchSkills);
    });
  }, [category, freeOnly, heroTrack, isGuest, majorFilter, matchSkills, nearUcOnly, nonExpiredProjects, openOnly, posterOnly, query, quickFilter, selectedSkills, sort, verifiedOnly]);

  const visibleProjects = useMemo(
    () => (isGuest ? filtered.slice(0, GUEST_EXPLORE_LIMIT) : filtered),
    [filtered, isGuest]
  );
  const fadedTeaserProjects = useMemo(
    () =>
      isGuest
        ? filtered.slice(GUEST_EXPLORE_LIMIT, GUEST_EXPLORE_LIMIT + 2)
        : [],
    [filtered, isGuest]
  );
  const hiddenGuestCount = isGuest
    ? Math.max(0, filtered.length - visibleProjects.length)
    : 0;

  useEffect(() => {
    if (visibleProjects.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !visibleProjects.some((p) => p.id === selectedId)) {
      setSelectedId(visibleProjects[0].id);
    }
  }, [visibleProjects, selectedId]);

  const selectedProject =
    visibleProjects.find((p) => p.id === selectedId) ?? visibleProjects[0] ?? null;

  const boardStats = useMemo(() => {
    const openRoleTotal = nonExpiredProjects.reduce((total, project) => {
      if (project.status !== 'Open') return total;
      return total + project.roles.filter((role) => role.status === 'Open').length;
    }, 0);
    const campusTotal = new Set(
      nonExpiredProjects
        .filter((project) => project.status === 'Open' && openRoles(project).length > 0)
        .map((project) => project.university_id)
        .filter((id): id is string => Boolean(id))
    ).size;

    return { openRoleTotal, campusTotal };
  }, [nonExpiredProjects]);

  const activeFilterCount =
    (heroTrack !== 'all' ? 1 : 0) +
    (category !== 'All' ? 1 : 0) +
    (quickFilter ? 1 : 0) +
    (selectedSkills.length > 0 ? 1 : 0) +
    (openOnly ? 1 : 0) +
    (posterOnly ? 1 : 0) +
    (majorFilter !== 'all' ? 1 : 0) +
    (nearUcOnly ? 1 : 0) +
    (verifiedOnly ? 1 : 0) +
    (freeOnly ? 1 : 0) +
    (campusName ? 1 : 0) +
    (query ? 1 : 0);

  const advancedFilterCount =
    (selectedSkills.length > 0 ? 1 : 0) +
    (openOnly ? 1 : 0) +
    (posterOnly ? 1 : 0) +
    (majorFilter !== 'all' ? 1 : 0) +
    (nearUcOnly ? 1 : 0) +
    (verifiedOnly ? 1 : 0) +
    (freeOnly ? 1 : 0);

  const mobileSheetFilterCount =
    (heroTrack !== 'all' ? 1 : 0) +
    (category !== 'All' ? 1 : 0) +
    advancedFilterCount +
    (campusName ? 1 : 0) +
    (sort !== 'recommended' ? 1 : 0);

  const primarySelectedRole = useMemo(() => {
    if (!selectedProject) return null;
    const roles = openRoles(selectedProject);
    if (roles.length === 0) return null;
    if (matchSkills.length === 0) return roles[0];
    return [...roles].sort(
      (a, b) =>
        calculateSkillMatch(matchSkills, b.required_skills).scorePercentage -
        calculateSkillMatch(matchSkills, a.required_skills).scorePercentage
    )[0];
  }, [matchSkills, selectedProject]);

  const activeHeroTrackLabel = useMemo(
    () => (heroTrack === 'all' ? null : translateHeroTrack(heroTrack, language)),
    [heroTrack, language]
  );

  const resetFilters = () => {
    setSearchInput('');
    setQuery('');
    setHeroTrack('all');
    setMajorFilter('all');
    setNearUcOnly(false);
    setVerifiedOnly(false);
    setFreeOnly(false);
    setCategory('All');
    setQuickFilter(null);
    setSelectedSkills([]);
    setOpenOnly(false);
    setPosterOnly(false);
    setSort('recommended');
    onClearCampus?.();
  };

  return (
    <section id="opportunities-board" className="scroll-mt-24">
      <div className="container mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 sm:gap-6">
          <div>
            <h2 className="max-w-[24ch] text-balance text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-4xl">
              {isId ? 'Peran terbuka lintas kampus' : 'Open roles hiring across campuses'}
            </h2>
            <p className="mt-1.5 max-w-xl text-pretty text-sm text-[var(--text-secondary)] sm:mt-2">
              {isId
                ? 'Filter menurut kampus atau jalur, ketuk proyek mana saja untuk melihat peran terbuka, dan lamar tanpa kehilangan posisi.'
                : 'Filter by campus or track, tap any project to inspect open roles, and pitch without losing your place.'}
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-5 sm:gap-6">
            <div>
              <NumberTicker
                value={filtered.length}
                className="block text-2xl font-medium leading-none tabular-nums text-[var(--text-primary)]"
              />
              <p className="mt-1 text-xs text-[var(--text-muted)]">{isId ? 'Cocok' : 'Matching'}</p>
            </div>
            <div>
              <NumberTicker
                value={boardStats.openRoleTotal}
                className="block text-2xl font-medium leading-none tabular-nums text-[var(--text-primary)]"
              />
              <p className="mt-1 text-xs text-[var(--text-muted)]">{isId ? 'Peran terbuka' : 'Open roles'}</p>
            </div>
            <div>
              <NumberTicker
                value={boardStats.campusTotal}
                className="block text-2xl font-medium leading-none tabular-nums text-[var(--text-primary)]"
              />
              <p className="mt-1 text-xs text-[var(--text-muted)]">{isId ? 'Kampus' : 'Campuses'}</p>
            </div>
            <Link href="/opportunities" className="sf-link-inline min-h-[44px] pb-1 text-xs sm:min-h-0">
              {isId ? 'Lihat semua' : 'Full board'}
              <ArrowRight className="h-4 w-4 translate-x-[0.5px]" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Command & Filter Bar — scrolls naturally with the page */}
        <div className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-3 sm:mt-6 sm:p-3.5">
          {isGuest ? (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--sf-action)]">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    {isId ? 'Masuk untuk memakai filter & pencarian' : 'Sign in to use search & filters'}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {isId
                      ? 'Pratinjau terbatas ditampilkan. Masuk gratis untuk memfilter kampus, skill, dan membuka semua peluang.'
                      : 'Showing a limited preview. Sign in free to filter by campus, skills, and unlock all opportunities.'}
                  </p>
                </div>
              </div>
              <Link
                href="/login?mode=signin&next=/"
                className="sf-btn-primary h-9 shrink-0 px-3.5 text-xs"
              >
                {isId ? 'Masuk gratis' : 'Sign in free'}
              </Link>
            </div>
          ) : (
            <>
          {/* Mobile Compact Filter Bar (< lg) */}
          <div className="space-y-2 lg:hidden">
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden="true" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder={isId ? 'Cari proyek, peran, skill' : 'Search projects, roles, skills'}
                  aria-label={isId ? 'Cari proyek, peran, atau skill' : 'Search projects, roles, or skills'}
                  className="h-11 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] pl-9 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--sf-action)] focus:outline-none"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    aria-label={isId ? 'Hapus pencarian' : 'Clear search'}
                    className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"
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
                    ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/12 text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4 text-[var(--sf-action)]" aria-hidden="true" />
                <span>{isId ? 'Filter' : 'Filters'}</span>
                {mobileSheetFilterCount > 0 && (
                  <span className="sf-on-action inline-flex h-5 min-w-5 items-center justify-center rounded bg-[var(--sf-action)] px-1.5 text-[11px] font-bold tabular-nums">
                    {mobileSheetFilterCount}
                  </span>
                )}
              </button>
            </div>

            <div className="sf-no-scrollbar -mx-3 flex snap-x snap-mandatory items-center gap-2 overflow-x-auto px-3 pb-0.5">
              <button
                type="button"
                aria-pressed={quickFilter === null}
                onClick={() => setQuickFilter(null)}
                className={`inline-flex h-10 shrink-0 snap-start items-center rounded-md border px-3.5 text-xs font-medium transition-colors ${
                  quickFilter === null
                    ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/12 text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                }`}
              >
                {isId ? 'Semua jalur' : 'All tracks'}
              </button>
              {QUICK_FILTERS.map((filter) => (
                <TactileCheckPill
                  key={filter.id}
                  selected={quickFilter === filter.id}
                  onClick={() =>
                    setQuickFilter((current) => (current === filter.id ? null : filter.id))
                  }
                  className="h-10 snap-start"
                >
                  {translateRoleFilter(filter.id, language)}
                </TactileCheckPill>
              ))}
              {activeHeroTrackLabel && (
                <button
                  type="button"
                  onClick={() => setHeroTrack('all')}
                  className="inline-flex h-10 shrink-0 snap-start items-center gap-1.5 rounded-md border border-[var(--sf-action)]/40 bg-[var(--sf-action)]/10 px-3 text-xs font-medium text-[var(--text-primary)]"
                >
                  <span>{activeHeroTrackLabel}</span>
                  <X className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                </button>
              )}
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex h-10 shrink-0 snap-start items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs font-medium text-[var(--text-secondary)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Desktop Simplified 2-Row Filter Bar (lg:) */}
          <div className="hidden lg:block">
            <CommandSearchBar
              value={searchInput}
              onChange={setSearchInput}
              onClear={() => setSearchInput('')}
              placeholder={isId ? 'Cari proyek, peran, atau skill (tekan /)' : 'Search projects, roles, or skills (press /)'}
              activeFilterCount={activeFilterCount}
            >
              <SearchableSelect
                size="sm"
                value={campusId === 'all' ? '' : campusId}
                onChange={(next) => {
                  if (!next) onClearCampus?.();
                  else onSelectCampus?.(next);
                }}
                options={campusSelectOptions}
                searchPlaceholder={isId ? 'Cari kampus...' : 'Search campuses...'}
                ariaLabel={isId ? 'Filter berdasarkan kampus' : 'Filter by campus'}
              />

              <SearchableSelect
                size="sm"
                value={category}
                onChange={(next) => {
                  setCategory(next);
                  setHeroTrack('all');
                  setMajorFilter('all');
                  setNearUcOnly(false);
                  setVerifiedOnly(false);
                  setFreeOnly(false);
                }}
                options={categoryOptions}
                searchPlaceholder={isId ? 'Cari kategori...' : 'Search categories...'}
                ariaLabel={isId ? 'Filter berdasarkan kategori' : 'Filter by category'}
              />

              <CustomSelect
                size="sm"
                searchable={false}
                value={sort}
                onChange={(val) => setSort(val as typeof sort)}
                options={sortOptions}
                ariaLabel={isId ? 'Urutkan proyek' : 'Sort projects'}
              />

              <button
                type="button"
                aria-expanded={moreFiltersOpen}
                onClick={() => setMoreFiltersOpen((prev) => !prev)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
                  moreFiltersOpen || advancedFilterCount > 0
                    ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/12 text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
                <span>{isId ? 'Filter' : 'Filters'}</span>
                {advancedFilterCount > 0 && (
                  <span className="sf-on-action inline-flex h-4 min-w-4 items-center justify-center rounded bg-[var(--sf-action)] px-1 text-[10px] font-bold tabular-nums">
                    {advancedFilterCount}
                  </span>
                )}
              </button>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex h-9 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
              )}
            </CommandSearchBar>

            {/* Row 2: Compact Quick Track Pills */}
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-pressed={quickFilter === null}
                onClick={() => setQuickFilter(null)}
                className={`inline-flex h-8 items-center rounded-md border px-2.5 text-xs font-medium transition-colors ${
                  quickFilter === null
                    ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/12 text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isId ? 'Semua jalur' : 'All tracks'}
              </button>
              {QUICK_FILTERS.map((filter) => (
                <TactileCheckPill
                  key={filter.id}
                  selected={quickFilter === filter.id}
                  onClick={() =>
                    setQuickFilter((current) => (current === filter.id ? null : filter.id))
                  }
                >
                  {translateRoleFilter(filter.id, language)}
                </TactileCheckPill>
              ))}
              {activeHeroTrackLabel && (
                <button
                  type="button"
                  onClick={() => setHeroTrack('all')}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--sf-action)]/40 bg-[var(--sf-action)]/10 px-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--sf-action)]/16"
                >
                  <span>{activeHeroTrackLabel}</span>
                  <X className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Expandable Advanced Filters Drawer (closed by default) */}
            {moreFiltersOpen && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                <SkillCombobox
                  compact
                  maxChipsPreview={2}
                  value={selectedSkills}
                  onChange={setSelectedSkills}
                  placeholder={isId ? 'Filter skill...' : 'Filter skills...'}
                  ariaLabel={isId ? 'Filter proyek berdasarkan skill' : 'Filter projects by skills'}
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
                <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-[var(--border-subtle)]" />
                <TactileCheckPill
                  selected={openOnly}
                  onClick={() => setOpenOnly((prev) => !prev)}
                >
                  {isId ? 'Proyek terbuka' : 'Open projects'}
                </TactileCheckPill>
                <TactileCheckPill
                  selected={posterOnly}
                  onClick={() => setPosterOnly((prev) => !prev)}
                >
                  <FileImage className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId ? 'Hanya poster' : 'Posters only'}
                </TactileCheckPill>
                <TactileCheckPill
                  selected={nearUcOnly}
                  onClick={() => setNearUcOnly((prev) => !prev)}
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId ? 'Dekat UC · Jatim' : 'Near UC'}
                </TactileCheckPill>
                <TactileCheckPill
                  selected={verifiedOnly}
                  onClick={() => setVerifiedOnly((prev) => !prev)}
                >
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId ? 'Terverifikasi' : 'Verified'}
                </TactileCheckPill>
                <TactileCheckPill
                  selected={freeOnly}
                  onClick={() => setFreeOnly((prev) => !prev)}
                >
                  <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId ? 'Gratis' : 'Free'}
                </TactileCheckPill>
              </div>
            )}
          </div>
            </>
          )}
        </div>

        {/* Master-Detail Studio Inspector */}
        {showDelayedSkeleton ? (
          <div className="mt-6 grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <DashboardListSkeleton rows={5} />
            </div>
            <div className="lg:col-span-5">
              <DashboardListSkeleton rows={3} />
            </div>
          </div>
        ) : isLoading ? (
          <div className="mt-6 min-h-[280px]" aria-busy="true" />
        ) : filtered.length === 0 ? (
          <div className="mt-6 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
            {projects.length === 0 && activeFilterCount === 0 ? (
              <>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {isId ? 'Belum ada peran terbuka' : 'No open roles yet'}
                </h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {isId
                    ? 'Buat lowongan pertama untuk kepanitiaan, organisasi, atau tim kampusmu.'
                    : 'Post the first opening for your campus committee, organization, or team.'}
                </p>
                <Link href="/projects/create" className="sf-btn-primary mt-5 h-10 px-4 text-xs">
                  {isId ? 'Buka Lowongan' : 'Post an Opening'}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </>
            ) : (
              <>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {isId ? 'Tidak ada proyek yang sesuai filter' : 'No projects match those filters'}
                </h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {isId
                    ? 'Coba kategori atau kampus lain, atau hapus kata pencarianmu.'
                    : 'Try another category, campus, or clear your search query.'}
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="sf-btn-secondary mt-5 h-9 text-xs"
                >
                  {isId ? 'Reset filter' : 'Reset filters'}
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="mt-6 grid gap-5 lg:grid-cols-12 lg:items-start">
            {/* Left Pane: Clean Opportunity List */}
            <div className="lg:col-span-7">
              <HairlineCard className="overflow-hidden">
                <div className="hidden grid-cols-[minmax(0,1fr)_88px] items-center gap-3 border-b border-[var(--border-subtle)] bg-[var(--sf-surface-subtle)] px-4 py-2.5 text-xs font-medium text-[var(--text-muted)] sm:grid sm:px-5">
                  <span>{isId ? 'Proyek & peran terbuka' : 'Project & open roles'}</span>
                  <span className="text-right">{isId ? 'Cocok' : 'Fit'}</span>
                </div>

                <div className="divide-y divide-[var(--border-subtle)]">
                  {visibleProjects.map((project) => {
                    const university = campusFor(project);
                    const roles = openRoles(project);
                    const match = projectMatch(project, matchSkills);
                    const boosted = isProjectBoosted(project);
                    const pro = isProjectPro(project);
                    const isSelected = selectedProject?.id === project.id;

                    return (
                      <button
                        key={project.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(project.id);
                          if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                            setMobileDetailOpen(true);
                          }
                        }}
                        aria-pressed={isSelected}
                        className={`group relative flex w-full items-center gap-3 px-4 py-4 text-left transition-colors sm:px-5 ${
                          boosted
                            ? isSelected
                              ? 'bg-amber-500/[0.09]'
                              : 'bg-amber-500/[0.04] hover:bg-amber-500/[0.08]'
                            : isSelected
                              ? 'bg-[var(--bg-elevated)]/80'
                              : pro
                                ? 'bg-[var(--sf-gold)]/[0.04] hover:bg-[var(--bg-elevated)]/50'
                                : 'hover:bg-[var(--bg-elevated)]/45'
                        }`}
                      >

                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="line-clamp-2 text-sm font-semibold text-[var(--text-primary)] sm:line-clamp-1 sm:truncate">
                              {project.title}
                            </span>
                            {boosted && (
                              <span className="inline-flex items-center gap-1 rounded border border-amber-500/45 bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-[var(--sf-gold)]">
                                <Zap className="h-3 w-3" aria-hidden="true" />
                                {isId ? 'Disorot' : 'Boosted'}
                              </span>
                            )}
                            {pro && <ProProjectPill compact />}
                            <CategoryPill category={project.category} />
                            {isValidMediaUrl(project.poster_url) && (
                                <span className="inline-flex items-center gap-1 rounded border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--sf-text-muted)]">
                                  <FileImage className="h-3 w-3" aria-hidden="true" />
                                  Poster
                                </span>
                              )}
                          </span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                            <CampusStamp code={university?.short_name} />
                            <span className="tabular-nums">
                              {isId
                                ? `${roles.length} peran terbuka`
                                : `${roles.length} open ${roles.length === 1 ? 'role' : 'roles'}`}
                            </span>
                            {project.time_commitment && (
                              <>
                                <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                                <span>{project.time_commitment}</span>
                              </>
                            )}
                          </span>
                        </span>

                        <span className="flex shrink-0 items-center gap-2">
                          <span
                            className={`font-mono text-xs font-semibold tabular-nums ${
                              match >= 60
                                ? 'text-[var(--sf-emerald-soft)]'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            {match > 0 ? `${match}%` : '—'}
                          </span>
                          <ChevronRight
                            className={`h-4 w-4 transition-transform ${
                              isSelected
                                ? 'translate-x-0.5 text-[var(--sf-action)]'
                                : 'text-[var(--text-muted)] group-hover:translate-x-0.5'
                            }`}
                            aria-hidden="true"
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>
                {isGuest && hiddenGuestCount > 0 && (
                  <div className="relative overflow-hidden border-t border-[var(--border-subtle)]">
                    {/* Faded teaser rows dissolving to black */}
                    {fadedTeaserProjects.length > 0 && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none select-none divide-y divide-[var(--border-subtle)] opacity-55 blur-[1px]"
                      >
                        {fadedTeaserProjects.map((project) => {
                          const university = campusFor(project);
                          const roles = openRoles(project);
                          return (
                            <div key={`teaser-${project.id}`} className="px-4 py-4 sm:px-5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                                  {project.title}
                                </span>
                                <CategoryPill category={project.category} />
                              </div>
                              <div className="mt-1.5 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                                <CampusStamp code={university?.short_name} />
                                <span>
                                  {isId
                                    ? `${roles.length} peran terbuka`
                                    : `${roles.length} open ${roles.length === 1 ? 'role' : 'roles'}`}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Fade-to-black curtain with sign-in unlock prompt */}
                    <div
                      className={`${
                        fadedTeaserProjects.length > 0
                          ? 'absolute inset-0 flex flex-col items-center justify-end bg-gradient-to-b from-black/20 via-black/85 to-black px-5 pb-6 pt-14 text-center'
                          : 'flex flex-col items-center justify-center bg-gradient-to-b from-black/80 to-black px-5 py-7 text-center'
                      }`}
                    >
                      <div className="inline-flex items-center gap-2 text-xs font-semibold text-white sm:text-sm">
                        <Lock className="h-4 w-4 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
                        <span>
                          {isId
                            ? `Masuk untuk membuka +${hiddenGuestCount} peluang lainnya`
                            : `Sign in to unlock +${hiddenGuestCount} more opportunities`}
                        </span>
                      </div>
                      <p className="mt-1 max-w-sm text-[11px] text-neutral-300">
                        {isId
                          ? 'Semua peluang & filter akan terbuka otomatis setelah kamu masuk gratis.'
                          : 'All opportunities and filters unlock automatically when you sign in for free.'}
                      </p>
                      <Link
                        href="/login?mode=signin&next=/opportunities"
                        className="sf-btn-primary mt-3.5 h-9 px-4 text-xs"
                      >
                        {isId ? 'Masuk untuk membuka' : 'Sign in to unlock'}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                )}
              </HairlineCard>
            </div>

            {/* Right Pane: Independently Scrollable Live Project & Role Inspector (desktop lg: only; mobile uses bottom sheet) */}
            {selectedProject && (
              <div className="hidden lg:col-span-5 lg:sticky lg:top-[72px] lg:block lg:max-h-[calc(100vh-5.5rem)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
                <div
                  key={selectedProject.id}
                  className={`sf-tab-enter sf-surface rounded-2xl p-5 sm:p-6 ${
                    isProjectBoosted(selectedProject)
                      ? 'border border-amber-500/50 bg-amber-500/[0.04]'
                      : isProjectPro(selectedProject)
                        ? 'sf-pro-card'
                        : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <CampusStamp code={campusFor(selectedProject)?.short_name} />
                      <CategoryPill category={selectedProject.category} />
                      {isProjectBoosted(selectedProject) && (
                        <span className="inline-flex items-center gap-1 rounded border border-amber-500/45 bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-[var(--sf-gold)]">
                          <Zap className="h-3 w-3" aria-hidden="true" />
                          {isId ? 'Disorot' : 'Boosted'}
                        </span>
                      )}
                      {isProjectPro(selectedProject) && <ProProjectPill compact />}
                    </div>
                    <Link
                      href={`/projects/${selectedProject.id}`}
                      className="sf-link-inline text-xs"
                    >
                      {isId ? 'Halaman penuh' : 'Full page'}
                      <ArrowRight className="h-3.5 w-3.5 translate-x-[0.5px]" aria-hidden="true" />
                    </Link>
                  </div>

                  <h3 className="mt-4 text-balance text-xl font-semibold leading-snug text-[var(--text-primary)]">
                    {selectedProject.title}
                  </h3>

                  {/* Creator + Computed Trust Score */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/profile/${selectedProject.creator_id}`}
                      className="group flex min-w-0 items-center gap-2"
                    >
                      <ProfileAvatar
                        url={
                          viewerProfile?.id === selectedProject.creator_id
                            ? viewerProfile.avatar_url || selectedProject.creator?.avatar_url
                            : selectedProject.creator?.avatar_url
                        }
                        name={selectedProject.creator?.full_name}
                        size={26}
                        className="shrink-0 rounded-full"
                      />
                      <span className="truncate text-xs font-medium text-[var(--text-secondary)] transition-colors group-hover:text-[var(--sf-action)] group-hover:underline">
                        {selectedProject.creator?.full_name || (isId ? 'Mahasiswa Kampus' : 'Campus Student')}
                      </span>
                    </Link>
                    {selectedProject.creator?.trust_score != null &&
                      (selectedProject.creator?.vouch_count ?? 0) > 0 && (
                        <span className="inline-flex items-center gap-1 rounded border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--sf-emerald-soft)]">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          {isId
                            ? `${selectedProject.creator.trust_score}% Kepercayaan (${selectedProject.creator.vouch_count})`
                            : `${selectedProject.creator.trust_score}% Trust (${selectedProject.creator.vouch_count})`}
                        </span>
                      )}
                  </div>

                  <p className="mt-4 text-pretty text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-4">
                    {selectedProject.description}
                  </p>

                  {isValidMediaUrl(selectedProject.poster_url) && (
                    <div className="mt-4">
                      <InteractivePosterFrame
                        src={selectedProject.poster_url.trim()}
                        alt={`${selectedProject.title} poster`}
                        title={selectedProject.title}
                        fallbackUrl={
                          selectedProject.cta_url ||
                          selectedProject.competition_meta?.registration_url
                        }
                        fallbackLabel={selectedProject.cta_label}
                        imgClassName="max-h-56"
                        onOpenLightbox={() =>
                          setPosterLightbox({
                            src: selectedProject.poster_url!.trim(),
                            title: selectedProject.title,
                            fallbackUrl:
                              selectedProject.cta_url ||
                              selectedProject.competition_meta?.registration_url,
                            fallbackLabel: selectedProject.cta_label,
                          })
                        }
                      />
                    </div>
                  )}

                  {selectedProject.competition_meta && (
                    <div className="mt-4">
                      <CompetitionMetaPanel
                        meta={selectedProject.competition_meta}
                        variant="full"
                      />
                    </div>
                  )}

                  {/* Meta Strip */}
                  <div className="mt-4 flex flex-wrap items-center gap-4 border-y border-[var(--border-subtle)] py-3 text-xs text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {selectedProject.time_commitment?.trim() || (isId ? 'Fleksibel' : 'Flexible')}
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      {selectedProject.team_size
                        ? isId
                          ? `${selectedProject.team_size} mahasiswa`
                          : `${selectedProject.team_size} students`
                        : isId
                          ? 'Tim kecil'
                          : 'Small squad'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatProjectDeadline(
                        selectedProject.application_deadline,
                        getLocaleTag(language)
                      ) ?? (isId ? 'Fleksibel' : 'Rolling')}
                    </span>
                  </div>

                  {/* Open Roles inside Selected Project — Flat Hairline Rows (no nested cards) */}
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
                      {isId ? 'Peran terbuka' : 'Open roles'} ({openRoles(selectedProject).length})
                    </p>
                    {openRoles(selectedProject).length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        {isId
                          ? 'Semua peran di proyek ini sudah terisi.'
                          : 'All roles in this project are currently filled.'}
                      </p>
                    ) : (
                      <div className="divide-y divide-[var(--sf-border)]">
                        {openRoles(selectedProject).map((role) => {
                          const fit = calculateSkillMatch(matchSkills, role.required_skills);
                          return (
                            <div key={role.id} className="py-3 first:pt-1 last:pb-0">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                                    {role.role_title}
                                  </p>
                                  {matchSkills.length > 0 && (
                                    <p className="mt-0.5 font-mono text-[11px] font-medium tabular-nums text-[var(--sf-emerald-soft)]">
                                      {isId
                                        ? `${fit.scorePercentage}% kecocokan skill (${fit.matchedCount}/${fit.totalCount})`
                                        : `${fit.scorePercentage}% skill match (${fit.matchedCount}/${fit.totalCount})`}
                                    </p>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setApplyTarget({ project: selectedProject, role })
                                  }
                                  className="sf-btn-primary h-8 shrink-0 rounded-md px-3 text-xs cursor-pointer"
                                >
                                  {isId ? 'Lamar Cepat' : 'Quick Apply'}
                                </button>
                              </div>
                              {role.required_skills.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1">
                                  {role.required_skills.slice(0, 5).map((skill) => (
                                    <span
                                      key={skill}
                                      className="rounded bg-[var(--sf-surface-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                                    >
                                      {skill}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mobile Filters Bottom Sheet */}
      <MobileSheet
        open={!isGuest && mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        variant="bottom"
        title={isId ? 'Filter proyek' : 'Filter projects'}
        subtitle={
          isId
            ? `${filtered.length} proyek cocok`
            : `${filtered.length} matching ${filtered.length === 1 ? 'project' : 'projects'}`
        }
        footer={
          <div className="grid grid-cols-[auto_1fr] gap-2.5">
            <button
              type="button"
              onClick={resetFilters}
              className="sf-btn-secondary h-11 px-4 text-xs"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="sf-btn-primary h-11 w-full text-xs"
            >
              {isId
                ? `Tampilkan ${filtered.length} proyek`
                : `Show ${filtered.length} ${filtered.length === 1 ? 'project' : 'projects'}`}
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
              value={campusId === 'all' ? '' : campusId}
              onChange={(next) => {
                if (!next) onClearCampus?.();
                else onSelectCampus?.(next);
              }}
              options={campusSelectOptions}
              searchPlaceholder={isId ? 'Cari kampus...' : 'Search campuses...'}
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
              value={category}
              onChange={(next) => {
                setCategory(next);
                setHeroTrack('all');
                setMajorFilter('all');
                setNearUcOnly(false);
                setVerifiedOnly(false);
                setFreeOnly(false);
              }}
              options={categoryOptions}
              searchPlaceholder={isId ? 'Cari kategori...' : 'Search categories...'}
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
              value={sort}
              onChange={(val) => setSort(val as typeof sort)}
              options={sortOptions}
              ariaLabel={isId ? 'Urutkan proyek' : 'Sort projects'}
              className="w-full"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              {isId ? 'Jurusan' : 'Major'}
            </label>
            <CustomSelect
              size="md"
              searchable={false}
              value={majorFilter}
              onChange={(val) => setMajorFilter(val as 'all' | CompetitionMajorDivision)}
              options={majorDivisionOptions}
              ariaLabel={isId ? 'Filter berdasarkan jurusan' : 'Filter by major'}
              className="w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              aria-pressed={openOnly}
              onClick={() => setOpenOnly((prev) => !prev)}
              className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors ${
                openOnly
                  ? 'border-[var(--sf-emerald)]/40 bg-[var(--sf-emerald)]/12 text-[var(--sf-emerald-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]'
              }`}
            >
              {isId ? 'Proyek terbuka' : 'Open projects'}
            </button>
            <button
              type="button"
              aria-pressed={posterOnly}
              onClick={() => setPosterOnly((prev) => !prev)}
              className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors ${
                posterOnly
                  ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/12 text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]'
              }`}
            >
              <FileImage className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {isId ? 'Hanya poster' : 'Posters only'}
            </button>
            <button
              type="button"
              aria-pressed={nearUcOnly}
              onClick={() => setNearUcOnly((prev) => !prev)}
              className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors ${
                nearUcOnly
                  ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/12 text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]'
              }`}
            >
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {isId ? 'Dekat UC · Jatim' : 'Near UC'}
            </button>
            <button
              type="button"
              aria-pressed={verifiedOnly}
              onClick={() => setVerifiedOnly((prev) => !prev)}
              className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors ${
                verifiedOnly
                  ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/12 text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]'
              }`}
            >
              <BadgeCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {isId ? 'Terverifikasi' : 'Verified'}
            </button>
            <button
              type="button"
              aria-pressed={freeOnly}
              onClick={() => setFreeOnly((prev) => !prev)}
              className={`col-span-2 inline-flex h-11 items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors ${
                freeOnly
                  ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/12 text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]'
              }`}
            >
              <Ticket className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {isId ? 'Gratis' : 'Free'}
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">Skill</label>
            <SkillCombobox
              compact
              maxChipsPreview={3}
              value={selectedSkills}
              onChange={setSelectedSkills}
              placeholder={isId ? 'Filter berdasarkan skill...' : 'Filter by skills...'}
              ariaLabel={isId ? 'Filter proyek berdasarkan skill' : 'Filter projects by skills'}
              className="w-full"
            />
          </div>
        </div>
      </MobileSheet>

      {/* Mobile Project Detail Bottom Sheet (< lg) */}
      <MobileSheet
        open={mobileDetailOpen && Boolean(selectedProject)}
        onClose={() => setMobileDetailOpen(false)}
        variant="bottom"
        title={selectedProject?.title}
        subtitle={
          selectedProject
            ? `${campusFor(selectedProject)?.short_name ?? (isId ? 'Kampus' : 'Campus')} · ${translateCategory(selectedProject.category, language)}`
            : undefined
        }
        headerExtra={
          selectedProject ? (
            <Link
              href={`/projects/${selectedProject.id}`}
              onClick={() => setMobileDetailOpen(false)}
              className="inline-flex h-10 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs font-semibold text-[var(--text-primary)]"
            >
              {isId ? 'Halaman penuh' : 'Full page'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null
        }
        footer={
          selectedProject && primarySelectedRole ? (
            <div className="grid grid-cols-[1fr_auto] items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileDetailOpen(false);
                  setApplyTarget({ project: selectedProject, role: primarySelectedRole });
                }}
                className="sf-btn-primary h-11 w-full text-xs"
              >
                <span className="truncate">
                  {isId ? 'Lamar Cepat' : 'Quick Apply'} · {primarySelectedRole.role_title}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
              <Link
                href={`/projects/${selectedProject.id}`}
                onClick={() => setMobileDetailOpen(false)}
                className="sf-btn-secondary h-11 whitespace-nowrap px-3.5 text-xs"
              >
                {isId ? 'Detail' : 'Details'}
              </Link>
            </div>
          ) : selectedProject ? (
            <Link
              href={`/projects/${selectedProject.id}`}
              onClick={() => setMobileDetailOpen(false)}
              className="sf-btn-primary h-11 w-full text-xs"
            >
              {isId ? 'Buka halaman proyek' : 'Open project page'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : null
        }
      >
        {selectedProject && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <CampusStamp code={campusFor(selectedProject)?.short_name} />
              <CategoryPill category={selectedProject.category} />
              {isProjectBoosted(selectedProject) && (
                <span className="inline-flex items-center gap-1 rounded border border-amber-500/45 bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-[var(--sf-gold)]">
                  <Zap className="h-3 w-3" aria-hidden="true" />
                  {isId ? 'Disorot' : 'Boosted'}
                </span>
              )}
              {isProjectPro(selectedProject) && <ProProjectPill compact />}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                href={`/profile/${selectedProject.creator_id}`}
                onClick={() => setMobileDetailOpen(false)}
                className="group flex min-w-0 items-center gap-2"
              >
                <ProfileAvatar
                  url={
                    viewerProfile?.id === selectedProject.creator_id
                      ? viewerProfile.avatar_url || selectedProject.creator?.avatar_url
                      : selectedProject.creator?.avatar_url
                  }
                  name={selectedProject.creator?.full_name}
                  size={28}
                  className="shrink-0 rounded-full"
                />
                <span className="truncate text-xs font-medium text-[var(--text-secondary)]">
                  {selectedProject.creator?.full_name || (isId ? 'Mahasiswa Kampus' : 'Campus Student')}
                </span>
              </Link>
              {selectedProject.creator?.trust_score != null &&
              (selectedProject.creator?.vouch_count ?? 0) > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--sf-emerald-soft)]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId
                    ? `${selectedProject.creator.trust_score}% Kepercayaan (${selectedProject.creator.vouch_count})`
                    : `${selectedProject.creator.trust_score}% Trust (${selectedProject.creator.vouch_count})`}
                </span>
              ) : (
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  {isId ? 'Builder baru' : 'New builder'}
                </span>
              )}
            </div>

            <p className="text-pretty text-sm leading-relaxed text-[var(--text-secondary)]">
              {selectedProject.description}
            </p>

            {isValidMediaUrl(selectedProject.poster_url) && (
              <InteractivePosterFrame
                src={selectedProject.poster_url.trim()}
                alt={`${selectedProject.title} poster`}
                title={selectedProject.title}
                fallbackUrl={
                  selectedProject.cta_url ||
                  selectedProject.competition_meta?.registration_url
                }
                fallbackLabel={selectedProject.cta_label}
                imgClassName="max-h-60"
                onOpenLightbox={() =>
                  setPosterLightbox({
                    src: selectedProject.poster_url!.trim(),
                    title: selectedProject.title,
                    fallbackUrl:
                      selectedProject.cta_url ||
                      selectedProject.competition_meta?.registration_url,
                    fallbackLabel: selectedProject.cta_label,
                  })
                }
              />
            )}

            {selectedProject.competition_meta && (
              <CompetitionMetaPanel
                meta={selectedProject.competition_meta}
                variant="full"
              />
            )}

            <div className="flex flex-wrap items-center gap-4 border-y border-[var(--border-subtle)] py-3 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {selectedProject.time_commitment?.trim() || (isId ? 'Fleksibel' : 'Flexible')}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {selectedProject.team_size
                  ? isId
                    ? `${selectedProject.team_size} mahasiswa`
                    : `${selectedProject.team_size} students`
                  : isId
                    ? 'Tim kecil'
                    : 'Small squad'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {formatProjectDeadline(
                  selectedProject.application_deadline,
                  getLocaleTag(language)
                ) ?? (isId ? 'Fleksibel' : 'Rolling')}
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                {isId ? 'Peran terbuka' : 'Open roles'} ({openRoles(selectedProject).length})
              </p>
              {openRoles(selectedProject).length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  {isId
                    ? 'Semua peran di proyek ini sudah terisi.'
                    : 'All roles in this project are currently filled.'}
                </p>
              ) : (
                <div className="divide-y divide-[var(--sf-border)]">
                  {openRoles(selectedProject).map((role) => {
                    const fit = calculateSkillMatch(matchSkills, role.required_skills);
                    return (
                      <div key={role.id} className="py-3 first:pt-1 last:pb-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[var(--text-primary)]">
                              {role.role_title}
                            </p>
                            {matchSkills.length > 0 && (
                              <p className="mt-0.5 font-mono text-[11px] font-medium tabular-nums text-[var(--sf-emerald-soft)]">
                                {isId
                                  ? `${fit.scorePercentage}% kecocokan skill (${fit.matchedCount}/${fit.totalCount})`
                                  : `${fit.scorePercentage}% skill match (${fit.matchedCount}/${fit.totalCount})`}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setMobileDetailOpen(false);
                              setApplyTarget({ project: selectedProject, role });
                            }}
                            className="sf-btn-primary h-9 shrink-0 rounded-md px-3.5 text-xs"
                          >
                            {isId ? 'Lamar' : 'Apply'}
                          </button>
                        </div>
                        {role.required_skills.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {role.required_skills.slice(0, 6).map((skill) => (
                              <span
                                key={skill}
                                className="max-w-full truncate rounded bg-[var(--sf-surface-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </MobileSheet>

      {posterLightbox && (
        <PosterLightboxModal
          isOpen
          src={posterLightbox.src}
          alt={`${posterLightbox.title} poster`}
          title={posterLightbox.title}
          fallbackUrl={posterLightbox.fallbackUrl}
          fallbackLabel={posterLightbox.fallbackLabel}
          onClose={() => setPosterLightbox(null)}
        />
      )}

      {applyTarget && (
        <RoleApplyModal
          isOpen
          role={applyTarget.role}
          project={applyTarget.project}
          onClose={() => setApplyTarget(null)}
          onSuccess={() => {
            setApplyTarget(null);
            onRefresh?.();
          }}
        />
      )}
    </section>
  );
}
