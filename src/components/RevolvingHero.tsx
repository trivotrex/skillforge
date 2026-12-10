'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Building2, Clock, Globe, Search } from 'lucide-react';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { isProjectBoosted, isProjectPro } from '@/lib/subscription';
import { HERO_OPPORTUNITY_TRACKS, type HeroOpportunityTrack } from '@/lib/taxonomy';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { useLanguage, type AppLanguage } from '@/context/LanguageContext';
import { getLocaleTag, translateCategory, translateHeroTrack } from '@/lib/i18n';
import type { ProjectWithRoles, RoleNeeded } from '@/types/database';

const HERO_CAMPUSES = [
  { id: 'univ-ui', code: 'UI' },
  { id: 'univ-itb', code: 'ITB' },
  { id: 'univ-ugm', code: 'UGM' },
  { id: 'univ-binus', code: 'BINUS' },
  { id: 'univ-ub', code: 'UB' },
  { id: 'univ-its', code: 'ITS' },
] as const;

function formatHeroDeadline(iso: string | undefined, language: AppLanguage): string {
  const isId = language === 'id';
  if (!iso) return isId ? 'Fleksibel' : 'Rolling';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return isId ? 'Fleksibel' : 'Rolling';
  const formatted = new Intl.DateTimeFormat(getLocaleTag(language), {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
  return isId ? `Tutup ${formatted}` : `Closes ${formatted}`;
}

interface RevolvingHeroProps {
  projects: ProjectWithRoles[] | null;
  isLoading?: boolean;
  onSelectCampus: (universityId: string) => void;
  onSearchBoard: (params: { query: string; track: HeroOpportunityTrack }) => void;
}

export function RevolvingHero({
  projects,
  isLoading = false,
  onSelectCampus,
  onSearchBoard,
}: RevolvingHeroProps) {
  const { language, isId } = useLanguage();
  const [heroQuery, setHeroQuery] = useState('');
  const [heroTrack, setHeroTrack] = useState<HeroOpportunityTrack>('all');

  const realOpenings = useMemo<Array<{ project: ProjectWithRoles; role: RoleNeeded }>>(() => {
    if (!projects || projects.length === 0) return [];
    const candidates: Array<{ project: ProjectWithRoles; role: RoleNeeded }> = [];
    for (const project of projects) {
      if (project.status !== 'Open') continue;
      for (const role of project.roles) {
        if (role.status === 'Open') {
          candidates.push({ project, role });
        }
      }
    }
    candidates.sort((a, b) => {
      const boostDiff = Number(isProjectBoosted(b.project)) - Number(isProjectBoosted(a.project));
      if (boostDiff !== 0) return boostDiff;
      const proDiff = Number(isProjectPro(b.project)) - Number(isProjectPro(a.project));
      if (proDiff !== 0) return proDiff;
      return new Date(b.project.created_at).getTime() - new Date(a.project.created_at).getTime();
    });
    return candidates.slice(0, 3);
  }, [projects]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearchBoard({ query: heroQuery.trim(), track: heroTrack });
  };

  return (
    <section
      id="hero"
      className="relative isolate overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
    >
      {/* Campus workspace backdrop blended cleanly into the canvas */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-campus-studio.jpg"
          alt=""
          width={1920}
          height={1080}
          fetchPriority="high"
          className="sf-hero-backdrop-img h-full w-full object-cover object-center sm:object-right"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, var(--bg-canvas) 0%, color-mix(in srgb, var(--bg-canvas) 95%, transparent) 44%, color-mix(in srgb, var(--bg-canvas) 40%, transparent) 100%), linear-gradient(180deg, color-mix(in srgb, var(--bg-canvas) 20%, transparent) 0%, transparent 32%, var(--bg-canvas) 100%)',
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-12 lg:py-16">
        <div className="grid items-center gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left column: standout headline, supporting subline, search + filter bar, CTAs, campus row */}
          <div className="min-w-0 lg:col-span-6">
            <h1 className="sf-hero-heading max-w-[15ch] text-[2.25rem] leading-[1.06] text-[var(--text-primary)] sm:text-[3rem] sm:leading-[1.04] lg:text-[3.65rem] lg:leading-[1.02]">
              {isId ? (
                <>
                  Di balik setiap acara kampus hebat ada{' '}
                  <span className="text-[var(--sf-action)]">timnya.</span>
                </>
              ) : (
                <>
                  Behind every great campus event is{' '}
                  <span className="text-[var(--sf-action)]">its crew.</span>
                </>
              )}
            </h1>

            <p className="mt-3.5 max-w-lg text-[15px] font-medium leading-relaxed text-[var(--text-primary)]/80 sm:mt-4 sm:text-base">
              {isId
                ? 'Bangun bersama rekan kampus terverifikasi di berbagai kepanitiaan, organisasi, dan tim kompetisi.'
                : 'Build with verified campus teammates across committees, organizations, and competition teams.'}
            </p>

            {/* Compact Search & Filter Bar */}
            <form
              onSubmit={handleSubmit}
              className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 p-1.5 backdrop-blur-md transition-colors focus-within:border-[var(--border-strong)] sm:mt-6"
            >
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
                <div className="relative flex min-w-0 flex-1 items-center">
                  <Search
                    className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={heroQuery}
                    onChange={(event) => setHeroQuery(event.target.value)}
                    placeholder={isId ? 'Cari peran, acara, atau skill...' : 'Search roles, events, or skills...'}
                    aria-label={isId ? 'Cari peran, acara, atau skill' : 'Search roles, events, or skills'}
                    className="sf-input-plain h-10 w-full min-w-0 pl-9 pr-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none sm:text-sm"
                  />
                </div>

                <span
                  aria-hidden="true"
                  className="hidden h-6 w-px shrink-0 bg-[var(--border-subtle)] sm:block"
                />

                <div className="flex items-center gap-1.5">
                  <CustomSelect
                    size="md"
                    variant="inset"
                    searchable={false}
                    value={heroTrack}
                    onChange={(val) => setHeroTrack(val as HeroOpportunityTrack)}
                    options={HERO_OPPORTUNITY_TRACKS.map((track) => ({
                      value: track.value,
                      label: translateHeroTrack(track.value, language),
                    }))}
                    ariaLabel={isId ? 'Filter berdasarkan jenis peluang' : 'Filter by opportunity type'}
                    className="min-w-0 flex-1 rounded-lg sm:w-48 sm:flex-none"
                  />

                  <button
                    type="submit"
                    className="sf-btn-primary h-10 shrink-0 rounded-lg px-4 text-xs sm:text-sm"
                  >
                    {isId ? 'Cari' : 'Search'}
                  </button>
                </div>
              </div>
            </form>

            {/* Primary & Secondary Actions */}
            <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 sm:mt-4">
              <a
                href="#opportunities-board"
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:text-[var(--sf-action)] sm:text-sm"
              >
                {isId ? 'Jelajahi Peran Terbuka' : 'Browse Open Roles'}
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
              <span aria-hidden="true" className="text-[var(--border-strong)]">
                ·
              </span>
              <Link
                href="/projects/create"
                className="sf-btn-secondary h-9 rounded-lg bg-[var(--bg-surface)]/85 px-3.5 text-xs backdrop-blur-sm"
              >
                {isId ? 'Buka Lowongan' : 'Post an Opening'}
              </Link>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[var(--text-muted)] sm:mt-6 sm:text-[13px]">
              {isId ? 'Terbuka untuk mahasiswa dari ' : 'Open to students across '}
              {HERO_CAMPUSES.map((campus, index) => (
                <React.Fragment key={campus.id}>
                  {index > 0 && ', '}
                  <button
                    type="button"
                    onClick={() => onSelectCampus(campus.id)}
                    className="font-medium text-[var(--text-secondary)] underline-offset-4 transition-colors hover:text-[var(--text-primary)] hover:underline"
                  >
                    {campus.code}
                  </button>
                </React.Fragment>
              ))}{' '}
              {isId ? '& lainnya' : '& more'}
            </p>
          </div>

          {/* Right column: real live open roles or clean empty state */}
          <div className="min-w-0 lg:col-span-6">
            {isLoading && projects === null ? (
              <div className="flex flex-col gap-2.5 sm:gap-3" aria-busy="true" aria-label={isId ? 'Memuat peran terbuka' : 'Loading open roles'}>
                {[0, 1, 2].map((slot) => (
                  <div
                    key={slot}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 p-3.5 backdrop-blur-md sm:p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="h-5 w-24 animate-pulse rounded-md bg-[var(--bg-elevated)]" />
                      <div className="h-4 w-20 animate-pulse rounded bg-[var(--bg-elevated)]" />
                    </div>
                    <div className="mt-2.5 h-5 w-3/4 animate-pulse rounded bg-[var(--bg-elevated)]" />
                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="h-4 w-16 animate-pulse rounded bg-[var(--bg-elevated)]" />
                      <div className="h-4 w-16 animate-pulse rounded bg-[var(--bg-elevated)]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : realOpenings.length > 0 ? (
              <div className="flex flex-col gap-2.5 sm:gap-3">
                {realOpenings.map(({ project, role }) => {
                  const university =
                    project.university ||
                    PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
                  const isCrossCampus = Boolean(project.is_cross_campus);
                  const scopeLabel = isCrossCampus
                    ? university?.short_name
                      ? `${university.short_name} · ${isId ? 'Terbuka' : 'Open'}`
                      : isId
                        ? 'Terbuka Nasional'
                        : 'Open National'
                    : university?.short_name || (isId ? 'Kampus' : 'Campus');
                  const ScopeIcon = isCrossCampus ? Globe : Building2;

                  return (
                    <Link
                      key={role.id}
                      href={`/projects/${project.id}`}
                      className="group block rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 p-3.5 backdrop-blur-md transition-colors hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sf-action)] sm:p-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                          {translateCategory(project.category, language)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs tabular-nums text-[var(--text-muted)]">
                          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {formatHeroDeadline(project.application_deadline, language)}
                        </span>
                      </div>

                      <p className="mt-2 truncate text-[15px] font-semibold leading-snug text-[var(--text-primary)] sm:mt-2.5 sm:text-base">
                        {role.role_title}{' '}
                        <span className="font-normal text-[var(--text-muted)]">—</span>{' '}
                        <span className="font-medium text-[var(--text-secondary)]">{project.title}</span>
                      </p>

                      <div className="mt-2 flex items-center justify-between gap-3 text-xs sm:mt-2.5">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                          <ScopeIcon className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                          {scopeLabel}
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-[var(--text-muted)] transition-colors group-hover:text-[var(--sf-action)]">
                          {isId ? 'Lihat peran' : 'View role'}
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 p-6 backdrop-blur-md sm:p-7">
                <p className="text-base font-semibold text-[var(--text-primary)]">
                  {isId ? 'Belum ada peran terbuka' : 'No open roles yet'}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {isId
                    ? 'Jadilah yang pertama membuka lowongan untuk kepanitiaan, organisasi kampus, atau tim kompetisimu.'
                    : 'Be the first to post an opening for your campus committee, organization, or competition team.'}
                </p>
                <Link
                  href="/projects/create"
                  className="sf-btn-primary mt-4 h-10 px-4 text-xs sm:text-sm"
                >
                  {isId ? 'Buka Lowongan' : 'Post an Opening'}
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
