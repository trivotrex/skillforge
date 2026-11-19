'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { Marquee, NumberTicker } from '@/components/ui/magic-primitives';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import { CampusStamp } from '@/components/ui/CampusStamp';
import { LivePulseDot } from '@/components/ui/uiverse-micro';
import { RoleApplyModal } from '@/components/RoleApplyModal';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { calculateSkillMatch } from '@/lib/matchmaking';
import type { OpenBoardCounts } from '@/lib/boardCounts';
import type { ProjectWithRoles, University } from '@/types/database';

const TEAM_TYPES = ['Hackathon', 'Startup', 'UKM / Club', 'Research'];
const SUGGESTED_SKILLS = [
  'React',
  'TypeScript',
  'Figma',
  'UI/UX Design',
  'Python',
  'Data Analysis (SQL, Pandas)',
];
const MATCHER_STORAGE_KEY = 'skillforge_hero_matcher';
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

function matchesTeamType(category: string, teamType: string): boolean {
  if (teamType === 'Hackathon') return category === 'Hackathon Team' || category === 'Campus Event';
  if (teamType === 'Startup') return category === 'Campus Startup' || category === 'Student Project';
  if (teamType === 'UKM / Club') return category === 'Club/UKM';
  return category === 'Student Project' || category === 'Campus Event';
}

export function RevolvingHero({
  projects,
  counts,
  onSelectCampus,
  quizSkills,
  onSkillsChange,
  onApplied,
}: RevolvingHeroProps) {
  const [campusId, setCampusId] = useState('univ-ui');
  const [teamType, setTeamType] = useState(TEAM_TYPES[0]);
  const [skills, setSkills] = useState<string[]>(quizSkills ?? []);
  const [quickApply, setQuickApply] = useState<{
    project: ProjectWithRoles;
    role: ProjectWithRoles['roles'][number];
  } | null>(null);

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
      } else if (project.university_id) {
        catalog.set(project.university_id, {
          id: project.university_id,
          name: project.university_id,
          short_name: project.university_id.slice(0, 12),
          domains: [],
          city: 'Campus',
        });
      }
    });

    return Array.from(catalog.values()).sort((a, b) =>
      a.short_name.localeCompare(b.short_name)
    );
  }, [projects]);

  useEffect(() => {
    if (!campuses.some((campusItem) => campusItem.id === campusId)) {
      setCampusId(campuses[0]?.id ?? 'univ-ui');
    }
  }, [campuses, campusId]);

  useEffect(() => {
    if (quizSkills) setSkills(quizSkills);
  }, [quizSkills]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(MATCHER_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { campusId?: string; teamType?: string; skills?: string[] };
      if (saved.campusId && campuses.some((campusItem) => campusItem.id === saved.campusId)) {
        setCampusId(saved.campusId);
      }
      if (saved.teamType && TEAM_TYPES.includes(saved.teamType)) setTeamType(saved.teamType);
      if (Array.isArray(saved.skills) && saved.skills.length > 0 && !quizSkills?.length) {
        setSkills(saved.skills);
        onSkillsChange?.(saved.skills);
      }
    } catch {
      // Storage is optional.
    }
    // Read once on mount; later changes persist below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        MATCHER_STORAGE_KEY,
        JSON.stringify({ campusId, teamType, skills })
      );
    } catch {
      // Storage is optional.
    }
  }, [campusId, teamType, skills]);

  const campus = campuses.find((item) => item.id === campusId) ?? campuses[0];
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

  const openRoles = useMemo(() => {
    const campusRoles = (projects ?? [])
      .filter((project) => project.status === 'Open' && project.university_id === campusId)
      .flatMap((project) =>
        project.roles
          .filter((role) => role.status === 'Open')
          .map((role) => ({ project, role }))
      );
    const scoped = campusRoles.filter(({ project }) =>
      matchesTeamType(project.category, teamType)
    );
    const list = scoped.length > 0 ? scoped : campusRoles;
    return list
      .map(({ project, role }) => ({
        project,
        role,
        match: calculateSkillMatch(skills, role.required_skills).scorePercentage,
      }))
      .sort((a, b) => b.match - a.match);
  }, [campusId, projects, skills, teamType]);

  const topMatch = openRoles[0];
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

  const handleSeeMatches = useCallback(() => {
    onSkillsChange?.(skills);
    onSelectCampus(openRoles.length > 0 ? campusId : 'all');
  }, [campusId, onSelectCampus, onSkillsChange, openRoles.length, skills]);

  const activeCampusCount = stripCampuses.filter(
    (item) => (campusRoleCounts.get(item.id) ?? 0) > 0
  ).length;

  return (
    <section
      id="hero"
      className="relative isolate flex min-h-[calc(100svh-56px)] flex-col justify-between overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
    >
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between px-4 pb-8 pt-6 sm:pb-10 sm:pt-8">
        {/* Top architectural hairline strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-2 font-medium text-[var(--text-secondary)]">
            <LivePulseDot tone="emerald" />
            Campus board open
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
              <NumberTicker value={activeCampusCount} className="font-semibold text-[var(--text-primary)]" />{' '}
              campuses
            </span>
          </div>
        </div>

        {/* Centerpiece editorial split */}
        <div className="my-auto grid gap-10 py-10 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-12">
          <div className="lg:col-span-7">
            <h1 className="max-w-[16ch] text-balance text-[clamp(2.75rem,5.8vw,5.1rem)] font-semibold leading-[0.96] tracking-[-0.045em] text-[var(--text-primary)]">
              Find verified campus teammates for hackathons, capstones, and startups
            </h1>

            <p className="mt-6 max-w-lg text-pretty text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Pitch a role in 30 seconds, match by real skills, and unlock squad chat once shortlisted.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="#opportunities-board" className="sf-btn-primary h-11 pl-5 pr-4 text-sm">
                Find a Project
                <ArrowRight className="h-4 w-4 translate-x-[0.5px]" aria-hidden="true" />
              </a>
              <Link
                href="/projects/create"
                className="sf-btn-secondary h-11 px-5 text-sm"
              >
                Post a Project
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <SpotlightCard className="sf-surface rounded-2xl p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2 px-1">
                <span className="font-mono text-[11px] font-medium tabular-nums text-[var(--text-muted)]">
                  01 / Live role dispatch
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                  {openRoles.length} open
                </span>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 sm:p-5">
                {isLoading ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="h-5 w-24 animate-pulse rounded-md bg-[var(--bg-elevated)]" />
                      <div className="h-5 w-20 animate-pulse rounded-full bg-[var(--bg-elevated)]" />
                    </div>
                    <div className="h-6 w-3/4 animate-pulse rounded bg-[var(--bg-elevated)]" />
                    <div className="h-4 w-1/2 animate-pulse rounded bg-[var(--bg-elevated)]" />
                    <div className="flex gap-1.5 pt-1">
                      <div className="h-6 w-16 animate-pulse rounded-md bg-[var(--bg-elevated)]" />
                      <div className="h-6 w-20 animate-pulse rounded-md bg-[var(--bg-elevated)]" />
                    </div>
                    <div className="h-10 w-full animate-pulse rounded-lg bg-[var(--bg-elevated)]" />
                  </div>
                ) : topMatch ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CampusStamp code={campus?.short_name} />
                        <span className="text-xs font-medium text-[var(--text-secondary)]">
                          {topMatch.project.category}
                        </span>
                      </div>
                      {topMatch.project.creator?.trust_score != null &&
                      (topMatch.project.creator?.vouch_count ?? 0) > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--sf-emerald-soft)]">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          {topMatch.project.creator.trust_score}% Trust ({topMatch.project.creator.vouch_count})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                          New Builder
                        </span>
                      )}
                    </div>

                    <h2 className="mt-4 text-balance text-xl font-semibold leading-snug tracking-tight text-[var(--text-primary)]">
                      {topMatch.role.role_title}
                    </h2>
                    <p className="mt-1 truncate text-xs font-medium text-[var(--text-secondary)]">
                      {topMatch.project.title}
                      {topMatch.project.creator?.full_name ? ` · ${topMatch.project.creator.full_name}` : ''}
                    </p>

                    {topMatch.role.required_skills.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {topMatch.role.required_skills.slice(0, 4).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                      <span className="text-xs tabular-nums text-[var(--text-muted)]">
                        {openRoles.length} open role{openRoles.length === 1 ? '' : 's'} at{' '}
                        {campus?.short_name ?? 'campus'}
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-[var(--sf-emerald-soft)]">
                        {skills.length > 0 ? `${topMatch.match}% match` : 'Open'}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setQuickApply({ project: topMatch.project, role: topMatch.role })
                        }
                        className="sf-btn-primary h-10 flex-1 rounded-lg text-xs"
                      >
                        Quick Apply
                        <ArrowRight className="h-4 w-4 translate-x-[0.5px]" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={handleSeeMatches}
                        className="sf-btn-secondary h-10 rounded-lg px-3.5 text-xs"
                      >
                        All roles
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="text-pretty text-sm leading-relaxed text-[var(--text-secondary)]">
                    No open roles in this track yet. Switch campus or team type below to scan another
                    corner of the board.
                  </p>
                )}
              </div>
            </SpotlightCard>
          </div>
        </div>

        {/* Bottom-anchored Matchmaker Dock + Campus Strip */}
        <div className="space-y-4">
          <HairlineCard innerClassName="overflow-hidden p-3 sm:p-4">
            <div className="grid gap-3 lg:grid-cols-[0.85fr_0.85fr_1.7fr_auto] lg:items-center">
              <select
                value={campusId}
                aria-label="Select campus"
                onChange={(event) => setCampusId(event.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--sf-action)] focus:outline-none"
              >
                {campuses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.short_name}
                  </option>
                ))}
              </select>

              <select
                value={teamType}
                aria-label="Select project track"
                onChange={(event) => setTeamType(event.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--sf-action)] focus:outline-none"
              >
                {TEAM_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>

              <div className="flex flex-wrap items-center gap-1.5">
                {SUGGESTED_SKILLS.map((skill) => {
                  const selected = skills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleSkill(skill)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors active:scale-[0.98] ${
                        selected
                          ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/15 text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleSeeMatches}
                className="sf-btn-secondary h-10 whitespace-nowrap rounded-lg pl-4 pr-3 text-xs"
              >
                Filter board
                <ArrowRight className="h-4 w-4 translate-x-[0.5px]" aria-hidden="true" />
              </button>
            </div>
          </HairlineCard>

          <Marquee speed={28}>
            {stripCampuses.map((campusItem) => {
              const roleCount = campusRoleCounts.get(campusItem.id) ?? 0;
              return (
                <button
                  key={campusItem.id}
                  type="button"
                  onClick={() => {
                    setCampusId(campusItem.id);
                    onSelectCampus(campusItem.id);
                  }}
                  aria-pressed={campusId === campusItem.id}
                  className={`flex min-w-[165px] shrink-0 select-none flex-col gap-1 whitespace-nowrap rounded-xl border px-3 py-2 text-left transition-colors ${
                    campusId === campusItem.id
                      ? 'border-[var(--border-hover)] bg-[var(--bg-elevated)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-hover)]'
                  }`}
                >
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    <LivePulseDot tone={roleCount > 0 ? 'emerald' : 'amber'} />
                    <CampusStamp code={campusItem.short_name} />
                  </span>
                  <span className="whitespace-nowrap text-[11px] font-medium tabular-nums text-[var(--text-muted)]">
                    {roleCount > 0
                      ? `${roleCount} open ${roleCount === 1 ? 'role' : 'roles'}`
                      : 'Coming Soon'}
                  </span>
                </button>
              );
            })}
          </Marquee>
        </div>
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
