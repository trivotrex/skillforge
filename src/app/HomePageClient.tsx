'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { ProjectWithRoles } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { RevolvingHero } from '@/components/RevolvingHero';
import { FeaturedRolesGrid, type FeaturedRoleCard } from '@/components/FeaturedRolesGrid';
import { ExploreSection, type ExploreCampusOption } from '@/components/ExploreSection';
import { HowItWorksScrollytelling } from '@/components/HowItWorksScrollytelling';
import { Aurora } from '@/components/ui/magic-primitives';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import { LivePulseDot } from '@/components/ui/uiverse-micro';
import { Magnet } from '@/components/react-bits/Magnet';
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
        <Aurora className="opacity-60" />
        <div aria-hidden="true" className="sf-grid-field absolute inset-0 opacity-60" />
        <div className="relative container mx-auto max-w-6xl px-4 py-16">
          <HairlineCard innerClassName="relative overflow-hidden p-6 sm:p-10">
            <div aria-hidden="true" className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[var(--sf-action)]/10 blur-3xl" />
            <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
              <div>
                <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
                  <LivePulseDot tone="emerald" />
                  04 / Your move
                </p>
                <h2 className="mt-3 max-w-2xl text-[clamp(2.2rem,4.8vw,4.4rem)] font-black leading-[0.96] tracking-[-0.055em] text-[var(--text-primary)]">
                  Ready to find your squad?
                </h2>
                <p className="mt-3 max-w-xl text-sm text-[var(--text-secondary)]">
                  Join free, scan the live board, and send your first pitch this week.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Magnet>
                  <a href="#opportunities-board" className="sf-btn-primary h-11 px-5 text-sm">
                    Browse roles
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </Magnet>
                <Magnet>
                  <Link
                    href="/login?mode=signup"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
                  >
                    Join free
                  </Link>
                </Magnet>
              </div>
            </div>
            <div className="relative mt-8 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-4 font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3 w-3 text-[var(--sf-action)]" aria-hidden="true" />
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
