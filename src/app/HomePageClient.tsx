'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { ProjectWithRoles } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import dynamic from 'next/dynamic';
import { FeaturedRolesGrid, type FeaturedRoleCard } from '@/components/FeaturedRolesGrid';
import { ExploreSection, type ExploreCampusOption } from '@/components/ExploreSection';
import { CampusPartnerBanner } from '@/components/CampusPartnerBanner';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import type { OpenBoardCounts } from '@/lib/boardCounts';
import { sortProjectsForBoard } from '@/lib/boardSort';
import { isProjectExpired } from '@/lib/projectDeadline';
import { isValidMediaUrl } from '@/lib/mediaUpload';
import { isProjectPro } from '@/lib/subscription';
import type { HeroOpportunityTrack } from '@/lib/taxonomy';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';

const RevolvingHero = dynamic(() => import('@/components/RevolvingHero').then((mod) => mod.RevolvingHero), {
  ssr: false,
  loading: () => <div className="min-h-[420px] w-full" aria-hidden="true" />,
});

const HowItWorksScrollytelling = dynamic(
  () => import('@/components/HowItWorksScrollytelling').then((mod) => mod.HowItWorksScrollytelling),
  { ssr: false, loading: () => <div className="min-h-[320px] w-full" aria-hidden="true" /> }
);

export default function BountyBoardPage({
  initialCounts,
  initialProjects = null,
}: {
  initialCounts: OpenBoardCounts | null;
  initialProjects?: ProjectWithRoles[] | null;
}) {
  void initialCounts;
  const { profile } = useAuth();
  const { isId } = useLanguage();
  const [projects, setProjects] = useState<ProjectWithRoles[] | null>(initialProjects);
  const [isLoading, setIsLoading] = useState(!initialProjects);
  const [campusFilter, setCampusFilter] = useState('all');
  const [heroSearchRequest, setHeroSearchRequest] = useState<{
    query: string;
    track: HeroOpportunityTrack;
    nonce: number;
  } | null>(null);

  const loadProjects = useCallback(async () => {
    try {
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
  const matchSkills = profileSkills;

  const activeProjects = useMemo(
    () => (projects ?? []).filter((project) => !isProjectExpired(project)),
    [projects]
  );

  const featuredRoles = useMemo<FeaturedRoleCard[]>(() => {
    if (!projects) return [];
    return activeProjects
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
  }, [activeProjects, projects]);

  const exploreProjects = useMemo(() => {
    if (!projects) return [];
    const filtered = activeProjects.filter((project) => {
      const hasOpenRole = project.roles.some((role) => role.status === 'Open');
      const isPosterOnly = project.roles.length === 0 && isValidMediaUrl(project.poster_url);
      return (
        project.status === 'Open' &&
        (hasOpenRole || isPosterOnly) &&
        (campusFilter === 'all' || project.university_id === campusFilter)
      );
    });
    return sortProjectsForBoard(filtered, 'recommended', matchSkills);
  }, [activeProjects, campusFilter, matchSkills, projects]);

  const campusOptions = useMemo<ExploreCampusOption[]>(() => {
    const options = new Map<string, ExploreCampusOption>();
    PRESEEDED_UNIVERSITIES.forEach((university) => {
      options.set(university.id, {
        id: university.id,
        shortName: university.short_name,
        count: 0,
      });
    });

    activeProjects.forEach((project) => {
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
  }, [activeProjects]);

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

  const handleHeroSearch = useCallback(
    ({ query, track }: { query: string; track: HeroOpportunityTrack }) => {
      setHeroSearchRequest((prev) => ({
        query,
        track,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
      window.requestAnimationFrame(() => {
        document.getElementById('opportunities-board')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    },
    []
  );

  return (
    <div className="flex-1 bg-sf-canvas pb-16 text-sf-foreground">
      <RevolvingHero
        projects={projects ? activeProjects : null}
        isLoading={isLoading}
        onSelectCampus={handleSelectCampus}
        onSearchBoard={handleHeroSearch}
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
        externalSearch={heroSearchRequest}
        onSelectCampus={handleSelectCampus}
        onClearCampus={() => setCampusFilter('all')}
        onRefresh={loadProjects}
      />

      <div className="container mx-auto max-w-7xl px-4 pb-6 pt-2 sm:px-6">
        <CampusPartnerBanner placement="home-break" variant="strip" />
      </div>

      <HowItWorksScrollytelling />

      <section className="relative isolate overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <div className="relative container mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 md:py-20">
          <HairlineCard innerClassName="sf-surface relative overflow-hidden p-5 sm:p-10 lg:p-12">
            <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-8">
              <div>
                <h2 className="max-w-[16ch] text-balance text-[clamp(1.85rem,7vw,3.75rem)] font-medium leading-[1.04] tracking-[-0.03em] text-[var(--text-primary)]">
                  {isId ? 'Mulai proyek kampus berikutnya' : 'Start your next campus build'}
                </h2>
                <p className="mt-3 max-w-xl text-pretty text-sm text-[var(--text-secondary)] sm:mt-4">
                  {isId
                    ? 'Verifikasi email .ac.id atau .edu kamu, telusuri peran terbuka, dan kirim pengajuan pertamamu minggu ini.'
                    : 'Verify your .ac.id or .edu email, scan open roles, and send your first pitch this week.'}
                </p>
                <p className="mt-3 text-xs text-[var(--text-muted)]">
                  {isId
                    ? 'Gratis selamanya untuk menjelajah & melamar · Promo Peluncuran hemat hingga 68% · '
                    : 'Free forever to browse & apply · Launch Offer up to 68% off · '}
                  <Link
                    href="/pricing"
                    className="font-medium text-[var(--sf-action)] underline decoration-[var(--sf-action)]/40 underline-offset-4 transition-colors hover:decoration-[var(--sf-action)]"
                  >
                    {isId ? 'Lihat promo Plus & Pro' : 'View Plus & Pro promo'}
                  </Link>
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
                <a href="#opportunities-board" className="sf-btn-primary h-11 px-5 text-sm">
                  {isId ? 'Jelajahi peran terbuka' : 'Browse open roles'}
                </a>
                <Link
                  href="/login?mode=signup"
                  className="sf-btn-secondary h-11 px-5 text-sm"
                >
                  {isId ? 'Buat akun gratis' : 'Create free account'}
                </Link>
              </div>
            </div>
          </HairlineCard>
        </div>
      </section>
    </div>
  );
}
