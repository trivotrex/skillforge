'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search, X } from 'lucide-react';
import type { ProjectWithRoles } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { RevolvingHero } from '@/components/RevolvingHero';
import { FeaturedRolesGrid, type FeaturedRoleCard } from '@/components/FeaturedRolesGrid';
import { ProjectPreviewCard } from '@/components/ProjectPreviewCard';
import { ScrollReveal } from '@/components/ScrollReveal';
import { computeOpenBoardCounts, type OpenBoardCounts } from '@/lib/boardCounts';
import { sortProjectsForBoard } from '@/lib/boardSort';
import { isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';

const QUIZ_STORAGE_KEY = 'skillforge_quiz_skills';
const CATEGORIES = ['All', 'Hackathon Team', 'Student Project', 'Club/UKM', 'Campus Startup'];

const STEPS = [
  {
    title: 'Verify your campus',
    body: 'Sign in with a .ac.id or .edu email so every profile maps to a real student.',
  },
  {
    title: 'Build your skill profile',
    body: 'Add your major, cohort, and the skills you actually want to use this semester.',
  },
  {
    title: 'Apply or post a role',
    body: 'Pitch a team in 30 seconds, or post an open role and review the matches.',
  },
];

export default function BountyBoardPage({ initialCounts }: { initialCounts: OpenBoardCounts | null }) {
  const { profile } = useAuth();
  const [projects, setProjects] = useState<ProjectWithRoles[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [campusFilter, setCampusFilter] = useState('all');
  const [quizSkills, setQuizSkills] = useState<string[] | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(QUIZ_STORAGE_KEY);
      if (raw) setQuizSkills(JSON.parse(raw));
    } catch {
      // Storage is optional.
    }
  }, []);

  const handleQuizChange = useCallback((skills: string[]) => {
    setQuizSkills(skills);
    try {
      window.localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(skills));
    } catch {
      // Storage is optional.
    }
  }, []);

  const loadProjects = useCallback(async () => {
    try {
      setIsLoading(true);
      setProjects(await dataService.getProjects());
    } catch (error) {
      console.error('Failed to load projects', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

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
  const matchSkills = quizSkills ?? profileSkills;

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
      .slice(0, 3);
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (!projects) return [];
    const filtered = projects.filter((project) => {
      if (project.status !== 'Open') return false;
      if (campusFilter !== 'all' && project.university_id !== campusFilter) return false;
      if (selectedCategory !== 'All' && project.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        return (
          project.title.toLowerCase().includes(query) ||
          project.description.toLowerCase().includes(query) ||
          project.roles.some((role) => role.role_title.toLowerCase().includes(query)) ||
          project.roles.some((role) =>
            role.required_skills.some((skill) => skill.toLowerCase().includes(query))
          )
        );
      }
      return true;
    });
    return sortProjectsForBoard(filtered, 'recommended', matchSkills);
  }, [campusFilter, matchSkills, projects, searchQuery, selectedCategory]);

  const boardCounts = useMemo(() => (projects ? computeOpenBoardCounts(projects) : null), [projects]);
  const heroCounts = boardCounts ?? initialCounts;
  const campusFilterUniversity =
    campusFilter === 'all'
      ? null
      : PRESEEDED_UNIVERSITIES.find((university) => university.id === campusFilter) ?? null;

  const handleSelectCampus = useCallback((universityId: string) => {
    setCampusFilter(universityId);
    window.requestAnimationFrame(() => {
      document.getElementById('opportunities-board')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setCampusFilter('all');
  };

  const hasFilters = Boolean(searchQuery || selectedCategory !== 'All' || campusFilter !== 'all');

  return (
    <div className="flex-1 bg-sf-canvas pb-16 text-sf-foreground">
      <RevolvingHero
        projects={projects}
        counts={heroCounts}
        onSelectCampus={handleSelectCampus}
        quizSkills={quizSkills ?? profileSkills}
        onSkillsChange={handleQuizChange}
      />

      {!isLoading && featuredRoles.length > 0 && (
        <FeaturedRolesGrid
          cards={featuredRoles}
          matchSkills={matchSkills}
          onApplied={loadProjects}
        />
      )}

      <section id="opportunities-board" className="container mx-auto max-w-6xl scroll-mt-24 px-4 py-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-sf-foreground sm:text-2xl">Open opportunities</h2>
            <p className="mt-1 text-sm text-sf-muted">Search or pick a category.</p>
          </div>
          <Link href="/opportunities" className="sf-link-inline text-xs">
            View all opportunities
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mb-8 space-y-4 rounded-2xl border border-sf-border bg-sf-surface p-4 sm:p-5">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sf-quiet" aria-hidden="true" />
            <input
              id="project-search"
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search projects, roles, or skills"
              className="w-full rounded-xl border border-sf-border bg-sf-inset py-2.5 pl-10 pr-4 text-sm text-sf-foreground placeholder:text-sf-quiet focus:outline-none focus:ring-2 focus:ring-sf-action/30"
            />
            <label htmlFor="project-search" className="sr-only">
              Search campus opportunities
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={selectedCategory === category}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectedCategory === category
                    ? 'bg-sf-action text-[#1b1208]'
                    : 'border border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
                }`}
              >
                {category}
              </button>
            ))}

            {campusFilterUniversity && (
              <button
                type="button"
                onClick={() => setCampusFilter('all')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sf-action/35 bg-sf-action/10 px-3 py-1.5 text-xs font-semibold text-sf-foreground"
              >
                {campusFilterUniversity.short_name}
                <X className="h-3 w-3" aria-hidden="true" />
                <span className="sr-only">Clear campus filter</span>
              </button>
            )}

            {hasFilters && (
              <button type="button" onClick={resetFilters} className="ml-auto text-xs font-semibold text-sf-muted hover:text-sf-foreground">
                Clear
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="h-56 animate-pulse rounded-2xl border border-sf-border bg-sf-surface" />
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="rounded-2xl border border-sf-border bg-sf-surface p-10 text-center">
            <h3 className="text-base font-bold text-sf-foreground">No opportunities match these filters</h3>
            <p className="mt-1 text-sm text-sf-muted">Clear the search or choose another category.</p>
            <button type="button" onClick={resetFilters} className="sf-btn-secondary mt-5 text-xs">
              Reset filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {filteredProjects.slice(0, 4).map((project, index) => (
                <ScrollReveal key={project.id} delay={(index % 2) * 80}>
                  <ProjectPreviewCard project={project} matchSkills={matchSkills} />
                </ScrollReveal>
              ))}
            </div>
            <div className="mt-8 flex justify-center">
              <Link href="/opportunities" className="sf-btn-secondary text-sm">
                View all {filteredProjects.length} opportunities
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </section>

      <section id="how-it-works" className="border-t border-sf-border bg-sf-rail/40">
        <div className="container mx-auto max-w-6xl scroll-mt-24 px-4 py-16">
          <div className="max-w-2xl">
            <h2 className="text-xl font-bold text-sf-foreground sm:text-2xl">How it works</h2>
            <p className="mt-1 text-sm text-sf-muted">Three steps from a verified account to a working team.</p>
          </div>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="rounded-2xl border border-sf-border bg-sf-surface p-6">
                <span className="font-mono text-xs font-bold tabular-nums text-sf-action">
                  0{index + 1}
                </span>
                <h3 className="mt-3 text-base font-bold text-sf-foreground">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-sf-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container mx-auto max-w-6xl px-4 py-16">
        <div className="flex flex-col items-start justify-between gap-5 rounded-3xl border border-sf-border bg-sf-surface p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="text-xl font-bold text-sf-foreground sm:text-2xl">Ready to find your squad?</h2>
            <p className="mt-1 text-sm text-sf-muted">Join free, browse every campus, and apply when you find a fit.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="#opportunities-board" className="sf-btn-primary text-sm">
              Browse roles
            </a>
            <Link href="/login?mode=signup" className="sf-btn-secondary text-sm">
              Join free
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
