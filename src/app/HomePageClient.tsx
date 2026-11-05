'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ProjectWithRoles } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { ProjectCard } from '@/components/ProjectCard';
import { FeaturedRolesSection, type FeaturedRoleCard } from '@/components/FeaturedRolesSection';
import { RevolvingHero } from '@/components/RevolvingHero';
import { MatchQuiz } from '@/components/MatchQuiz';
import { CampusSpotlight } from '@/components/CampusSpotlight';
import { ScrollReveal } from '@/components/ScrollReveal';
import { HowItWorksScrollytelling } from '@/components/HowItWorksScrollytelling';
import { calculateSkillMatch, POPULAR_CAMPUS_SKILLS } from '@/lib/matchmaking';
import { computeOpenBoardCounts, type OpenBoardCounts } from '@/lib/boardCounts';
import { isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import {
  Search,
  Compass,
  X,
  ChevronDown,
  ArrowRight,
} from 'lucide-react';

const QUIZ_STORAGE_KEY = 'skillforge_quiz_skills';

export default function BountyBoardPage({ initialCounts }: { initialCounts: OpenBoardCounts | null }) {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [projects, setProjects] = useState<ProjectWithRoles[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCampusScope, setSelectedCampusScope] = useState<'my-campus' | 'cross-campus' | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSkill, setSelectedSkill] = useState<string>('All');
  const [onlyMyMatches, setOnlyMyMatches] = useState(false);
  const [showClosedProjects, setShowClosedProjects] = useState(false);
  const [campusFilter, setCampusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recommended' | 'match' | 'newest' | 'roles'>('recommended');

  // Hero match quiz. `null` means the visitor has not touched it, so a signed-in
  // profile's skills win; an explicit selection (even empty) overrides them.
  const [quizSkills, setQuizSkills] = useState<string[] | null>(null);
  const [dismissedMatchHint, setDismissedMatchHint] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem('skillforge_match_hint_dismissed') === '1') {
        setDismissedMatchHint(true);
      }
    } catch {
      // Ignore storage failures.
    }
  }, []);

  const dismissMatchHint = useCallback(() => {
    setDismissedMatchHint(true);
    try {
      window.localStorage.setItem('skillforge_match_hint_dismissed', '1');
    } catch {
      // Ignore storage failures.
    }
  }, []);

  const userUnivId = profile?.university_id;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(QUIZ_STORAGE_KEY);
      if (raw) setQuizSkills(JSON.parse(raw));
    } catch {
      // Ignore malformed or unavailable storage.
    }
  }, []);

  const handleQuizChange = useCallback((skills: string[]) => {
    setQuizSkills(skills);
    try {
      window.localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(skills));
    } catch {
      // Ignore storage failures.
    }
  }, []);

  const loadProjects = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await dataService.getProjects();
      setProjects(data);
    } catch (err) {
      console.error('Failed to load projects', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  // Deep links such as /#opportunities-board (used by the Explore menu) can
  // arrive before the async board exists. Re-apply the hash once data lands.
  const hashAppliedRef = useRef(false);
  useEffect(() => {
    if (!projects || hashAppliedRef.current) return;
    const id = window.location.hash.replace('#', '');
    if (!id) return;
    hashAppliedRef.current = true;
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [projects]);

  const profileSkills = useMemo(() => profile?.skill_tags ?? [], [profile?.skill_tags]);
  const effectiveSkills = quizSkills ?? profileSkills;
  const matchSkills = useMemo(() => effectiveSkills, [effectiveSkills]);
  const userSkills = useMemo(() => effectiveSkills, [effectiveSkills]);

  const featuredRoles = useMemo<FeaturedRoleCard[]>(() => {
    if (!projects) return [];
    return projects
      .filter((project) => project.status === 'Open')
      .flatMap((project) =>
        project.roles
          .filter((role) => role.status === 'Open')
          .map((role) => ({ project, role }))
      )
      .sort((a, b) => {
        const proDiff = Number(isProjectPro(b.project)) - Number(isProjectPro(a.project));
        if (proDiff !== 0) return proDiff;
        return new Date(b.project.created_at).getTime() - new Date(a.project.created_at).getTime();
      })
      .slice(0, 5);
  }, [projects]);

  // Filter and search logic
  const filteredProjects = useMemo(() => {
    if (!projects) return [];
    return projects.filter((project) => {
      // 0. Closed projects stay hidden unless the visitor opts in.
      if (!showClosedProjects && project.status === 'Closed') {
        return false;
      }

      // 0b. Campus selected from the hero chip.
      if (campusFilter !== 'all' && project.university_id !== campusFilter) {
        return false;
      }

      // 1. Campus Scoping Filter — "My Campus" means exactly the viewer's campus.
      if (selectedCampusScope === 'my-campus') {
        if (!userUnivId || project.university_id !== userUnivId) {
          return false;
        }
      } else if (selectedCampusScope === 'cross-campus') {
        if (!project.is_cross_campus) {
          return false;
        }
      }

      // 2. Search query filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = project.title.toLowerCase().includes(query);
        const matchesDesc = project.description.toLowerCase().includes(query);
        const matchesRole = project.roles.some((r) =>
          r.role_title.toLowerCase().includes(query)
        );
        const matchesSkill = project.roles.some((r) =>
          r.required_skills.some((s) => s.toLowerCase().includes(query))
        );
        if (!matchesTitle && !matchesDesc && !matchesRole && !matchesSkill) {
          return false;
        }
      }

      // 3. Category filter
      if (selectedCategory !== 'All' && project.category !== selectedCategory) {
        return false;
      }

      // 4. Skill filter
      if (selectedSkill !== 'All') {
        const hasSkill = project.roles.some((r) =>
          r.required_skills.some(
            (s) => s.toLowerCase() === selectedSkill.toLowerCase()
          )
        );
        if (!hasSkill) return false;
      }

      // 5. "Only matching my skills" filter
      if (onlyMyMatches && userSkills.length > 0) {
        const hasMatch = project.roles.some((r) => {
          if (r.status !== 'Open') return false;
          const match = calculateSkillMatch(userSkills, r.required_skills);
          return match.scorePercentage >= 35;
        });
        if (!hasMatch) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'recommended') {
        const proDiff = Number(isProjectPro(b)) - Number(isProjectPro(a));
        if (proDiff !== 0) return proDiff;
        const recommendedScoreA = Math.max(
          0,
          ...a.roles
            .filter((r) => r.status === 'Open')
            .map((r) => calculateSkillMatch(userSkills, r.required_skills).scorePercentage)
        );
        const recommendedScoreB = Math.max(
          0,
          ...b.roles
            .filter((r) => r.status === 'Open')
            .map((r) => calculateSkillMatch(userSkills, r.required_skills).scorePercentage)
        );
        if (recommendedScoreB !== recommendedScoreA) return recommendedScoreB - recommendedScoreA;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sortBy === 'newest') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sortBy === 'roles') {
        const aOpen = a.status === 'Open' ? a.roles.filter((r) => r.status === 'Open').length : 0;
        const bOpen = b.status === 'Open' ? b.roles.filter((r) => r.status === 'Open').length : 0;
        return bOpen - aOpen;
      }
      if (sortBy === 'match') {
        const maxScoreA = Math.max(
          0,
          ...a.roles
            .filter((r) => r.status === 'Open')
            .map((r) => calculateSkillMatch(userSkills, r.required_skills).scorePercentage)
        );
        const maxScoreB = Math.max(
          0,
          ...b.roles
            .filter((r) => r.status === 'Open')
            .map((r) => calculateSkillMatch(userSkills, r.required_skills).scorePercentage)
        );
        return maxScoreB - maxScoreA;
      }
      return 0;
    });
  }, [projects, selectedCampusScope, userUnivId, searchQuery, selectedCategory, selectedSkill, onlyMyMatches, showClosedProjects, campusFilter, userSkills, sortBy]);

  // One shared definition for every count on this page (the same helper is used
  // by About). While loading the counts are null and the UI shows a skeleton
  // rather than a stale or partial total.
  const boardCounts = useMemo(
    () => (projects ? computeOpenBoardCounts(projects) : null),
    [projects]
  );
  const totalOpenRoles = boardCounts?.roles ?? 0;
  const heroCounts = boardCounts ?? initialCounts;
  const campusFilterUniversity =
    campusFilter === 'all' ? null : PRESEEDED_UNIVERSITIES.find((university) => university.id === campusFilter) ?? null;

  const handleSelectCampus = useCallback((universityId: string) => {
    setCampusFilter(universityId);
    setSelectedCampusScope('all');
    window.requestAnimationFrame(() => {
      document.getElementById('opportunities-board')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const categories = [
    'All',
    'Hackathon Team',
    'Student Project',
    'Club/UKM',
    'Campus Event',
    'Campus Startup',
  ];
  const advancedFilterCount =
    Number(selectedCategory !== 'All') +
    Number(selectedSkill !== 'All') +
    Number(onlyMyMatches);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCampusScope('all');
    setSelectedCategory('All');
    setSelectedSkill('All');
    setOnlyMyMatches(false);
    setShowClosedProjects(false);
    setCampusFilter('all');
    setSortBy('recommended');
  };

  // Match Quiz "See matching roles": reorder by fit and jump to the board.
  const handleSeeMatches = useCallback(() => {
    setSortBy('match');
    window.requestAnimationFrame(() => {
      document.getElementById('opportunities-board')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  return (
    <div className="flex-1 pb-16 bg-sf-canvas min-h-screen text-slate-100">
      <RevolvingHero
        projects={projects}
        counts={heroCounts}
        onSelectCampus={handleSelectCampus}
        quizSkills={quizSkills ?? profileSkills}
        onSkillsChange={handleQuizChange}
      />

      <ScrollReveal>
        <MatchQuiz
          appliedSkills={matchSkills}
          fromProfile={quizSkills === null && profileSkills.length > 0}
          onChange={handleQuizChange}
          onSeeMatches={handleSeeMatches}
        />
      </ScrollReveal>

      {!isLoading && featuredRoles.length > 0 && (
        <ScrollReveal>
          <FeaturedRolesSection
            cards={featuredRoles}
            matchSkills={matchSkills}
            totalOpenRoles={totalOpenRoles}
            onApplied={loadProjects}
          />
        </ScrollReveal>
      )}

      <section id="opportunities-board" className="container mx-auto max-w-6xl scroll-mt-24 px-4 py-12">
        <ScrollReveal className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">Open opportunities</h2>
            <p className="mt-1 text-sm text-slate-400">Search projects and narrow by campus.</p>
            <span
              aria-hidden="true"
              className="sf-heading-underline mt-3 block h-0.5 w-16 origin-left rounded-full bg-gradient-to-r from-sky-400 to-blue-600"
            />
            {campusFilterUniversity && (
              <button
                type="button"
                onClick={() => setCampusFilter('all')}
                className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-200 transition-transform duration-150 hover:bg-sky-500/20 active:scale-[0.97]"
              >
                Campus: {campusFilterUniversity.short_name}
                <X className="h-3 w-3" aria-hidden="true" />
                <span className="sr-only">Clear campus filter</span>
              </button>
            )}
          </div>
        </ScrollReveal>

        <ScrollReveal className="mb-8">
          <div className="space-y-3 rounded-2xl border border-sf-border bg-sf-surface p-4 sm:p-5">
            {!user && matchSkills.length === 0 && !dismissedMatchHint && (
              <div className="flex items-start justify-between gap-3 rounded-xl border border-sky-500/25 bg-sky-500/10 px-4 py-3 text-xs text-sky-100">
                <span className="flex items-start gap-2">
                  <span aria-hidden="true">🎯</span>
                  <span>
                    Want personalized match scores on every card? Pick 3 skills in the{' '}
                    <a href="#match-quiz" className="font-semibold underline underline-offset-2 hover:text-white">
                      Match Quiz
                    </a>{' '}
                    or sign in.
                  </span>
                </span>
                <button
                  type="button"
                  onClick={dismissMatchHint}
                  aria-label="Dismiss match score hint"
                  className="shrink-0 rounded-lg p-1 text-sky-200 transition-colors hover:bg-sky-500/20 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Search bar */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="project-search"
                type="text"
                placeholder="Search projects, roles, or skills"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white font-medium placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm transition-all"
              />
              <label htmlFor="project-search" className="sr-only">Search campus opportunities</label>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-sf-border pt-3 text-sm">
              <div role="group" aria-label="Campus scope" className="flex items-center gap-2">
                <span className="font-semibold text-slate-300">Campus</span>
                <div className="inline-flex flex-wrap gap-1">
                  <button
                    type="button"
                    aria-pressed={selectedCampusScope === 'my-campus'}
                    onClick={() => {
                      if (!user) {
                        router.push('/login');
                        return;
                      }
                      setSelectedCampusScope('my-campus');
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      selectedCampusScope === 'my-campus'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>My Campus{profile?.university?.short_name ? ` (${profile.university.short_name})` : ''} only</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={selectedCampusScope === 'cross-campus'}
                    onClick={() => setSelectedCampusScope('cross-campus')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      selectedCampusScope === 'cross-campus'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>Cross-campus</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={selectedCampusScope === 'all'}
                    onClick={() => setSelectedCampusScope('all')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      selectedCampusScope === 'all'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    All Campuses
                  </button>
                </div>
              </div>

              <button
                type="button"
                aria-pressed={showClosedProjects}
                onClick={() => setShowClosedProjects((value) => !value)}
                className={`ml-auto inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  showClosedProjects
                    ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                    : 'border-sf-border bg-white/5 text-slate-300 hover:text-white'
                }`}
              >
                <span
                  className={`relative h-4 w-7 rounded-full transition-colors duration-200 ${
                    showClosedProjects ? 'bg-sky-500' : 'bg-slate-600'
                  }`}
                  aria-hidden="true"
                >
                  <span
                    className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                      showClosedProjects ? 'translate-x-3.5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
                Show closed projects
              </button>
            </div>

            <details className="group border-t border-sf-border pt-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg py-1 text-sm font-semibold text-slate-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sf-accent">
                <span>More filters{advancedFilterCount > 0 ? ` · ${advancedFilterCount} active` : ''}</span>
                <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        selectedCategory === cat
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-400 hover:bg-sf-raised hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <label htmlFor="project-skill-filter" className="text-slate-400 font-medium">Filter by Skill:</label>
                  <select
                    id="project-skill-filter"
                    value={selectedSkill}
                    onChange={(e) => setSelectedSkill(e.target.value)}
                    className="rounded-lg border border-sf-field-border bg-sf-inset px-2.5 py-1.5 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
                  >
                    <option value="All">All Campus Skills</option>
                    {POPULAR_CAMPUS_SKILLS.map((skill) => (
                      <option key={skill} value={skill}>
                        {skill}
                      </option>
                    ))}
                  </select>

                  <label htmlFor="project-sort" className="text-slate-400 font-medium">Sort by:</label>
                  <select
                    id="project-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'recommended' | 'match' | 'newest' | 'roles')}
                    className="rounded-lg border border-sf-field-border bg-sf-inset px-2.5 py-1.5 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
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
                        checked={onlyMyMatches}
                        onChange={(event) => setOnlyMyMatches(event.target.checked)}
                        className="h-4 w-4 rounded text-sky-500 focus:ring-sky-500"
                      />
                      Only show roles matching my skills
                    </label>
                  )}
                </div>
              </div>
            </details>

            <p className="flex items-center justify-between gap-3 border-t border-[#1e2d4a] pt-3 text-xs text-slate-400" aria-live="polite" aria-atomic="true">
              {isLoading || projects === null ? (
                <span className="inline-block h-4 w-28 animate-pulse rounded bg-white/10" />
              ) : (
                <span>{filteredProjects.length} {filteredProjects.length === 1 ? 'opportunity' : 'opportunities'} in this view</span>
              )}
              {(searchQuery || selectedCategory !== 'All' || selectedSkill !== 'All' || selectedCampusScope !== 'all' || onlyMyMatches || showClosedProjects) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="sf-link-inline text-xs"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear filters
                </button>
              )}
            </p>
          </div>
        </ScrollReveal>

        {/* Project Feed */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-[#0f172a] rounded-3xl border border-[#1e2d4a] p-6 space-y-4 animate-pulse"
              >
                <div className="h-4 bg-[#16223e] rounded w-1/4" />
                <div className="h-6 bg-[#16223e] rounded w-3/4" />
                <div className="h-16 bg-[#16223e] rounded" />
                <div className="h-10 bg-[#16223e] rounded" />
              </div>
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="rounded-2xl border border-sf-border bg-sf-surface p-8 text-center sm:p-12">
            <div className="w-12 h-12 rounded-2xl bg-[#16223e] text-slate-400 flex items-center justify-center mx-auto">
              <Compass className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-white">No opportunities match these filters</h3>
            <p className="mx-auto max-w-sm text-sm text-slate-400">
              Clear a filter or choose a different campus scope to see more projects.
            </p>
            <button type="button" onClick={resetFilters} className="sf-btn-secondary mt-5 text-xs">
              Reset all filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {filteredProjects.slice(0, 4).map((project, index) => (
                <ScrollReveal key={project.id} delay={(index % 2) * 80}>
                  <ProjectCard project={project} matchSkills={matchSkills} />
                </ScrollReveal>
              ))}
            </div>
            {filteredProjects.length > 4 && (
              <div className="mt-8 flex justify-center">
                <Link href="/opportunities" className="sf-btn-secondary text-sm">
                  See all {filteredProjects.length} opportunities
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </>
        )}
      </section>

      <ScrollReveal>
        <CampusSpotlight projects={projects} onSelectCampus={handleSelectCampus} />
      </ScrollReveal>

      <HowItWorksScrollytelling />
    </div>
  );
}
