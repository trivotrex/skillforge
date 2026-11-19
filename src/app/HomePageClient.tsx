'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { ProjectWithRoles } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { RevolvingHero } from '@/components/RevolvingHero';
import { FeaturedRolesGrid, type FeaturedRoleCard } from '@/components/FeaturedRolesGrid';
import { ExploreSection, type ExploreCampusOption } from '@/components/ExploreSection';
import { HowItWorksScrollytelling } from '@/components/HowItWorksScrollytelling';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import { LivePulseDot } from '@/components/ui/uiverse-micro';
import { computeOpenBoardCounts, type OpenBoardCounts } from '@/lib/boardCounts';
import { sortProjectsForBoard } from '@/lib/boardSort';
import { isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';

const QUIZ_STORAGE_KEY = 'skillforge_quiz_skills';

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

  const campusOptions = useMemo<ExploreCampusOption[]>(() => {
    const options = new Map<string, ExploreCampusOption>();
    PRESEEDED_UNIVERSITIES.forEach((university) => {
      options.set(university.id, {
        id: university.id,
        shortName: university.short_name,
        count: 0,
      });
    });

    (projects ?? []).forEach((project) => {
      const university =
        project.university ||
        PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
      if (!university) return;
      const existing = options.get(university.id) ?? {
        id: university.id,
        shortName: university.short_name,
        count: 0,
      };
      existing.count += project.status === 'Open'
        ? project.roles.filter((role) => role.status === 'Open').length
        : 0;
      options.set(university.id, existing);
    });

    return Array.from(options.values()).sort(
      (a, b) => b.count - a.count || a.shortName.localeCompare(b.shortName)
    );
  }, [projects]);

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
        onApplied={loadProjects}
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
        campusId={campusFilter}
        campusOptions={campusOptions}
        onSelectCampus={handleSelectCampus}
        onClearCampus={() => setCampusFilter('all')}
      />

      <HowItWorksScrollytelling />

      <section className="relative isolate overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <div className="relative container mx-auto max-w-6xl px-4 py-16">
          <HairlineCard innerClassName="relative overflow-hidden p-6 sm:p-10">
            <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
              <div>
                <h2 className="max-w-[20ch] text-balance text-[clamp(2.2rem,4.8vw,4.4rem)] font-bold leading-[0.98] tracking-[-0.045em] text-[var(--text-primary)]">
                  Ready to find your squad?
                </h2>
                <p className="mt-3 max-w-xl text-pretty text-sm text-[var(--text-secondary)]">
                  Join free, scan the live board, and send your first pitch this week.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a href="#opportunities-board" className="sf-btn-primary h-11 px-5 text-sm">
                  Browse roles
                  <ArrowRight className="h-4 w-4 translate-x-[0.5px]" aria-hidden="true" />
                </a>
                <Link
                  href="/login?mode=signup"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-transparent px-5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface)]"
                >
                  Join free
                </Link>
              </div>
            </div>
            <div className="relative mt-8 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-4 text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <LivePulseDot tone="emerald" />
                Free for verified students
              </span>
              <span>.ac.id / .edu only</span>
              <span>No card required</span>
            </div>
          </HairlineCard>
        </div>
      </section>
    </div>
  );
}
