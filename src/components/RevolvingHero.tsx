'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { RotatingText } from '@/components/react-bits/RotatingText';
import { Marquee, NumberTicker } from '@/components/ui/magic-primitives';
import { CampusStamp } from '@/components/ui/CampusStamp';
import { RoleApplyModal } from '@/components/RoleApplyModal';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isProjectPro } from '@/lib/subscription';
import type { OpenBoardCounts } from '@/lib/boardCounts';
import type { ProjectWithRoles, University } from '@/types/database';

const ROTATING_TRACKS = [
  'hackathons',
  'capstones',
  'student startups',
  'UKM teams',
];

const QUICK_SKILLS = [
  'React',
  'TypeScript',
  'Figma',
  'UI/UX Design',
  'Python',
  'Next.js',
];

const LOCAL_CAMPUS_IDS = new Set([
  'univ-ui',
  'univ-itb',
  'univ-ugm',
  'univ-unair',
  'univ-its',
  'univ-ub',
  'univ-unpad',
  'univ-undip',
  'univ-uns',
  'univ-ipb',
  'univ-unhas',
  'univ-usu',
  'univ-unud',
  'univ-uny',
  'univ-unj',
  'univ-ciputra',
  'univ-binus',
  'univ-telkom',
  'univ-uph',
  'univ-trisakti',
  'univ-untar',
  'univ-atmajaya',
  'univ-unpar',
  'univ-petra',
  'univ-umn',
  'univ-president',
  'univ-ubaya',
  'univ-uii',
]);

interface RevolvingHeroProps {
  projects: ProjectWithRoles[] | null;
  counts: OpenBoardCounts | null;
  onSelectCampus: (universityId: string) => void;
  quizSkills?: string[];
  onSkillsChange?: (skills: string[]) => void;
  onApplied?: () => void;
}

export function RevolvingHero({
  projects,
  counts,
  onSelectCampus,
  quizSkills,
  onSkillsChange,
  onApplied,
}: RevolvingHeroProps) {
  const [skills, setSkills] = useState<string[]>(quizSkills ?? []);
  const [deckIndex, setDeckIndex] = useState(0);
  const [quickApply, setQuickApply] = useState<{
    project: ProjectWithRoles;
    role: ProjectWithRoles['roles'][number];
  } | null>(null);

  useEffect(() => {
    if (quizSkills) setSkills(quizSkills);
  }, [quizSkills]);

  const campuses = useMemo(() => {
    const catalog = new Map<string, University>();
    PRESEEDED_UNIVERSITIES.forEach((university) => catalog.set(university.id, university));

    (projects ?? []).forEach((project) => {
      const university =
        project.university ||
        (project.university_id
          ? PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id)
          : undefined);

      if (university) {
        catalog.set(university.id, university);
      }
    });

    return Array.from(catalog.values()).sort((a, b) =>
      a.short_name.localeCompare(b.short_name)
    );
  }, [projects]);

  const campusRoleCounts = useMemo(() => {
    const countsByCampus = new Map<string, number>();
    (projects ?? []).forEach((project) => {
      if (project.status !== 'Open') return;
      const open = project.roles.filter((role) => role.status === 'Open').length;
      countsByCampus.set(
        project.university_id ?? '',
        (countsByCampus.get(project.university_id ?? '') ?? 0) + open
      );
    });
    return countsByCampus;
  }, [projects]);

  const liveDeck = useMemo(() => {
    return (projects ?? [])
      .filter((project) => project.status === 'Open')
      .flatMap((project) =>
        project.roles
          .filter((role) => role.status === 'Open')
          .map((role) => ({
            project,
            role,
            match: calculateSkillMatch(skills, role.required_skills),
          }))
      )
      .sort((a, b) => {
        if (skills.length > 0 && b.match.scorePercentage !== a.match.scorePercentage) {
          return b.match.scorePercentage - a.match.scorePercentage;
        }
        const proDiff = Number(isProjectPro(b.project)) - Number(isProjectPro(a.project));
        if (proDiff !== 0) return proDiff;
        return new Date(b.project.created_at).getTime() - new Date(a.project.created_at).getTime();
      })
      .slice(0, 6);
  }, [projects, skills]);

  useEffect(() => {
    if (deckIndex >= liveDeck.length && liveDeck.length > 0) {
      setDeckIndex(0);
    }
  }, [deckIndex, liveDeck.length]);

  const currentItem = liveDeck[deckIndex] ?? null;
  const currentCampus = currentItem
    ? currentItem.project.university ||
      PRESEEDED_UNIVERSITIES.find((u) => u.id === currentItem.project.university_id)
    : null;
  const isLoading = projects === null;

  const stripCampuses = useMemo(() => {
    const ranked = [...campuses].sort((a, b) => {
      const roleDiff =
        (campusRoleCounts.get(b.id) ?? 0) - (campusRoleCounts.get(a.id) ?? 0);
      return roleDiff !== 0 ? roleDiff : a.short_name.localeCompare(b.short_name);
    });
    const active = ranked.filter((item) => (campusRoleCounts.get(item.id) ?? 0) > 0);
    const activeIds = new Set(active.map((item) => item.id));
    const upcoming = ranked
      .filter((item) => !activeIds.has(item.id) && LOCAL_CAMPUS_IDS.has(item.id))
      .slice(0, 8);
    return [...active, ...upcoming];
  }, [campuses, campusRoleCounts]);

  const activeCampusCount = stripCampuses.filter(
    (item) => (campusRoleCounts.get(item.id) ?? 0) > 0
  ).length;
  const displayedCampusCount = activeCampusCount > 0 ? activeCampusCount : counts?.campuses ?? 0;

  const toggleSkill = useCallback(
    (skill: string) => {
      setSkills((current) => {
        const next = current.includes(skill)
          ? current.filter((item) => item !== skill)
          : [...current, skill].slice(0, 6);
        onSkillsChange?.(next);
        return next;
      });
    },
    [onSkillsChange]
  );

  const deckSkillsToShow = useMemo(() => {
    const req = currentItem?.role.required_skills ?? [];
    return Array.from(new Set([...req, ...QUICK_SKILLS])).slice(0, 6);
  }, [currentItem]);

  return (
    <section
      id="hero"
      className="relative isolate flex min-h-[calc(100svh-56px)] flex-col justify-between overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
    >
      {/* Ambient sunlit campus-studio backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-campus-studio.jpg"
          alt=""
          width={1920}
          height={1080}
          fetchPriority="high"
          className="sf-hero-scene-img h-full w-full object-cover object-right"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, var(--bg-canvas) 0%, color-mix(in srgb, var(--bg-canvas) 90%, transparent) 46%, color-mix(in srgb, var(--bg-canvas) 62%, transparent) 100%)',
          }}
        />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between px-4 pb-8 pt-6 sm:px-6 sm:pb-10 sm:pt-8">
        {/* Top architectural hairline strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-2 font-medium text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--sf-emerald)]" aria-hidden="true" />
            Verified .ac.id &amp; .edu campus board
          </span>
          <div className="flex flex-wrap items-center gap-4 tabular-nums">
            <span>
              <NumberTicker value={counts?.projects ?? 0} className="font-semibold text-[var(--text-primary)]" />{' '}
              projects
            </span>
            <span aria-hidden="true" className="text-[var(--border-strong)]">/</span>
            <span>
              <NumberTicker value={counts?.roles ?? 0} className="font-semibold text-[var(--text-primary)]" />{' '}
              open roles
            </span>
            <span aria-hidden="true" className="text-[var(--border-strong)]">/</span>
            <span>
              <NumberTicker value={displayedCampusCount} className="font-semibold text-[var(--text-primary)]" />{' '}
              campuses
            </span>
          </div>
        </div>

        {/* Balanced 12-column editorial split: dynamic headline left + interactive live squad deck right */}
        <div className="my-auto grid gap-10 py-10 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-12">
          <div className="lg:col-span-6">
            <h1 className="max-w-[14ch] text-balance text-[clamp(2.65rem,5.4vw,4.5rem)] font-medium leading-[1.03] tracking-[-0.03em] text-[var(--text-primary)]">
              Build with verified campus teammates for{' '}
              <RotatingText
                texts={ROTATING_TRACKS}
                intervalMs={2800}
                className="text-[var(--sf-action)]"
              />
            </h1>

            <p className="mt-5 max-w-lg text-pretty text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Pick your skills to see live fit scores, pitch any open role in 30 seconds, and unlock
              private squad chat once shortlisted.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href="#opportunities-board" className="sf-btn-primary h-11 pl-5 pr-4 text-sm">
                Explore live board
                <ArrowRight className="h-4 w-4 translate-x-[0.5px]" aria-hidden="true" />
              </a>
              <Link
                href="/projects/create"
                className="sf-btn-secondary h-11 bg-[var(--bg-surface)]/85 px-5 text-sm backdrop-blur-sm"
              >
                Post a project
              </Link>
            </div>

            {/* Quick campus jump stamps */}
            <div className="mt-8 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[var(--text-muted)]">Jump to campus:</span>
              {stripCampuses.slice(0, 6).map((campusItem) => (
                <button
                  key={campusItem.id}
                  type="button"
                  onClick={() => onSelectCampus(campusItem.id)}
                  className="transition-transform active:scale-[0.97]"
                >
                  <CampusStamp
                    code={campusItem.short_name}
                    className="cursor-pointer transition-colors hover:border-[var(--sf-action)]"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right column: Interactive Live Role Deck (ReactBits SpotlightCard + live skill-match simulator) */}
          <div className="lg:col-span-6">
            <SpotlightCard className="sf-surface rounded-2xl p-5 sm:p-6">
              {/* Deck Header + Prev/Next Controls */}
              <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--sf-emerald)]" aria-hidden="true" />
                  <span className="font-mono text-xs font-medium text-[var(--text-secondary)]">
                    Live role simulator
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="mr-1 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                    {liveDeck.length > 0
                      ? `${String(deckIndex + 1).padStart(2, '0')} / ${String(liveDeck.length).padStart(2, '0')}`
                      : '00 / 00'}
                  </span>
                  <button
                    type="button"
                    aria-label="Previous open role"
                    disabled={liveDeck.length <= 1}
                    onClick={() =>
                      setDeckIndex((i) => (i === 0 ? liveDeck.length - 1 : i - 1))
                    }
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-40"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next open role"
                    disabled={liveDeck.length <= 1}
                    onClick={() =>
                      setDeckIndex((i) => (i + 1) % liveDeck.length)
                    }
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-40"
                  >
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {isLoading ? (
                <div className="mt-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="h-5 w-28 animate-pulse rounded-md bg-[var(--bg-elevated)]" />
                    <div className="h-5 w-24 animate-pulse rounded-full bg-[var(--bg-elevated)]" />
                  </div>
                  <div className="h-7 w-3/4 animate-pulse rounded bg-[var(--bg-elevated)]" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-[var(--bg-elevated)]" />
                  <div className="h-20 w-full animate-pulse rounded-xl bg-[var(--bg-elevated)]" />
                  <div className="h-10 w-full animate-pulse rounded-lg bg-[var(--bg-elevated)]" />
                </div>
              ) : currentItem ? (
                <div key={currentItem.role.id} className="sf-tab-enter mt-5 space-y-4">
                  {/* Campus Stamp + Category + Real Computed Trust Score */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <CampusStamp code={currentCampus?.short_name} />
                      <span className="text-xs font-medium text-[var(--text-secondary)]">
                        {currentItem.project.category}
                      </span>
                      {currentItem.project.time_commitment && (
                        <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {currentItem.project.time_commitment}
                        </span>
                      )}
                    </div>
                    {currentItem.project.creator?.trust_score != null &&
                    (currentItem.project.creator?.vouch_count ?? 0) > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--sf-emerald-soft)]">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        {currentItem.project.creator.trust_score}% Trust ({currentItem.project.creator.vouch_count})
                      </span>
                    ) : (
                      <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                        New builder
                      </span>
                    )}
                  </div>

                  {/* Role & Project Info */}
                  <div>
                    <h2 className="text-balance text-2xl font-medium leading-tight tracking-tight text-[var(--text-primary)]">
                      {currentItem.role.role_title}
                    </h2>
                    <p className="mt-1 text-xs font-medium text-[var(--text-secondary)]">
                      {currentItem.project.title}
                      {currentItem.project.creator?.full_name && (
                        <>
                          {' · '}
                          <Link
                            href={`/profile/${currentItem.project.creator_id}`}
                            className="transition-colors hover:text-[var(--sf-action)] hover:underline"
                          >
                            {currentItem.project.creator.full_name}
                          </Link>
                        </>
                      )}
                    </p>
                  </div>

                  {/* Interactive Skill-Match Box */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                        <SlidersHorizontal className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                        Tap skills you have to test fit
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[var(--sf-emerald-soft)]">
                        {skills.length > 0 ? `${currentItem.match.scorePercentage}% match` : 'Select skills'}
                      </span>
                    </div>

                    {/* Live animated match bar */}
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                      <div
                        className="h-full rounded-full bg-[var(--sf-emerald)] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{
                          width: `${skills.length > 0 ? Math.max(8, currentItem.match.scorePercentage) : 0}%`,
                        }}
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {deckSkillsToShow.map((skill) => {
                        const selected = skills.includes(skill);
                        const isRequired = currentItem.role.required_skills.includes(skill);
                        return (
                          <button
                            key={skill}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggleSkill(skill)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors active:scale-[0.97] ${
                              selected
                                ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/12 text-[var(--text-primary)]'
                                : isRequired
                                  ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--sf-action)]/40'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {selected && <Check className="h-3 w-3 text-[var(--sf-action)]" aria-hidden="true" />}
                            {skill}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setQuickApply({ project: currentItem.project, role: currentItem.role })
                      }
                      className="sf-btn-primary h-10 flex-1 rounded-lg text-xs"
                    >
                      Quick Apply
                      <ArrowRight className="h-4 w-4 translate-x-[0.5px]" aria-hidden="true" />
                    </button>
                    <Link
                      href={`/projects/${currentItem.project.id}`}
                      className="sf-btn-secondary h-10 rounded-lg px-4 text-xs"
                    >
                      View details
                    </Link>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm text-[var(--text-secondary)]">
                  No open roles available right now. Check back soon or post the first project for your campus.
                </p>
              )}
            </SpotlightCard>
          </div>
        </div>

        {/* Compact Campus Ticker along the bottom edge */}
        <Marquee speed={28} className="pt-2">
          {stripCampuses.map((campusItem) => {
            const roleCount = campusRoleCounts.get(campusItem.id) ?? 0;
            return (
              <button
                key={campusItem.id}
                type="button"
                onClick={() => onSelectCampus(campusItem.id)}
                className="flex min-w-[160px] shrink-0 select-none flex-col gap-1 whitespace-nowrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-left transition-colors hover:border-[var(--border-hover)]"
              >
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      roleCount > 0 ? 'bg-[var(--sf-emerald)]' : 'bg-[var(--border-strong)]'
                    }`}
                    aria-hidden="true"
                  />
                  <CampusStamp code={campusItem.short_name} />
                </span>
                <span className="whitespace-nowrap text-[11px] font-medium tabular-nums text-[var(--text-muted)]">
                  {roleCount > 0
                    ? `${roleCount} open ${roleCount === 1 ? 'role' : 'roles'}`
                    : 'Coming soon'}
                </span>
              </button>
            );
          })}
        </Marquee>
      </div>

      {quickApply && (
        <RoleApplyModal
          isOpen
          role={quickApply.role}
          project={quickApply.project}
          onClose={() => setQuickApply(null)}
          onSuccess={() => {
            setQuickApply(null);
            onApplied?.();
          }}
        />
      )}
    </section>
  );
}
