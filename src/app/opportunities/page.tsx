'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  PlusCircle,
  Search,
  X,
} from 'lucide-react';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import type { ProjectWithRoles } from '@/types/database';
import { ProjectCard } from '@/components/ProjectCard';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { ScrollReveal } from '@/components/ScrollReveal';
import { computeOpenBoardCounts } from '@/lib/boardCounts';
import { calculateSkillMatch, POPULAR_CAMPUS_SKILLS } from '@/lib/matchmaking';
import { isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';

const CATEGORIES = [
  'All',
  'Hackathon Team',
  'Student Project',
  'Club/UKM',
  'Campus Event',
  'Campus Startup',
];

const ACTIVE_CAMPUS_IDS = ['univ-ui', 'univ-itb', 'univ-ugm', 'univ-its', 'univ-binus', 'univ-unair'];

export default function OpportunitiesPage() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [projects, setProjects] = useState<ProjectWithRoles[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [campusScope, setCampusScope] = useState<'all' | 'my-campus' | 'cross-campus'>('all');
  const [campusFilter, setCampusFilter] = useState('all');
  const [category, setCategory] = useState('All');
  const [skill, setSkill] = useState('All');
  const [onlyMine, setOnlyMine] = useState(false);
  const [showClosed, setShowClosed] = useState(false);
  const [sortBy, setSortBy] = useState<'recommended' | 'newest' | 'match' | 'roles'>('recommended');

  const userUnivId = profile?.university_id;
  const userSkills = useMemo(() => profile?.skill_tags ?? [], [profile?.skill_tags]);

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

  const counts = projects ? computeOpenBoardCounts(projects) : null;

  const filteredProjects = useMemo(() => {
    if (!projects) return [];
    return projects
      .filter((project) => {
        if (!showClosed && project.status === 'Closed') return false;
        if (campusFilter !== 'all' && project.university_id !== campusFilter) return false;

        if (campusScope === 'my-campus') {
          if (!userUnivId || project.university_id !== userUnivId) return false;
        } else if (campusScope === 'cross-campus') {
          if (!project.is_cross_campus) return false;
        }

        if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase();
          const matches =
            project.title.toLowerCase().includes(query) ||
            project.description.toLowerCase().includes(query) ||
            project.roles.some((role) => role.role_title.toLowerCase().includes(query)) ||
            project.roles.some((role) =>
              role.required_skills.some((required) => required.toLowerCase().includes(query))
            );
          if (!matches) return false;
        }

        if (category !== 'All' && project.category !== category) return false;

        if (skill !== 'All') {
          const hasSkill = project.roles.some((role) =>
            role.required_skills.some(
              (required) => required.toLowerCase() === skill.toLowerCase()
            )
          );
          if (!hasSkill) return false;
        }

        if (onlyMine && userSkills.length > 0) {
          const hasMatch = project.roles.some(
            (role) =>
              role.status === 'Open' &&
              calculateSkillMatch(userSkills, role.required_skills).scorePercentage >= 35
          );
          if (!hasMatch) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'recommended') {
          const proDiff = Number(isProjectPro(b)) - Number(isProjectPro(a));
          if (proDiff !== 0) return proDiff;
          const scoreA = Math.max(
            0,
            ...a.roles
              .filter((role) => role.status === 'Open')
              .map((role) => calculateSkillMatch(userSkills, role.required_skills).scorePercentage)
          );
          const scoreB = Math.max(
            0,
            ...b.roles
              .filter((role) => role.status === 'Open')
              .map((role) => calculateSkillMatch(userSkills, role.required_skills).scorePercentage)
          );
          if (scoreB !== scoreA) return scoreB - scoreA;
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        if (sortBy === 'newest') {
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        if (sortBy === 'roles') {
          const aOpen = a.status === 'Open' ? a.roles.filter((role) => role.status === 'Open').length : 0;
          const bOpen = b.status === 'Open' ? b.roles.filter((role) => role.status === 'Open').length : 0;
          return bOpen - aOpen;
        }
        const maxA = Math.max(
          0,
          ...a.roles
            .filter((role) => role.status === 'Open')
            .map((role) => calculateSkillMatch(userSkills, role.required_skills).scorePercentage)
        );
        const maxB = Math.max(
          0,
          ...b.roles
            .filter((role) => role.status === 'Open')
            .map((role) => calculateSkillMatch(userSkills, role.required_skills).scorePercentage)
        );
        return maxB - maxA;
      });
  }, [
    projects,
    showClosed,
    campusFilter,
    campusScope,
    userUnivId,
    searchQuery,
    category,
    skill,
    onlyMine,
    userSkills,
    sortBy,
  ]);

  const openRolesInView = filteredProjects.reduce(
    (total, project) =>
      total + (project.status === 'Open' ? project.roles.filter((role) => role.status === 'Open').length : 0),
    0
  );

  const activeCampuses = PRESEEDED_UNIVERSITIES.filter((university) =>
    ACTIVE_CAMPUS_IDS.includes(university.id)
  );
  const partnerCampuses = PRESEEDED_UNIVERSITIES.filter(
    (university) => !ACTIVE_CAMPUS_IDS.includes(university.id)
  ).sort((a, b) => a.name.localeCompare(b.name));

  const resetFilters = () => {
    setSearchQuery('');
    setCampusScope('all');
    setCampusFilter('all');
    setCategory('All');
    setSkill('All');
    setOnlyMine(false);
    setShowClosed(false);
    setSortBy('recommended');
  };

  return (
    <div className="flex-1 bg-sf-canvas pb-16 text-slate-100">
      <PageHeroHeader
        badge="All opportunities"
        badgeIcon={Compass}
        title="Every open role, in one place."
        subtitle="The complete SkillForge board: search every campus project, compare fit, and apply without leaving the list."
        accentVariant={2}
        stats={[
          {
            label: 'Open projects',
            value: counts ? counts.projects : <span className="inline-block h-7 w-10 animate-pulse rounded bg-white/10" />,
          },
          {
            label: 'Open roles',
            value: counts ? counts.roles : <span className="inline-block h-7 w-10 animate-pulse rounded bg-white/10" />,
          },
          { label: 'Verified campuses', value: PRESEEDED_UNIVERSITIES.length },
        ]}
        actions={
          <>
            <Link href="/projects/create" className="sf-btn-primary text-xs">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Post a project
            </Link>
            <Link href="/" className="sf-btn-secondary text-xs">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to home
            </Link>
          </>
        }
      />

      <main className="container mx-auto max-w-6xl px-4 py-10">
        <ScrollReveal className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-white sm:text-2xl">Open opportunities</h1>
            <p className="mt-1 text-sm text-slate-400">
              Search by role, skill, campus, or category. Closed projects stay hidden unless you opt in.
            </p>
            <span
              aria-hidden="true"
              className="sf-heading-underline mt-3 block h-0.5 w-16 origin-left rounded-full bg-gradient-to-r from-sky-400 to-blue-600"
            />
          </div>
          <Link href="/#match-quiz" className="sf-link-inline text-xs">
            Not sure what fits? Take the match quiz
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </ScrollReveal>

        <ScrollReveal className="mb-8">
          <div className="space-y-3 rounded-2xl border border-sf-border bg-sf-surface p-4 sm:p-5">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search projects, roles, or skills"
                aria-label="Search opportunities"
                className="w-full rounded-xl border border-[#1e2d4a] bg-[#0c1427] py-2.5 pl-10 pr-4 text-sm font-medium text-white placeholder:text-slate-500 transition-all focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-sf-border pt-3 text-sm">
              <div role="group" aria-label="Campus scope" className="flex items-center gap-2">
                <span className="font-semibold text-slate-300">Campus</span>
                <div className="inline-flex flex-wrap gap-1">
                  {[
                    { value: 'all', label: 'All Campuses' },
                    {
                      value: 'my-campus',
                      label: `My Campus${profile?.university?.short_name ? ` (${profile.university.short_name})` : ''} only`,
                    },
                    { value: 'cross-campus', label: 'Cross-campus' },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={campusScope === option.value}
                      onClick={() => {
                        if (option.value === 'my-campus' && !user) {
                          router.push('/login');
                          return;
                        }
                        setCampusScope(option.value as 'all' | 'my-campus' | 'cross-campus');
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        campusScope === option.value
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <select
                value={campusFilter}
                onChange={(event) => setCampusFilter(event.target.value)}
                aria-label="Filter by campus"
                className="rounded-lg border border-sf-field-border bg-sf-inset px-2.5 py-1.5 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="all">All campuses</option>
                <optgroup label="🔥 Active Campuses">
                  {activeCampuses.map((university) => (
                    <option key={university.id} value={university.id}>
                      {university.short_name} — {university.city}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="All Partner Campuses (A–Z)">
                  {partnerCampuses.map((university) => (
                    <option key={university.id} value={university.id}>
                      {university.short_name} — {university.city}
                    </option>
                  ))}
                </optgroup>
              </select>

              <button
                type="button"
                aria-pressed={showClosed}
                onClick={() => setShowClosed((value) => !value)}
                className={`ml-auto inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  showClosed
                    ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                    : 'border-sf-border bg-white/5 text-slate-300 hover:text-white'
                }`}
              >
                <span
                  className={`relative h-4 w-7 rounded-full transition-colors duration-200 ${
                    showClosed ? 'bg-sky-500' : 'bg-slate-600'
                  }`}
                  aria-hidden="true"
                >
                  <span
                    className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                      showClosed ? 'translate-x-3.5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
                Show closed projects
              </button>
            </div>

            <details className="group border-t border-sf-border pt-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg py-1 text-sm font-semibold text-slate-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sf-accent">
                <span>More filters</span>
                <span className="text-xs font-medium text-slate-500">Category · skill · sort</span>
              </summary>
              <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        category === item
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-400 hover:bg-sf-raised hover:text-white'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <select
                    value={skill}
                    onChange={(event) => setSkill(event.target.value)}
                    aria-label="Filter by skill"
                    className="rounded-lg border border-sf-field-border bg-sf-inset px-2.5 py-1.5 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="All">All campus skills</option>
                    {POPULAR_CAMPUS_SKILLS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>

                  <select
                    value={sortBy}
                    onChange={(event) => setSortBy(event.target.value as 'recommended' | 'newest' | 'match' | 'roles')}
                    aria-label="Sort opportunities"
                    className="rounded-lg border border-sf-field-border bg-sf-inset px-2.5 py-1.5 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="recommended">Recommended (Pro first)</option>
                    <option value="newest">Newest first</option>
                    <option value="roles">Most open roles</option>
                    <option value="match">Best match</option>
                  </select>

                  {userSkills.length > 0 && (
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-300">
                      <input
                        type="checkbox"
                        checked={onlyMine}
                        onChange={(event) => setOnlyMine(event.target.checked)}
                        className="h-4 w-4 rounded text-sky-500 focus:ring-sky-500"
                      />
                      Only roles matching my skills
                    </label>
                  )}
                </div>
              </div>
            </details>

            <p className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1e2d4a] pt-3 text-xs text-slate-400" aria-live="polite">
              {isLoading || projects === null ? (
                <span className="inline-block h-4 w-32 animate-pulse rounded bg-white/10" />
              ) : (
                <span>
                  {filteredProjects.length}{' '}
                  {filteredProjects.length === 1 ? 'opportunity' : 'opportunities'} · {openRolesInView}{' '}
                  open {openRolesInView === 1 ? 'role' : 'roles'} in this view
                </span>
              )}
              {(searchQuery ||
                campusScope !== 'all' ||
                campusFilter !== 'all' ||
                category !== 'All' ||
                skill !== 'All' ||
                onlyMine ||
                showClosed) && (
                <button type="button" onClick={resetFilters} className="sf-link-inline text-xs">
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear filters
                </button>
              )}
            </p>
          </div>
        </ScrollReveal>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="animate-pulse space-y-4 rounded-3xl border border-[#1e2d4a] bg-[#0f172a] p-6">
                <div className="h-4 w-1/4 rounded bg-[#16223e]" />
                <div className="h-6 w-3/4 rounded bg-[#16223e]" />
                <div className="h-16 rounded bg-[#16223e]" />
                <div className="h-10 rounded bg-[#16223e]" />
              </div>
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="rounded-2xl border border-sf-border bg-sf-surface p-8 text-center sm:p-12">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#16223e] text-slate-400">
              <Compass className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-white">No opportunities match these filters</h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-400">
              Clear a filter or choose a different campus scope to see more projects.
            </p>
            <button type="button" onClick={resetFilters} className="sf-btn-secondary mt-5 text-xs">
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {filteredProjects.map((project, index) => (
              <ScrollReveal key={project.id} delay={(index % 2) * 80}>
                <ProjectCard project={project} matchSkills={userSkills} />
              </ScrollReveal>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
