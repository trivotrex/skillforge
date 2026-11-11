'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { ProjectWithRoles } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { RevolvingHero } from '@/components/RevolvingHero';
import { FeaturedRolesGrid, type FeaturedRoleCard } from '@/components/FeaturedRolesGrid';
import { ExploreSection } from '@/components/ExploreSection';
import { computeOpenBoardCounts, type OpenBoardCounts } from '@/lib/boardCounts';
import { sortProjectsForBoard } from '@/lib/boardSort';
import { isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';

const QUIZ_STORAGE_KEY = 'skillforge_quiz_skills';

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

  const exploreProjects = useMemo(() => {
    if (!projects) return [];
    const filtered = projects.filter(
      (project) =>
        project.status === 'Open' &&
        (campusFilter === 'all' || project.university_id === campusFilter)
    );
    return sortProjectsForBoard(filtered, 'recommended', matchSkills);
  }, [campusFilter, matchSkills, projects]);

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

      <ExploreSection
        projects={exploreProjects}
        matchSkills={matchSkills}
        isLoading={isLoading}
        campusName={campusFilterUniversity?.short_name ?? null}
        onClearCampus={() => setCampusFilter('all')}
      />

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
            <p className="mt-1 text-sm text-sf-muted">Join free and apply when you find a fit.</p>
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
