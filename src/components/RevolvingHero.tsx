'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, GraduationCap, MapPin, Pause, Play, Sparkles } from 'lucide-react';
import { CampusScene } from '@/components/campus/CampusScene';
import { CampusOrbit, type CampusRoles, type HeroCampus } from '@/components/CampusOrbit';
import { MotionToggle } from '@/components/motion/MotionToggle';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { CountUpNumber } from '@/components/ui/CountUpNumber';
import { Aurora } from '@/components/react-bits/Aurora';
import { RotatingText } from '@/components/react-bits/RotatingText';
import { StarBorder } from '@/components/react-bits/StarBorder';
import { Magnet } from '@/components/react-bits/Magnet';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { INITIAL_PROFILES } from '@/lib/initialData';
import { calculateSkillMatch, POPULAR_CAMPUS_SKILLS } from '@/lib/matchmaking';
import type { OpenBoardCounts } from '@/lib/boardCounts';
import type { ProjectWithRoles } from '@/types/database';

export const HERO_CAMPUSES: HeroCampus[] = [
  { id: 'univ-ui', name: 'Universitas Indonesia', short: 'UI', city: 'Depok', variant: 0 },
  { id: 'univ-itb', name: 'Institut Teknologi Bandung', short: 'ITB', city: 'Bandung', variant: 1 },
  { id: 'univ-ugm', name: 'Universitas Gadjah Mada', short: 'UGM', city: 'Yogyakarta', variant: 2 },
  { id: 'univ-its', name: 'Institut Teknologi Sepuluh Nopember', short: 'ITS', city: 'Surabaya', variant: 3 },
  { id: 'univ-binus', name: 'Bina Nusantara University', short: 'BINUS', city: 'Jakarta', variant: 4 },
  { id: 'univ-unair', name: 'Universitas Airlangga', short: 'UNAIR', city: 'Surabaya', variant: 5 },
];

const ROTATING_PHRASES = [
  'weekend hackathons',
  'student startups',
  'UKM & club apps',
  'capstone research',
];

const TEAM_TYPES = [
  { label: 'Hackathon', value: 'Hackathon' },
  { label: 'Startup', value: 'Startup' },
  { label: 'UKM / Club', value: 'UKM' },
  { label: 'Research', value: 'Research' },
] as const;

interface RevolvingHeroProps {
  projects: ProjectWithRoles[] | null;
  counts: OpenBoardCounts | null;
  onSelectCampus: (universityId: string) => void;
  quizSkills?: string[];
  onSkillsChange?: (skills: string[]) => void;
}

const MATCHER_STORAGE_KEY = 'skillforge_hero_matcher';
const VISIBLE_SKILLS = 8;

function matchesTeamType(category: string, teamType: string): boolean {
  if (teamType === 'Hackathon') return category === 'Hackathon Team' || category === 'Campus Event';
  if (teamType === 'Startup') return category === 'Campus Startup' || category === 'Student Project';
  if (teamType === 'UKM') return category === 'Club/UKM';
  return category === 'Student Project' || category === 'Campus Event';
}

export function RevolvingHero({
  projects,
  counts,
  onSelectCampus,
  quizSkills,
  onSkillsChange,
}: RevolvingHeroProps) {
  const { reduced } = useMotionPreference();
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);

  const [campusId, setCampusId] = useState<string>(HERO_CAMPUSES[0].id);
  const [skills, setSkills] = useState<string[]>(quizSkills ?? []);
  const [showAllSkills, setShowAllSkills] = useState(false);
  const [teamType, setTeamType] = useState<string>('Hackathon');

  const bgRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (quizSkills) setSkills(quizSkills);
  }, [quizSkills]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(MATCHER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { campusId?: string; skills?: string[]; teamType?: string };
        if (parsed.campusId && HERO_CAMPUSES.some((c) => c.id === parsed.campusId)) {
          setCampusId(parsed.campusId);
          setSelected(HERO_CAMPUSES.findIndex((c) => c.id === parsed.campusId));
        }
        if (Array.isArray(parsed.skills) && parsed.skills.length > 0 && !quizSkills?.length) {
          setSkills(parsed.skills);
          onSkillsChange?.(parsed.skills);
        }
        if (typeof parsed.teamType === 'string') setTeamType(parsed.teamType);
      }
    } catch {
      // Storage may be unavailable.
    }
    // Only read once on mount; later changes are written back below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        MATCHER_STORAGE_KEY,
        JSON.stringify({ campusId, skills, teamType })
      );
    } catch {
      // Storage may be unavailable.
    }
  }, [campusId, skills, teamType]);

  const rolesByCampus = useMemo(() => {
    const map: Record<string, CampusRoles[]> = {};
    for (const campus of HERO_CAMPUSES) map[campus.id] = [];
    for (const project of projects ?? []) {
      if (project.status !== 'Open') continue;
      const key = project.university_id;
      if (!key || !map[key]) continue;
      for (const role of project.roles) {
        if (role.status === 'Open') map[key].push({ project, role });
      }
    }
    return map;
  }, [projects]);

  const skillsByCampus = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const campus of HERO_CAMPUSES) {
      const countsMap = new Map<string, number>();
      for (const entry of rolesByCampus[campus.id] ?? []) {
        for (const skill of entry.role.required_skills) {
          countsMap.set(skill, (countsMap.get(skill) ?? 0) + 1);
        }
      }
      map[campus.id] = [...countsMap.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([skill]) => skill);
    }
    return map;
  }, [rolesByCampus]);

  // 7s rotation for the whole hero world, paused on hover/focus or reduced motion.
  useEffect(() => {
    if (reduced || paused) return;
    const timer = window.setInterval(() => {
      setSelected((current) => (current + 1) % HERO_CAMPUSES.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [reduced, paused]);

  // Multi-layer scroll parallax, rAF-throttled and disabled on reduced motion.
  useEffect(() => {
    const bg = bgRef.current;
    const spot = spotlightRef.current;
    if (reduced) {
      if (bg) bg.style.transform = '';
      if (spot) spot.style.transform = '';
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      if (bg) bg.style.transform = `translate3d(0, ${y * 0.12}px, 0)`;
      if (spot) {
        const tilt = Math.min(1.2, (y / 700) * 1.2);
        spot.style.transform = `translate3d(0, ${-y * 0.05}px, 0) rotate(${tilt}deg)`;
      }
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [reduced]);

  const selectedCampus = HERO_CAMPUSES[selected];
  const selectedRoles = rolesByCampus[selectedCampus.id] ?? [];
  const selectedProjects = (projects ?? []).filter(
    (project) => project.status === 'Open' && project.university_id === selectedCampus.id
  ).length;
  const hasActivity = selectedRoles.length > 0;
  const isLoading = projects === null;

  // Mad-Libs matcher preview: ranked open roles for the chosen campus, skills,
  // and team type. Honest empty state when there are no matches.
  const previewMatches = useMemo(() => {
    const pool: CampusRoles[] = [];
    for (const campus of HERO_CAMPUSES) {
      if (campus.id !== campusId) continue;
      pool.push(...(rolesByCampus[campus.id] ?? []));
    }
    const scoped = pool.filter(({ project }) => matchesTeamType(project.category, teamType));
    const list = scoped.length > 0 ? scoped : pool;
    return list
      .map(({ project, role }) => ({
        project,
        role,
        match: calculateSkillMatch(skills, role.required_skills).scorePercentage,
      }))
      .sort((a, b) => b.match - a.match)
      .slice(0, 3);
  }, [campusId, rolesByCampus, skills, teamType]);

  const campusSkills = POPULAR_CAMPUS_SKILLS.slice(0, showAllSkills ? 20 : VISIBLE_SKILLS);

  const toggleSkill = useCallback(
    (skill: string) => {
      setSkills((current) => {
        const next = current.includes(skill)
          ? current.filter((item) => item !== skill)
          : [...current, skill].slice(0, 8);
        onSkillsChange?.(next);
        return next;
      });
    },
    [onSkillsChange]
  );

  const handleCampusChange = useCallback((id: string) => {
    setCampusId(id);
    const index = HERO_CAMPUSES.findIndex((campus) => campus.id === id);
    if (index >= 0) setSelected(index);
  }, []);

  const handleMeetMatches = useCallback(() => {
    onSkillsChange?.(skills);
    onSelectCampus(campusId);
  }, [campusId, onSelectCampus, onSkillsChange, skills]);

  return (
    <section
      id="hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
      className="relative isolate overflow-hidden border-b border-sf-border bg-sf-canvas text-sf-foreground"
    >
      {/* Warm campus world backdrop: slow zoom + crossfade, 7s per campus. */}
      <div ref={bgRef} aria-hidden="true" className="absolute inset-0 -z-20 will-change-transform">
        {HERO_CAMPUSES.map((campus, index) => {
          const isActive = index === selected;
          return (
            <div
              key={campus.id}
              className="absolute inset-0 transition-opacity duration-[1400ms] ease-out"
              style={{ opacity: isActive ? 1 : 0 }}
            >
              <div
                className="absolute inset-0"
                style={{ animation: isActive && !reduced ? 'sf-kenburns 7000ms linear both' : 'none' }}
              >
                <CampusScene
                  variant={campus.variant}
                  label={`${campus.name} campus scene, ${campus.city}`}
                  scrim={false}
                  className="h-full w-full"
                />
              </div>
            </div>
          );
        })}
        <div className="sf-hero-scrim absolute inset-0" />
        <div className="sf-hero-vignette absolute inset-0" />
      </div>

      <Aurora className="-z-10" />

      <div className="mx-auto flex min-h-[92svh] max-w-6xl flex-col justify-center px-4 py-16 sm:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,0.82fr)] lg:gap-12">
          <div className="max-w-3xl">
            {/* Trust pill with overlapping student avatars */}
            <div className="flex flex-wrap items-center gap-3">
              <StarBorder innerClassName="text-sf-foreground">
                <Sparkles className="h-3.5 w-3.5 text-sf-action" aria-hidden="true" />
                100% Free for Verified .ac.id &amp; .edu Students
              </StarBorder>
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2.5" aria-hidden="true">
                  {INITIAL_PROFILES.slice(0, 5).map((profile, index) => (
                    <span
                      key={profile.id}
                      className="relative inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border-2 border-sf-canvas bg-sf-raised text-[10px] font-bold text-sf-foreground shadow-sm"
                      style={{ zIndex: 5 - index }}
                    >
                      {profile.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={profile.avatar_url}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        profile.full_name.charAt(0)
                      )}
                    </span>
                  ))}
                </div>
                <span className="text-xs font-medium text-sf-muted">
                  Joined by builders at UI, ITB, UGM, ITS &amp; Binus
                </span>
              </div>
            </div>

            <h1 className="mt-6 font-sans text-[clamp(2.2rem,5.4vw,4.2rem)] font-extrabold leading-[1.04] tracking-[-0.035em] text-sf-foreground">
              Don&apos;t build alone this semester.
              <span className="mt-2 block font-normal text-sf-foreground">
                Find your campus squad for{' '}
                <RotatingText
                  texts={ROTATING_PHRASES}
                  className="sf-serif-italic sf-hero-accent"
                />
                .
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-sf-muted sm:text-base">
              Skip the awkward group-chat cold DMs. Pitch open roles in 30 seconds, match by
              real skills, and unlock WhatsApp squad chat the moment you&apos;re shortlisted.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Magnet>
                <a href="#opportunities-board" className="sf-btn-primary text-sm">
                  Browse open roles
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </Magnet>
              <Link href="/talent" className="sf-btn-secondary text-sm">
                Find workmates
              </Link>
              <a href="#how-it-works" className="sf-link-inline text-sm">
                How SkillForge works
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            {/* Corner campus filter chip for the active slide */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectCampus(selectedCampus.id)}
                className="sf-glass inline-flex max-w-full items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-sf-foreground transition-transform duration-150 hover:bg-sf-raised active:scale-[0.97]"
              >
                <MapPin className="h-3.5 w-3.5 text-sf-action" aria-hidden="true" />
                <span className="truncate">
                  {selectedCampus.name} · {selectedCampus.city}
                </span>
                <span className="shrink-0 text-sf-action">Filter board →</span>
              </button>
              <button
                type="button"
                onClick={() => setPaused((value) => !value)}
                aria-pressed={paused}
                className="inline-flex items-center gap-1.5 rounded-full border border-sf-border bg-sf-surface/70 px-3 py-2 text-[11px] font-semibold text-sf-muted transition-transform duration-150 hover:bg-sf-raised hover:text-sf-foreground active:scale-[0.97]"
              >
                {paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
                {paused ? 'Play campus loop' : 'Pause campus loop'}
              </button>
              <MotionToggle />
            </div>
          </div>

          {/* Instant Squad Matcher */}
          <div ref={spotlightRef} className="min-w-0 will-change-transform">
            <SpotlightCard className="rounded-[28px] border border-sf-border bg-sf-surface/85 p-3 shadow-[0_28px_60px_-40px_rgba(0,0,0,0.7)] backdrop-blur-xl">
              <div className="rounded-[16px] border border-sf-border bg-sf-inset/70 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-sf-action">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Instant squad matcher
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-sf-quiet">30s</span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-sf-muted">
                  I&apos;m a student at{' '}
                  <select
                    aria-label="Choose your campus"
                    value={campusId}
                    onChange={(event) => handleCampusChange(event.target.value)}
                    className="mx-0.5 inline-flex max-w-[12rem] rounded-lg border border-sf-border-strong bg-sf-raised px-2 py-1 text-xs font-semibold text-sf-foreground"
                  >
                    {HERO_CAMPUSES.map((campus) => (
                      <option key={campus.id} value={campus.id}>
                        {campus.short}
                      </option>
                    ))}
                  </select>{' '}
                  skilled in{' '}
                  <span className="font-semibold text-sf-foreground">
                    {skills.length > 0 ? `${skills.slice(0, 2).join(', ')}${skills.length > 2 ? ` +${skills.length - 2}` : ''}` : 'a few skills'}
                  </span>{' '}
                  looking for a{' '}
                  <select
                    aria-label="Choose your team type"
                    value={teamType}
                    onChange={(event) => setTeamType(event.target.value)}
                    className="mx-0.5 inline-flex rounded-lg border border-sf-border-strong bg-sf-raised px-2 py-1 text-xs font-semibold text-sf-foreground"
                  >
                    {TEAM_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>{' '}
                  team.
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {campusSkills.map((skill) => {
                    const isSelected = skills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => toggleSkill(skill)}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-transform duration-150 active:scale-[0.97] ${
                          isSelected
                            ? 'border-sf-action/40 bg-sf-action/15 text-sf-foreground'
                            : 'border-sf-border bg-sf-surface text-sf-muted hover:border-sf-border-strong hover:text-sf-foreground'
                        }`}
                      >
                        {skill}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setShowAllSkills((value) => !value)}
                    className="rounded-lg border border-dashed border-sf-border-strong px-2 py-1 text-[11px] font-semibold text-sf-quiet transition-colors hover:text-sf-foreground"
                  >
                    {showAllSkills ? 'Show fewer' : 'Show more'}
                  </button>
                </div>

                <div className="mt-4 rounded-xl border border-sf-border bg-sf-surface p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sf-quiet">
                    Live match preview
                  </p>
                  {isLoading ? (
                    <div className="mt-2 space-y-2">
                      {[0, 1].map((row) => (
                        <div key={row} className="h-9 animate-pulse rounded-lg bg-sf-raised" />
                      ))}
                    </div>
                  ) : previewMatches.length === 0 ? (
                    <p className="mt-2 rounded-lg border border-dashed border-sf-border px-3 py-2.5 text-xs text-sf-muted">
                      No open roles at this campus yet — explore talent or switch campus.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-1.5">
                      {previewMatches.map(({ project, role, match }) => (
                        <li
                          key={role.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-sf-border bg-sf-inset px-2.5 py-1.5 sf-match-snap"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-[11px] font-semibold text-sf-foreground">
                              {role.role_title}
                            </span>
                            <span className="block truncate text-[10px] text-sf-quiet">{project.title}</span>
                          </span>
                          <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-sf-emerald-soft">
                            {skills.length > 0 ? `${match}%` : '—'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <Magnet className="mt-3 w-full">
                  <button type="button" onClick={handleMeetMatches} className="sf-btn-primary w-full text-xs">
                    Meet your matches ({previewMatches.length} open role{previewMatches.length === 1 ? '' : 's'})
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </Magnet>
              </div>
            </SpotlightCard>

            {/* Clearly labelled network totals, outside the campus card */}
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-[16px] border border-sf-border bg-sf-surface/80 p-3.5">
                <span className="block text-xl font-extrabold tabular-nums text-sf-foreground">
                  {counts ? (
                    <CountUpNumber value={counts.projects} />
                  ) : (
                    <span className="inline-block h-6 w-10 animate-pulse rounded bg-sf-raised" aria-hidden="true" />
                  )}
                </span>
                <span className="mt-0.5 block text-[11px] font-medium text-sf-muted">Active projects</span>
              </div>
              <div className="rounded-[16px] border border-sf-border bg-sf-surface/80 p-3.5">
                <span className="block text-xl font-extrabold tabular-nums text-sf-emerald-soft">
                  {counts ? (
                    <CountUpNumber value={counts.roles} />
                  ) : (
                    <span className="inline-block h-6 w-10 animate-pulse rounded bg-sf-raised" aria-hidden="true" />
                  )}
                </span>
                <span className="mt-0.5 block text-[11px] font-medium text-sf-muted">Open roles</span>
              </div>
            </div>
          </div>
        </div>

        {/* Rotating campus spotlight card */}
        <aside
          aria-live="polite"
          className="mt-10 grid gap-4 rounded-[28px] border border-sf-border bg-sf-surface/80 p-3 backdrop-blur-xl sm:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)]"
        >
          <div className="relative overflow-hidden rounded-[16px] border border-sf-border">
            <CampusScene
              variant={selectedCampus.variant}
              label={`${selectedCampus.name} campus`}
              className="h-40 w-full sm:h-full"
              scrim={false}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-sf-canvas via-sf-canvas/30 to-transparent" />
            <div className="absolute left-3 top-3 flex items-center gap-2">
              <StarBorder innerClassName="rounded-full border border-sf-border bg-sf-canvas/70 px-2 py-0.5 text-[11px] font-bold tracking-wide text-sf-foreground backdrop-blur-md">
                {selectedCampus.short}
              </StarBorder>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold backdrop-blur-md ${
                  hasActivity && !isLoading
                    ? 'border-sf-emerald/40 bg-sf-emerald/15 text-sf-emerald-soft'
                    : 'border-sf-border bg-sf-raised/70 text-sf-muted'
                }`}
              >
                {isLoading ? 'Loading' : hasActivity ? `${selectedRoles.length} open` : 'Coming soon'}
              </span>
            </div>
          </div>

          <div className="px-2 py-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-sf-foreground">{selectedCampus.name}</h2>
                <p className="text-xs text-sf-quiet">{selectedCampus.city} · Verified campus</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-sf-border bg-sf-raised px-2 py-1 text-[10px] font-semibold text-sf-muted">
                <GraduationCap className="h-3 w-3" aria-hidden="true" />
                {selectedProjects} active project{selectedProjects === 1 ? '' : 's'}
              </span>
            </div>

            {isLoading ? (
              <p className="mt-3 rounded-xl border border-sf-border bg-sf-inset px-3 py-2.5 text-xs text-sf-muted">
                Loading campus roles…
              </p>
            ) : hasActivity ? (
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {selectedRoles.slice(0, 3).map(({ project, role }) => (
                  <li key={role.id} className="rounded-xl border border-sf-border bg-sf-inset px-3 py-2">
                    <p className="text-xs font-semibold text-sf-foreground">{role.role_title}</p>
                    <p className="text-[11px] text-sf-quiet">{project.title}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 rounded-xl border border-sf-border bg-sf-inset px-3 py-2.5 text-xs text-sf-muted">
                No open roles at {selectedCampus.short} right now. Explore verified student talent instead.
              </p>
            )}

            {!isLoading && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {hasActivity ? (
                  <button type="button" onClick={() => onSelectCampus(selectedCampus.id)} className="sf-btn-primary text-xs">
                    See all {selectedCampus.short} projects
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <Link href="/talent" className="sf-btn-secondary text-xs">
                    Explore talent at {selectedCampus.short}
                  </Link>
                )}
                <span className="text-[11px] text-sf-quiet">
                  Updating every 7s. {paused ? 'Loop paused.' : 'Slow campus tour running.'}
                </span>
              </div>
            )}
          </div>
        </aside>

        <CampusOrbit
          campuses={HERO_CAMPUSES}
          rolesByCampus={rolesByCampus}
          skillsByCampus={skillsByCampus}
          onSelectCampus={onSelectCampus}
        />
      </div>
    </section>
  );
}
