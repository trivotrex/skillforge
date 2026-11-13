'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { RotatingText } from '@/components/react-bits/RotatingText';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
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
      className="relative isolate overflow-hidden border-b border-sf-border bg-sf-canvas"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:py-24 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-sf-border bg-sf-surface px-3 py-1.5 text-xs font-medium tracking-tight text-sf-foreground">
            <Sparkles className="h-3.5 w-3.5 text-sf-action" aria-hidden="true" />
            Free for verified .ac.id &amp; .edu students
          </span>

          <h1 className="mt-6 font-sans text-[clamp(2.4rem,5.4vw,4.4rem)] font-extrabold leading-[1.02] tracking-[-0.04em] text-sf-foreground">
            Don&apos;t build alone.
            <span className="mt-2 block font-normal">
              Find your squad for{' '}
              <RotatingText texts={ROTATING_PHRASES} className="sf-serif-italic sf-hero-accent" />.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-sf-muted">
            Pitch a role in 30 seconds, match by real skills, and unlock squad chat once you&apos;re
            shortlisted.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href="#opportunities-board" className="sf-btn-primary text-sm">
              Browse open roles
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <Link href="/talent" className="sf-btn-secondary text-sm">
              Find workmates
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-sf-quiet">
            <span>
              <strong className="font-bold text-sf-foreground">{counts?.projects ?? '—'}</strong> active projects
            </span>
            <span>
              <strong className="font-bold text-sf-foreground">{counts?.roles ?? '—'}</strong> open roles
            </span>
            <span>
              <strong className="font-bold text-sf-foreground">{campuses.length}</strong> campuses
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[10.5px] text-sf-quiet">
            <span className="mr-1 font-semibold text-sf-foreground">Campus network</span>
            {campuses.map((campusItem) => (
              <button
                key={campusItem.id}
                type="button"
                onClick={() => {
                  setCampusId(campusItem.id);
                  onSelectCampus(campusItem.id);
                }}
                aria-pressed={campusId === campusItem.id}
                className={`rounded-md border px-1.5 py-0.5 transition-colors ${
                  campusId === campusItem.id
                    ? 'border-sf-action/50 bg-sf-action/10 text-sf-foreground'
                    : 'border-sf-border bg-sf-surface text-sf-quiet hover:text-sf-foreground'
                }`}
              >
                {campusItem.short_name}
              </button>
            ))}
          </div>
        </div>

        <SpotlightCard className="rounded-[28px] border border-sf-border bg-sf-surface p-2 shadow-[0_28px_60px_-42px_rgba(0,0,0,0.7)]">
          <div className="rounded-[20px] bg-sf-inset p-5 sm:p-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sf-action">
              Instant squad matcher
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold text-sf-muted">Your campus</span>
                <select
                  value={campusId}
                  onChange={(event) => setCampusId(event.target.value)}
                  className="w-full rounded-xl border border-sf-border-strong bg-sf-surface px-3 py-2 text-xs font-semibold text-sf-foreground"
                >
                  {campuses.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.short_name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold text-sf-muted">Looking for</span>
                <select
                  value={teamType}
                  onChange={(event) => setTeamType(event.target.value)}
                  className="w-full rounded-xl border border-sf-border-strong bg-sf-surface px-3 py-2 text-xs font-semibold text-sf-foreground"
                >
                  {TEAM_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <p className="mt-4 text-[11px] font-semibold text-sf-muted">Pick up to 6 skills</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SUGGESTED_SKILLS.map((skill) => {
                const selected = skills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleSkill(skill)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      selected
                        ? 'border-sf-action/45 bg-sf-action/15 text-sf-foreground'
                        : 'border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
                    }`}
                  >
                    {skill}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 rounded-xl border border-sf-border bg-sf-surface px-3 py-3 text-xs">
              {isLoading ? (
                <span className="text-sf-muted">Loading open roles…</span>
              ) : topMatch ? (
                <span className="text-sf-muted">
                  <strong className="font-bold text-sf-foreground">{openRoles.length}</strong>{' '}
                  role{openRoles.length === 1 ? '' : 's'} at {campus.short_name}
                  {skills.length > 0 ? (
                    <>
                      {' '}· top fit{' '}
                      <strong className="font-mono font-bold text-sf-emerald-soft">
                        {topMatch.match}%
                      </strong>
                    </>
                  ) : null}
                </span>
              ) : (
                <span className="text-sf-muted">No open roles in this track yet.</span>
              )}
            </div>

            <button
              type="button"
              onClick={handleSeeMatches}
              className="sf-btn-primary mt-3 w-full text-xs"
            >
              {openRoles.length > 0
                ? `See ${openRoles.length} matching role${openRoles.length === 1 ? '' : 's'}`
                : 'Browse all campuses'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </SpotlightCard>
      </div>
    </section>
  );
}
