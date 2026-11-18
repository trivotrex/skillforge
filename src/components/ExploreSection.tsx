'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, ChevronRight, Pause, Play } from 'lucide-react';
import type { ProjectWithRoles } from '@/types/database';
import { CategoryPill } from '@/components/ui/CategoryPill';
import { ProProjectPill } from '@/components/subscription/ProProjectPill';
import { CommandSearchBar, SegmentedSwitcher } from '@/components/ui/designeer-controls';
import { BorderBeam, NumberTicker } from '@/components/ui/magic-primitives';
import { HairlineCard, HairlineDivider } from '@/components/ui/hairline-primitives';
import { TactileCheckPill } from '@/components/ui/uiverse-micro';
import { LivePulseDot } from '@/components/ui/uiverse-micro';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { useMotionPreference } from '@/components/motion/MotionProvider';

const CATEGORIES = ['All', 'Hackathon Team', 'Student Project', 'Club/UKM', 'Campus Startup', 'Campus Event'];
const QUICK_FILTERS = [
  { id: 'Open Only', skills: [] },
  { id: 'Frontend', skills: ['react', 'vue', 'next', 'typescript', 'javascript', 'frontend', 'css', 'tailwind'] },
  { id: 'Backend', skills: ['node', 'express', 'go', 'java', 'python', 'backend', 'api', 'sql', 'postgres'] },
  { id: 'UI/UX', skills: ['figma', 'ui', 'ux', 'design', 'prototype'] },
  { id: 'AI/Data', skills: ['ai', 'ml', 'data', 'pandas', 'tensorflow', 'pytorch', 'sql'] },
  { id: 'Business', skills: ['business', 'marketing', 'sales', 'finance', 'product', 'sponsor'] },
] as const;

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
  onSelectCampus,
  onClearCampus,
}: ExploreSectionProps) {
  const router = useRouter();
  const { reduced } = useMotionPreference();
  const [mode, setMode] = useState<'list' | 'carousel'>('list');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [quickFilter, setQuickFilter] = useState<string | null>(null);
  const [sort, setSort] = useState<'recommended' | 'match' | 'newest'>('recommended');
  const [isZooming, setIsZooming] = useState(false);
  const dragRef = useRef<{ x: number; active: number } | null>(null);
  const draggedRef = useRef(false);
  const zoomTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const resetZoom = () => setIsZooming(false);
    resetZoom();
    window.addEventListener('pageshow', resetZoom);
    return () => {
      window.removeEventListener('pageshow', resetZoom);
      if (zoomTimerRef.current) window.clearTimeout(zoomTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(searchInput.trim().toLowerCase()), 150);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const filtered = useMemo(() => {
    const list = projects.filter((project) => {
      if (category !== 'All' && project.category !== category) return false;
      if (quickFilter) {
        if (quickFilter === 'Open Only') {
          if (project.status !== 'Open') return false;
        } else {
          const filter = QUICK_FILTERS.find((item) => item.id === quickFilter);
          const haystack = project.roles
            .flatMap((role) => [role.role_title, ...role.required_skills])
            .join(' ')
            .toLowerCase();
          if (filter && !filter.skills.some((skill) => haystack.includes(skill))) return false;
        }
      }
      if (!query) return true;
      return (
        project.title.toLowerCase().includes(query) ||
        project.description.toLowerCase().includes(query) ||
        project.roles.some(
          (role) =>
            role.role_title.toLowerCase().includes(query) ||
            role.required_skills.some((skill) => skill.toLowerCase().includes(query))
        )
      );
    });

    return [...list].sort((a, b) => {
      if (sort === 'newest') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sort === 'match') {
        return projectMatch(b, matchSkills) - projectMatch(a, matchSkills);
      }
      const proDiff = Number(isProjectPro(b)) - Number(isProjectPro(a));
      if (proDiff !== 0) return proDiff;
      return projectMatch(b, matchSkills) - projectMatch(a, matchSkills);
    });
  }, [category, matchSkills, projects, query, quickFilter, sort]);

  useEffect(() => {
    if (!isPlaying || mode !== 'carousel' || reduced || filtered.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % filtered.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [filtered.length, isPlaying, mode, reduced]);

  useEffect(() => {
    setActiveIndex(0);
  }, [category, query, quickFilter, sort]);

  useEffect(() => {
    if (activeIndex > filtered.length - 1) {
      setActiveIndex(Math.max(0, filtered.length - 1));
    }
  }, [activeIndex, filtered.length]);

  const activeProject = filtered[activeIndex];

  const boardStats = useMemo(() => {
    const openRoleTotal = projects.reduce((total, project) => {
      if (project.status !== 'Open') return total;
      return total + project.roles.filter((role) => role.status === 'Open').length;
    }, 0);
    const campusTotal = new Set(
      projects
        .map((project) => project.university_id)
        .filter((id): id is string => Boolean(id))
    ).size;

    return { openRoleTotal, campusTotal };
  }, [projects]);

  const openCarousel = (index: number) => {
    if (draggedRef.current) {
      draggedRef.current = false;
      return;
    }
    setIsPlaying(false);
    setActiveIndex(index);
    setMode('carousel');
  };

  const zoomInto = (project: ProjectWithRoles) => {
    setIsPlaying(false);
    if (reduced) {
      router.push(`/projects/${project.id}`);
      return;
    }
    setIsZooming(true);
    zoomTimerRef.current = window.setTimeout(() => router.push(`/projects/${project.id}`), 380);
  };

  const handleCardClick = (index: number) => {
    if (draggedRef.current) {
      draggedRef.current = false;
      return;
    }
    setIsPlaying(false);
    if (index !== activeIndex) {
      setActiveIndex(index);
      return;
    }
    zoomInto(filtered[index]);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    setIsPlaying(false);
    dragRef.current = { x: event.clientX, active: activeIndex };
    draggedRef.current = false;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    if (Math.abs(event.clientX - dragRef.current.x) > 8) draggedRef.current = true;
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const delta = event.clientX - dragRef.current.x;
    setIsPlaying(false);
    if (delta < -56) {
      setActiveIndex((index) => (index === filtered.length - 1 ? 0 : index + 1));
    }
    if (delta > 56) {
      setActiveIndex((index) => (index === 0 ? filtered.length - 1 : index - 1));
    }
    dragRef.current = null;
  };

  return (
    <section id="opportunities-board" className="scroll-mt-24">
      <div className="container mx-auto max-w-6xl px-4 py-14">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
              <LivePulseDot tone="emerald" />
              02 / Live opportunity board
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-[-0.045em] text-[var(--text-primary)] sm:text-4xl">
              Scan the board.
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
              Search every open role, filter by the skills you actually want to use, then open the
              card that fits.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-5 sm:gap-7">
            <div>
              <NumberTicker
                value={filtered.length}
                className="block text-3xl font-black leading-none text-[var(--text-primary)]"
              />
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Matching projects
              </p>
            </div>
            <div>
              <NumberTicker
                value={boardStats.openRoleTotal}
                className="block text-3xl font-black leading-none text-[var(--text-primary)]"
              />
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Open roles
              </p>
            </div>
            <div>
              <NumberTicker
                value={boardStats.campusTotal}
                className="block text-3xl font-black leading-none text-[var(--text-primary)]"
              />
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Campuses
              </p>
            </div>
          </div>
        </div>

        <HairlineDivider className="my-5" />

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <SegmentedSwitcher
            ariaLabel="Explore view"
            value={mode}
            onChange={(next) => {
              setIsZooming(false);
              setIsPlaying(false);
              setMode(next);
            }}
            options={[
              { id: 'list', label: '☰ List View' },
              { id: 'carousel', label: '❖ Spotlight Carousel' },
            ]}
          />
          <Link href="/opportunities" className="sf-link-inline text-xs">
            View all opportunities
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div
          className="sticky z-30 -mx-4 border-y border-[var(--border-subtle)] bg-[var(--bg-glass)] px-4 py-3 backdrop-blur-xl transition-[top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ top: 'var(--navbar-offset, 64px)' }}
        >
          <CommandSearchBar
            className="mx-auto max-w-6xl"
            value={searchInput}
            onChange={setSearchInput}
            onClear={() => setSearchInput('')}
            activeFilterCount={
              (category !== 'All' ? 1 : 0) + (quickFilter ? 1 : 0) + (campusName ? 1 : 0) + (query ? 1 : 0)
            }
          >
            <select
              value={campusId === 'all' ? '' : campusId}
              onChange={(event) => {
                const next = event.target.value;
                if (!next) onClearCampus?.();
                else onSelectCampus?.(next);
              }}
              aria-label="Filter by campus"
              className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-[11px] font-semibold text-[var(--text-secondary)] focus:border-[var(--sf-action)] focus:outline-none"
            >
              <option value="">Active Campuses</option>
              {campusOptions.map((campus) => (
                <option key={campus.id} value={campus.id}>
                  {campus.shortName} ({campus.count})
                </option>
              ))}
            </select>
            <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5">
              {CATEGORIES.map((item) => (
                <TactileCheckPill
                  key={item}
                  selected={category === item}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </TactileCheckPill>
              ))}
            </div>
            <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto pb-0.5">
              {QUICK_FILTERS.map((filter) => (
                <TactileCheckPill
                  key={filter.id}
                  selected={quickFilter === filter.id}
                  onClick={() => setQuickFilter((current) => (current === filter.id ? null : filter.id))}
                >
                  {filter.id}
                </TactileCheckPill>
              ))}
            </div>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as typeof sort)}
              aria-label="Sort projects"
              className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-[11px] font-semibold text-[var(--text-secondary)] focus:border-[var(--sf-action)] focus:outline-none"
            >
              <option value="recommended">Pro &amp; Recommended</option>
              <option value="match">Highest Match</option>
              <option value="newest">Newest</option>
            </select>
            {campusName && onClearCampus && (
              <button
                type="button"
                onClick={onClearCampus}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--sf-action)]/35 bg-[var(--sf-action)]/10 px-3 text-[11px] font-semibold text-[var(--text-primary)]"
              >
                <LivePulseDot tone="emerald" />
                {campusName}
                <span aria-hidden="true">×</span>
              </button>
            )}
          </CommandSearchBar>
        </div>

        {isLoading ? (
          <div className="mt-5 space-y-2">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="h-16 animate-pulse rounded-xl border border-sf-border bg-sf-surface" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-sf-border bg-sf-surface p-10 text-center">
            <h3 className="text-base font-bold text-sf-foreground">No projects match those filters</h3>
            <p className="mt-1 text-sm text-sf-muted">Try another category or clear the search.</p>
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setCategory('All');
                setQuickFilter(null);
                onClearCampus?.();
              }}
              className="sf-btn-secondary mt-5 text-xs"
            >
              Reset filters
            </button>
          </div>
        ) : mode === 'list' ? (
          <HairlineCard className="mt-5" innerClassName="sf-explore-stage overflow-hidden rounded-[calc(1rem-1px)]">
            <div className="hidden grid-cols-[40px_minmax(0,1fr)_160px_72px] items-center gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-4 py-2 font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--text-muted)] sm:grid sm:px-5">
              <span>Index</span>
              <span>Project / role signal</span>
              <span>Campus</span>
              <span className="text-right">Match</span>
            </div>
            {filtered.map((project, index) => {
              const university = campusFor(project);
              const roles = openRoles(project);
              const match = projectMatch(project, matchSkills);
              const pro = isProjectPro(project);
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => openCarousel(index)}
                  className={`group flex w-full items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5 text-left transition-colors last:border-b-0 sm:px-5 ${
                    pro
                      ? 'border-l-2 border-l-amber-400/80 bg-[linear-gradient(90deg,rgba(245,158,11,0.10),rgba(245,158,11,0.02)_48%,transparent)] hover:bg-amber-500/[0.12]'
                      : 'hover:bg-[var(--bg-elevated)]/75'
                  }`}
                >
                  <span className="w-7 shrink-0 font-mono text-[11px] tabular-nums text-[var(--text-quiet)]">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                        {project.title}
                      </span>
                      {pro && <ProProjectPill compact />}
                      <CategoryPill category={project.category} />
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-1.5 py-0.5 font-medium">
                        <LivePulseDot tone={roles.length > 0 ? 'emerald' : 'amber'} />
                        {university?.short_name ?? 'Campus'}
                      </span>
                      <span>
                        {roles.length} open {roles.length === 1 ? 'role' : 'roles'}
                      </span>
                      {project.time_commitment && (
                        <>
                          <span aria-hidden="true" className="text-[var(--text-quiet)]">·</span>
                          <span>{project.time_commitment}</span>
                        </>
                      )}
                    </span>
                  </span>

                  <span className="hidden shrink-0 items-center gap-2 sm:flex">
                    <span
                      className={`font-mono text-xs font-bold tabular-nums ${
                        match >= 60 ? 'text-[var(--sf-emerald)]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {match > 0 ? `${match}%` : '—'}
                    </span>
                    <ChevronRight className="h-4 w-4 text-[var(--text-quiet)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--sf-action)]" />
                  </span>
                </button>
              );
            })}
          </HairlineCard>
        ) : (
          <div className="mt-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setMode('list')}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-sf-border bg-sf-surface px-3.5 text-[11px] font-semibold text-sf-muted transition-colors hover:text-sf-foreground"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to List View
              </button>
              <span className="font-mono text-[11px] tabular-nums text-sf-quiet">
                {activeIndex + 1} / {filtered.length}
              </span>
              <button
                type="button"
                onClick={() => setIsPlaying((playing) => !playing)}
                disabled={reduced || filtered.length <= 1}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[11px] font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] disabled:opacity-40"
              >
                {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
            </div>

            <div
              className="sf-explore-stage relative overflow-hidden rounded-3xl border border-sf-border bg-sf-surface px-3 py-6 sm:px-6"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={() => {
                dragRef.current = null;
              }}
              style={{ touchAction: 'pan-y' }}
            >
              <div className="relative h-[360px] sm:h-[330px]">
                {filtered.map((project, index) => {
                  const offset = index - activeIndex;
                  const isActive = offset === 0;
                  const visible = Math.abs(offset) <= 2;
                  const university = campusFor(project);
                  const roles = openRoles(project);
                  const match = projectMatch(project, matchSkills);
                  const pro = isProjectPro(project);
                  return (
                    <button
                      key={project.id}
                      type="button"
                      tabIndex={isActive ? 0 : -1}
                      aria-label={`${isActive ? 'Open' : 'Focus'} ${project.title}`}
                      onClick={() => handleCardClick(index)}
                      className={`absolute left-1/2 top-0 flex w-[min(84vw,420px)] flex-col rounded-2xl border p-5 text-left transition-[transform,opacity,border-color,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive
                          ? pro
                            ? 'sf-pro-card sf-pro-glow border-amber-400/60'
                            : 'border-sf-border-strong bg-sf-surface shadow-[0_24px_60px_-32px_rgba(0,0,0,0.65)]'
                          : pro
                            ? 'sf-pro-card border-amber-400/45'
                            : 'border-sf-border bg-sf-inset'
                      }`}
                      style={{
                        transform: `translateX(calc(-50% + ${offset * 78}%)) scale(${
                          isActive ? (isZooming ? 1.12 : 1) : 0.92
                        })`,
                        opacity: isZooming && !isActive ? 0 : visible ? (isActive ? 1 : 0.5) : 0,
                        zIndex: 20 - Math.abs(offset),
                        pointerEvents: visible && !isZooming ? 'auto' : 'none',
                      }}
                    >
                      {pro && <BorderBeam className="rounded-2xl" />}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <CategoryPill category={project.category} />
                          {pro && <ProProjectPill compact />}
                        </div>
                        <span className="rounded-md border border-sf-border bg-sf-inset px-2 py-0.5 text-[10px] font-bold text-sf-muted">
                          {university?.short_name ?? 'Campus'}
                        </span>
                      </div>

                      <h3 className="mt-3 line-clamp-2 text-lg font-bold tracking-tight text-sf-foreground">
                        {project.title}
                      </h3>
                      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-sf-muted">
                        {project.description}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-sf-muted">
                        <span className="rounded-md border border-sf-border bg-sf-inset px-2 py-0.5 font-medium">
                          {roles.length} open {roles.length === 1 ? 'role' : 'roles'}
                        </span>
                        {roles.slice(0, 2).map((role) => (
                          <span key={role.id} className="rounded-md border border-sf-border px-2 py-0.5">
                            {role.role_title}
                          </span>
                        ))}
                      </div>

                      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                        <span
                          className={`font-mono text-sm font-bold tabular-nums ${
                            match >= 60 ? 'text-sf-emerald-soft' : 'text-sf-muted'
                          }`}
                        >
                          {match > 0 ? `${match}% match` : 'Open role'}
                        </span>
                        <span
                          className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold ${
                            isActive ? 'sf-button-primary text-[#1b1208]' : 'border border-sf-border text-sf-muted'
                          }`}
                        >
                          {isActive ? 'Enter Project Studio' : 'Focus'}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setActiveIndex((index) => (index === 0 ? filtered.length - 1 : index - 1));
                }}
                aria-label="Previous project"
                className="absolute left-2 top-1/2 z-30 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-sf-border bg-sf-surface/90 text-sf-muted backdrop-blur-sm transition-colors hover:text-sf-foreground sm:left-4"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setActiveIndex((index) => (index === filtered.length - 1 ? 0 : index + 1));
                }}
                aria-label="Next project"
                className="absolute right-2 top-1/2 z-30 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-sf-border bg-sf-surface/90 text-sf-muted backdrop-blur-sm transition-colors hover:text-sf-foreground sm:right-4"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-center gap-1.5">
              {filtered.map((project, index) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveIndex(index);
                  }}
                  aria-label={`Go to ${project.title}`}
                  className={`h-1.5 rounded-full transition-all ${
                    index === activeIndex ? 'w-5 bg-sf-action' : 'w-1.5 bg-sf-border-strong'
                  }`}
                />
              ))}
            </div>

            {activeProject && (
              <p className="mt-3 text-center text-[11px] text-sf-quiet">
                Drag, use the arrows, or pick a side card. Open the active card to zoom in.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
