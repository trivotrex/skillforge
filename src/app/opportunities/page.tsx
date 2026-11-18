'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import type { ProjectWithRoles } from '@/types/database';
import { ProjectCard } from '@/components/ProjectCard';
import { NumberTicker } from '@/components/ui/magic-primitives';
import { HairlineDivider } from '@/components/ui/hairline-primitives';
import { LivePulseDot } from '@/components/ui/uiverse-micro';
import { computeOpenBoardCounts } from '@/lib/boardCounts';
import { sortProjectsForBoard, type BoardSort } from '@/lib/boardSort';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isProjectPro } from '@/lib/subscription';
import { ROLE_FILTERS, matchesRoleFilter } from '@/lib/roleFilters';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';

export default function OpportunitiesPage() {
  const { profile } = useAuth();
  const [projects, setProjects] = useState<ProjectWithRoles[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [campusFilter, setCampusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('All');
  const [bestMatch, setBestMatch] = useState(false);
  const [openOnly, setOpenOnly] = useState(true);
  const [sortBy, setSortBy] = useState<BoardSort>('recommended');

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
  const counts = projects ? computeOpenBoardCounts(projects) : null;
  const canMatch = userSkills.length > 0;

  const campusOptions = useMemo(() => {
    const countsByCampus = new Map<string, number>();
    for (const project of projects ?? []) {
      if (project.status !== 'Open' || !project.university_id) continue;
      const openRoles = project.roles.filter((role) => role.status === 'Open').length;
      if (openRoles === 0) continue;
      countsByCampus.set(project.university_id, (countsByCampus.get(project.university_id) ?? 0) + openRoles);
    }
    return PRESEEDED_UNIVERSITIES
      .map((university) => ({ university, count: countsByCampus.get(university.id) ?? 0 }))
      .filter((option) => option.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (!projects) return [];
    const filtered = projects.filter((project) => {
      if (project.status !== 'Open') return false;

      if (campusFilter === 'my-campus') {
        if (!userUniversityId || project.university_id !== userUniversityId) return false;
      } else if (campusFilter !== 'all' && project.university_id !== campusFilter) {
        return false;
      }

      if (openOnly && !project.roles.some((role) => role.status === 'Open')) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matches =
          project.title.toLowerCase().includes(query) ||
          project.roles.some((role) => role.role_title.toLowerCase().includes(query)) ||
          project.roles.some((role) =>
            role.required_skills.some((skill) => skill.toLowerCase().includes(query))
          );
        if (!matches) return false;
      }

      if (roleFilter !== 'All') {
        const hasRole = project.roles.some(
          (role) => role.status === 'Open' && matchesRoleFilter(role.required_skills, roleFilter)
        );
        if (!hasRole) return false;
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
  }, [bestMatch, campusFilter, canMatch, openOnly, projects, roleFilter, searchQuery, sortBy, userSkills, userUniversityId]);

  const proProjects = filteredProjects.filter(isProjectPro);
  const standardProjects = filteredProjects.filter((project) => !isProjectPro(project));

  const activeFilterCount =
    Number(Boolean(searchInput.trim())) +
    Number(campusFilter !== 'all') +
    Number(roleFilter !== 'All') +
    Number(bestMatch) +
    Number(!openOnly) +
    Number(sortBy !== 'recommended');

  const resetFilters = () => {
    setSearchInput('');
    setSearchQuery('');
    setCampusFilter('all');
    setRoleFilter('All');
    setBestMatch(false);
    setOpenOnly(true);
    setSortBy('recommended');
  };

  return (
    <div className="flex-1 bg-sf-canvas pb-16 text-sf-foreground">
      <div className="container mx-auto max-w-6xl px-4 pb-5 pt-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
              <LivePulseDot tone="emerald" />
              04 / Opportunity board
            </p>
            <h1 className="mt-2 text-[clamp(2.4rem,5vw,4rem)] font-black leading-[0.98] tracking-[-0.055em] text-[var(--text-primary)]">
              Open opportunities.
            </h1>
            <p className="mt-3 max-w-xl text-sm text-[var(--text-secondary)]">
              Every verified team looking for a builder right now, sorted by Pro priority, fit, and
              freshness.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-5 sm:gap-7">
            <div>
              <NumberTicker
                value={counts?.projects ?? 0}
                className="block text-3xl font-black leading-none text-[var(--text-primary)]"
              />
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Projects
              </p>
            </div>
            <div>
              <NumberTicker
                value={counts?.roles ?? 0}
                className="block text-3xl font-black leading-none text-[var(--text-primary)]"
              />
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Open roles
              </p>
            </div>
            <div>
              <NumberTicker
                value={campusOptions.length}
                className="block text-3xl font-black leading-none text-[var(--text-primary)]"
              />
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Campuses
              </p>
            </div>
            <Link href="/projects/create" className="sf-btn-secondary h-10 text-xs">
              Post a project
            </Link>
          </div>
        </div>

        <HairlineDivider className="mt-5" />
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
                placeholder="Search projects, roles, or skills"
                aria-label="Search opportunities"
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
              aria-pressed={bestMatch}
              disabled={!canMatch}
              onClick={() => setBestMatch((value) => !value)}
              title={canMatch ? 'Filter by skill match' : 'Add skills to your profile to use this'}
              className={`h-10 rounded-xl border px-3 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                bestMatch
                  ? 'border-sf-action/40 bg-sf-action/10 text-sf-foreground'
                  : 'border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
              }`}
            >
              ⚡ Best match
            </button>

            <button
              type="button"
              aria-pressed={openOnly}
              onClick={() => setOpenOnly((value) => !value)}
              className={`h-10 rounded-xl border px-3 text-xs font-medium transition-colors ${
                openOnly
                  ? 'border-sf-emerald/35 bg-sf-emerald/10 text-sf-emerald-soft'
                  : 'border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
              }`}
            >
              🟢 Open roles
            </button>

            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as BoardSort)}
              aria-label="Sort opportunities"
              className="h-10 rounded-xl border border-sf-border bg-sf-surface px-3 text-xs font-medium text-sf-foreground"
            >
              <option value="recommended">Recommended</option>
              <option value="match">Highest match</option>
              <option value="newest">Newest</option>
              <option value="closing">Closing soon</option>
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
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="h-64 animate-pulse rounded-2xl border border-sf-border bg-sf-surface" />
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="rounded-2xl border border-sf-border bg-sf-surface p-10 text-center">
            <h2 className="text-base font-bold text-sf-foreground">No opportunities match these filters</h2>
            <p className="mt-1 text-sm text-sf-muted">Reset the filters or search a different role.</p>
            <button type="button" onClick={resetFilters} className="sf-btn-secondary mt-5 h-9 text-xs">
              Reset filters
            </button>
          </div>
        ) : (
          <>
            {proProjects.length > 0 && (
              <section className="mb-8">
                <div className="mb-3 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-amber-300">Featured Pro Projects</h2>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {proProjects.map((project) => (
                    <ProjectCard key={project.id} project={project} matchSkills={userSkills} />
                  ))}
                </div>
              </section>
            )}

            {standardProjects.length > 0 && (
              <section>
                {proProjects.length > 0 && (
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-sf-muted">All opportunities</h2>
                    <span className="text-xs text-sf-quiet">{standardProjects.length}</span>
                  </div>
                )}
                <div className="grid gap-4 md:grid-cols-2">
                  {standardProjects.map((project) => (
                    <ProjectCard key={project.id} project={project} matchSkills={userSkills} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
