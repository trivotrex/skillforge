'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { RotatingText } from '@/components/react-bits/RotatingText';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { Magnet } from '@/components/react-bits/Magnet';
import { Aurora, Marquee, NumberTicker } from '@/components/ui/magic-primitives';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import { LivePulseDot } from '@/components/ui/uiverse-micro';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { calculateSkillMatch } from '@/lib/matchmaking';
import type { OpenBoardCounts } from '@/lib/boardCounts';
import type { ProjectWithRoles, University } from '@/types/database';

const ROTATING_PHRASES = [
  'weekend hackathons',
  'student startups',
  'UKM & club apps',
  'capstone research',
];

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
}: RevolvingHeroProps) {
  const [campusId, setCampusId] = useState('univ-ui');
  const [teamType, setTeamType] = useState(TEAM_TYPES[0]);
  const [skills, setSkills] = useState<string[]>(quizSkills ?? []);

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

  return (
    <section
      id="hero"
      className="relative isolate overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
    >
      <Aurora className="opacity-75" />
      <div aria-hidden="true" className="sf-grid-field absolute inset-0 opacity-80" />
      <div
        aria-hidden="true"
        className="absolute -left-28 top-24 h-64 w-64 rounded-full bg-[var(--sf-action)]/10 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-14 pt-6 sm:pb-20">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-2">
            <LivePulseDot tone="emerald" />
            Live campus board
          </span>
          <span className="hidden text-[var(--text-secondary)] sm:inline">
            .ac.id &amp; .edu verified
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="text-[var(--text-secondary)]">{counts?.projects ?? 0} projects</span>
            <span aria-hidden="true">/</span>
            <span className="text-[var(--text-secondary)]">{counts?.roles ?? 0} open roles</span>
          </span>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-semibold tracking-tight text-[var(--text-secondary)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
              The launchpad for student squads
            </span>

            <h1 className="mt-6 max-w-4xl text-[clamp(3rem,6.8vw,6.2rem)] font-black leading-[0.92] tracking-[-0.065em] text-[var(--text-primary)]">
              Don&apos;t build alone this semester.
              <span className="mt-3 block font-normal leading-[1.02]">
                Find your campus squad for{' '}
                <RotatingText
                  words={ROTATING_PHRASES}
                  className="sf-serif-italic sf-hero-accent"
                />
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Pitch a role in 30 seconds, match by real skills, and unlock squad chat once
              you&apos;re shortlisted. Built for hackathons, student startups, UKM clubs, and
              capstone research.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Magnet>
                <a href="#opportunities-board" className="sf-btn-primary h-11 px-5 text-sm">
                  Meet Your Matches
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </Magnet>
              <Magnet>
                <Link
                  href="/projects/create"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
                >
                  Post a Project
                </Link>
              </Magnet>
            </div>
          </div>

          <div className="lg:col-span-5">
            <SpotlightCard className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  Live signal
                </p>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--text-secondary)]">
                  <LivePulseDot tone="emerald" />
                  Synced
                </span>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2">
                {[
                  { label: 'Projects', value: counts?.projects ?? 0 },
                  { label: 'Open roles', value: counts?.roles ?? 0 },
                  { label: 'Network', value: campuses.length },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-3"
                  >
                    <NumberTicker
                      value={stat.value}
                      className="block text-2xl font-black tracking-tight text-[var(--text-primary)]"
                    />
                    <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Top match on this campus
                </p>
                {isLoading ? (
                  <p className="mt-2 text-sm text-[var(--text-secondary)]">Reading the board…</p>
                ) : topMatch ? (
                  <>
                    <p className="mt-2 text-lg font-black leading-tight tracking-tight text-[var(--text-primary)]">
                      {topMatch.role.role_title}
                    </p>
                    <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">
                      {topMatch.project.title}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {openRoles.length} open role{openRoles.length === 1 ? '' : 's'} at{' '}
                        {campus?.short_name ?? 'campus'}
                      </span>
                      <span className="font-mono text-sm font-black text-[var(--sf-emerald)]">
                        {skills.length > 0 ? `${topMatch.match}%` : 'Open'}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    No open roles in this track yet. Switch campus or team type to scan another
                    corner of the board.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleSeeMatches}
                className="sf-btn-primary mt-4 h-10 w-full text-xs"
              >
                {openRoles.length > 0
                  ? `See ${openRoles.length} matching role${openRoles.length === 1 ? '' : 's'}`
                  : 'Browse all campuses'}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </SpotlightCard>
          </div>
        </div>

        <HairlineCard className="mt-8" innerClassName="overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
              Launch console
            </p>
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--text-quiet)]">
              Campus + track + skills → instant match
            </span>
          </div>

          <div className="grid gap-3 p-4 lg:grid-cols-[0.9fr_0.9fr_1.6fr_auto] lg:items-end">
            <label className="block min-w-0">
              <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Campus
              </span>
              <select
                value={campusId}
                onChange={(event) => setCampusId(event.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--sf-action)] focus:outline-none"
              >
                {campuses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.short_name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block min-w-0">
              <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Track
              </span>
              <select
                value={teamType}
                onChange={(event) => setTeamType(event.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--sf-action)] focus:outline-none"
              >
                {TEAM_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <div className="min-w-0">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Skills
                </span>
                <span className="font-mono text-[9px] tabular-nums text-[var(--text-quiet)]">
                  {skills.length}/6
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_SKILLS.map((skill) => {
                  const selected = skills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleSkill(skill)}
                      className={`rounded-lg border px-2.5 py-1.5 text-[10.5px] font-semibold transition-colors ${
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
            </div>

            <button
              type="button"
              onClick={handleSeeMatches}
              className="sf-btn-primary h-10 whitespace-nowrap px-4 text-xs"
            >
              Launch matcher
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </HairlineCard>

        <Marquee speed={28} className="mt-6">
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
                className={`flex min-w-[175px] shrink-0 select-none flex-col gap-1 whitespace-nowrap rounded-xl border px-3 py-2 text-left transition-colors ${
                  campusId === campusItem.id
                    ? 'border-[var(--border-hover)] bg-[var(--bg-elevated)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-hover)]'
                }`}
              >
                <span className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-bold text-[var(--text-primary)]">
                  <LivePulseDot tone={roleCount > 0 ? 'emerald' : 'amber'} />
                  {campusItem.short_name}
                </span>
                <span className="whitespace-nowrap text-[9px] font-medium text-[var(--text-muted)]">
                  {roleCount > 0
                    ? `${roleCount} open ${roleCount === 1 ? 'role' : 'roles'}`
                    : 'Coming Soon'}
                </span>
              </button>
            );
          })}
        </Marquee>
      </div>
    </section>
  );
}
