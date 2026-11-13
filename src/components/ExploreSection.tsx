'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, ChevronRight, Search } from 'lucide-react';
import type { ProjectWithRoles } from '@/types/database';
import { CategoryPill } from '@/components/ui/CategoryPill';
import { ProProjectPill } from '@/components/subscription/ProProjectPill';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { useMotionPreference } from '@/components/motion/MotionProvider';

const CATEGORIES = ['All', 'Hackathon Team', 'Student Project', 'Club/UKM', 'Campus Startup', 'Campus Event'];

interface ExploreSectionProps {
  projects: ProjectWithRoles[];
  matchSkills: string[];
  isLoading?: boolean;
  campusName?: string | null;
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
  onClearCampus,
}: ExploreSectionProps) {
  const router = useRouter();
  const { reduced } = useMotionPreference();
  const [mode, setMode] = useState<'list' | 'carousel'>('list');
  const [activeIndex, setActiveIndex] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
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
    return projects.filter((project) => {
      if (category !== 'All' && project.category !== category) return false;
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
  }, [category, projects, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [category, query]);

  useEffect(() => {
    if (activeIndex > filtered.length - 1) {
      setActiveIndex(Math.max(0, filtered.length - 1));
    }
  }, [activeIndex, filtered.length]);

  const activeProject = filtered[activeIndex];

  const openCarousel = (index: number) => {
    if (draggedRef.current) {
      draggedRef.current = false;
      return;
    }
    setActiveIndex(index);
    setMode('carousel');
  };

  const zoomInto = (project: ProjectWithRoles) => {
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
    if (index !== activeIndex) {
      setActiveIndex(index);
      return;
    }
    zoomInto(filtered[index]);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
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
    if (delta < -56) setActiveIndex((index) => Math.min(filtered.length - 1, index + 1));
    if (delta > 56) setActiveIndex((index) => Math.max(0, index - 1));
    dragRef.current = null;
  };

  return (
    <section id="opportunities-board" className="scroll-mt-24">
      <div className="container mx-auto max-w-6xl px-4 py-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-sf-foreground sm:text-2xl">Explore opportunities</h2>
            <p className="mt-1 text-xs text-sf-muted">
              {filtered.length} open {filtered.length === 1 ? 'project' : 'projects'} on the launchpad
            </p>
          </div>
          <Link href="/opportunities" className="sf-link-inline text-xs">
            View all opportunities
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mb-4 inline-flex rounded-xl border border-sf-border bg-sf-surface p-1">
          <button
            type="button"
            onClick={() => {
              setIsZooming(false);
              setMode('list');
            }}
            aria-pressed={mode === 'list'}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11px] font-semibold transition-colors ${
              mode === 'list'
                ? 'bg-sf-raised text-sf-foreground'
                : 'text-sf-muted hover:text-sf-foreground'
            }`}
          >
            ☰ List View
          </button>
          <button
            type="button"
            onClick={() => {
              setIsZooming(false);
              setMode('carousel');
            }}
            aria-pressed={mode === 'carousel'}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11px] font-semibold transition-colors ${
              mode === 'carousel'
                ? 'bg-sf-raised text-sf-foreground'
                : 'text-sf-muted hover:text-sf-foreground'
            }`}
          >
            ❖ Spotlight Carousel
          </button>
        </div>

        <div
          className="sticky z-30 -mx-4 border-y border-[var(--border-subtle)] bg-[var(--bg-glass)] px-4 py-3 backdrop-blur-xl transition-[top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ top: 'var(--navbar-offset, 64px)' }}
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
            <div className="relative min-w-[190px] flex-1">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sf-quiet" />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search projects, roles, or skills"
                className="h-9 w-full rounded-xl border border-sf-border bg-sf-surface pl-9 pr-3 text-xs text-sf-foreground placeholder:text-sf-quiet focus:border-sf-action focus:outline-none"
              />
            </div>
            <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5">
              {CATEGORIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={`h-9 shrink-0 rounded-xl px-3 text-[11px] font-semibold transition-colors ${
                    category === item
                      ? 'bg-sf-action text-[#1b1208]'
                      : 'border border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
            {campusName && onClearCampus && (
              <button
                type="button"
                onClick={onClearCampus}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sf-action/35 bg-sf-action/10 px-3 text-[11px] font-semibold text-sf-foreground"
              >
                {campusName}
                <span aria-hidden="true">×</span>
              </button>
            )}
          </div>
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
                onClearCampus?.();
              }}
              className="sf-btn-secondary mt-5 text-xs"
            >
              Reset filters
            </button>
          </div>
        ) : mode === 'list' ? (
          <div className="sf-explore-stage mt-5 overflow-hidden rounded-3xl border border-sf-border bg-sf-surface">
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
                  className={`group flex w-full items-center gap-3 border-b border-sf-border px-4 py-3.5 text-left transition-colors last:border-b-0 sm:px-5 ${
                    pro
                      ? 'border-l-2 border-l-amber-400/80 bg-[linear-gradient(90deg,rgba(245,158,11,0.10),rgba(245,158,11,0.02)_48%,transparent)] hover:bg-amber-500/[0.12]'
                      : 'hover:bg-sf-raised/70'
                  }`}
                >
                  <span className="w-7 shrink-0 font-mono text-[11px] tabular-nums text-sf-quiet">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold tracking-tight text-sf-foreground">
                        {project.title}
                      </span>
                      {pro && <ProProjectPill compact />}
                      <CategoryPill category={project.category} />
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-sf-muted">
                      <span className="rounded-md border border-sf-border bg-sf-inset px-1.5 py-0.5 font-medium">
                        {university?.short_name ?? 'Campus'}
                      </span>
                      <span>
                        {roles.length} open {roles.length === 1 ? 'role' : 'roles'}
                      </span>
                      {project.time_commitment && (
                        <>
                          <span aria-hidden="true" className="text-sf-quiet">·</span>
                          <span>{project.time_commitment}</span>
                        </>
                      )}
                    </span>
                  </span>

                  <span className="hidden shrink-0 items-center gap-2 sm:flex">
                    <span
                      className={`font-mono text-xs font-bold tabular-nums ${
                        match >= 60 ? 'text-sf-emerald-soft' : 'text-sf-muted'
                      }`}
                    >
                      {match > 0 ? `${match}%` : '—'}
                    </span>
                    <ChevronRight className="h-4 w-4 text-sf-quiet transition-transform group-hover:translate-x-0.5 group-hover:text-sf-action" />
                  </span>
                </button>
              );
            })}
          </div>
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
                onClick={() => setActiveIndex((index) => Math.max(0, index - 1))}
                disabled={activeIndex === 0}
                aria-label="Previous project"
                className="absolute left-2 top-1/2 z-30 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-sf-border bg-sf-surface/90 text-sf-muted backdrop-blur-sm transition-colors hover:text-sf-foreground disabled:opacity-30 sm:left-4"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((index) => Math.min(filtered.length - 1, index + 1))}
                disabled={activeIndex === filtered.length - 1}
                aria-label="Next project"
                className="absolute right-2 top-1/2 z-30 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-sf-border bg-sf-surface/90 text-sf-muted backdrop-blur-sm transition-colors hover:text-sf-foreground disabled:opacity-30 sm:right-4"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-center gap-1.5">
              {filtered.map((project, index) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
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
