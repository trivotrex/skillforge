'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin } from 'lucide-react';
import { CampusScene } from '@/components/campus/CampusScene';
import { CampusOrbit, type CampusRoles, type HeroCampus } from '@/components/CampusOrbit';
import { MotionToggle } from '@/components/motion/MotionToggle';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { CountUpNumber } from '@/components/ui/CountUpNumber';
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

interface RevolvingHeroProps {
  projects: ProjectWithRoles[] | null;
  counts: OpenBoardCounts | null;
  onSelectCampus: (universityId: string) => void;
}

const GLASS =
  'border border-sf-border bg-sf-surface shadow-[0_18px_40px_-34px_rgba(31,42,36,0.28)]';

export function RevolvingHero({ projects, counts, onSelectCampus }: RevolvingHeroProps) {
  const { reduced } = useMotionPreference();
  // One source of truth for the highlighted campus: background, pill, filter
  // chip, spotlight card and every campus-specific count derive from it.
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);

  const bgRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);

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
      if (bg) bg.style.transform = `translate3d(0, ${y * 0.15}px, 0)`;
      if (spot) {
        const tilt = Math.min(1.5, (y / 600) * 1.5);
        spot.style.transform = `translate3d(0, ${-y * 0.08}px, 0) rotate(${tilt}deg)`;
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
      {/* The campus illustration lives in the spotlight card; the page itself stays paper. */}
      <div ref={bgRef} className="hidden" aria-hidden="true">
        {HERO_CAMPUSES.map((campus, index) => {
          const isActive = index === selected;
          return (
            <div
              key={campus.id}
              className="absolute inset-0 transition-opacity duration-[1200ms] ease-out"
              style={{ opacity: isActive ? 1 : 0 }}
              aria-hidden={!isActive}
            >
              <div
                key={isActive ? `active-${selected}` : `idle-${index}`}
                className="absolute inset-0"
                style={{ animation: isActive && !reduced ? 'sf-kenburns 7000ms linear both' : 'none' }}
              >
                <CampusScene variant={campus.variant} label={`${campus.name} campus`} scrim={false} className="h-full w-full" />
              </div>
            </div>
          );
        })}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(2,6,23,0.35),rgba(2,6,23,0.8)_70%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-slate-950/30" />
      </div>

      <div className="mx-auto flex min-h-[88svh] max-w-6xl flex-col justify-center px-4 py-20">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-14">
          <div className="max-w-3xl">
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold text-sky-100 ${GLASS}`}>
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {selectedCampus.name} · {selectedCampus.city}
            </span>
            <h1 className="mt-5 font-serif text-[clamp(2.4rem,6vw,4.75rem)] font-bold leading-[1.02] tracking-[-0.035em] text-sf-foreground">
              Build with your campus.
              <span className="block text-sf-gold">Form your project team.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-slate-200/90 sm:text-base">
              Connect with student engineers, designers, and organizers across UI, ITB, UGM, ITS, BINUS, and Indonesian universities. Browse active student projects, find open roles matching your stack, and apply directly.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href="#opportunities-board" className="sf-btn-primary text-sm">
                Browse opportunities
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link href="/talent" className="sf-btn-secondary text-sm">
                Find student teammates
              </Link>
              <a href="#match-quiz" className="sf-link-inline text-sm">
                Take the 30s match quiz
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <button
              type="button"
              onClick={() => onSelectCampus(selectedCampus.id)}
              className={`mt-7 inline-flex max-w-full items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold text-slate-100 transition-transform duration-150 hover:bg-white/10 active:scale-[0.97] ${GLASS}`}
            >
              <MapPin className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              <span className="truncate">
                {selectedCampus.name} · {selectedCampus.city}
              </span>
              <span className="shrink-0 text-sky-300">Filter to this campus →</span>
            </button>
          </div>

          {/* Spotlight column: campus card + separate all-campus totals */}
          <div ref={spotlightRef} className="will-change-transform">
            <aside
              className={`rounded-[28px] p-3 ${GLASS}`}
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onFocus={() => setPaused(true)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
              }}
              aria-live="polite"
            >
              <div className="overflow-hidden rounded-[16px] border border-white/10 bg-slate-950/40">
                <div className="relative h-28">
                  <CampusScene
                    variant={selectedCampus.variant}
                    label={`${selectedCampus.name} campus`}
                    className="h-full w-full"
                    scrim={false}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                  <div className="absolute left-3 top-3 flex items-center gap-2">
                    <span className="rounded-lg border border-white/20 bg-slate-950/70 px-2 py-0.5 text-[11px] font-bold tracking-wide text-white backdrop-blur-md">
                      {selectedCampus.short}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-md ${
                        hasActivity && !isLoading
                          ? 'border border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                          : 'border border-white/15 bg-white/10 text-slate-200'
                      }`}
                    >
                      {isLoading ? 'Loading' : hasActivity ? `${selectedRoles.length} open` : 'Coming soon'}
                    </span>
                  </div>
                </div>

                <div className="space-y-3 p-4">
                  <div>
                    <h2 className="text-base font-bold text-white">{selectedCampus.name}</h2>
                    <p className="text-xs text-slate-400">{selectedCampus.city} · Verified campus</p>
                    {/* Campus-specific counts only, never global totals */}
                    <p className="mt-1 text-[11px] font-medium text-slate-300">
                      {isLoading ? (
                        'Loading campus activity…'
                      ) : (
                        <>
                          {selectedRoles.length} open role{selectedRoles.length === 1 ? '' : 's'} ·{' '}
                          {selectedProjects} active project{selectedProjects === 1 ? '' : 's'}
                          {!hasActivity && ' · Coming soon'}
                        </>
                      )}
                    </p>
                  </div>

                  {isLoading ? (
                    <p className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs text-slate-400">
                      Loading campus roles…
                    </p>
                  ) : hasActivity ? (
                    <ul className="space-y-2">
                      {selectedRoles.slice(0, 3).map(({ project, role }) => (
                        <li key={role.id} className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
                          <p className="text-xs font-semibold text-white">{role.role_title}</p>
                          <p className="text-[11px] text-slate-400">{project.title}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs text-slate-300">
                      No open roles at {selectedCampus.short} right now. Explore verified student talent instead.
                    </p>
                  )}

                  {isLoading ? (
                    <span className="block h-9 animate-pulse rounded-xl bg-white/10" aria-hidden="true" />
                  ) : hasActivity ? (
                    <button
                      type="button"
                      onClick={() => onSelectCampus(selectedCampus.id)}
                      className="sf-btn-primary w-full text-xs"
                    >
                      See all {selectedCampus.short} projects
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    <Link href="/talent" className="sf-btn-secondary w-full text-xs">
                      Explore talent at {selectedCampus.short}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            </aside>

            {/* Clearly labelled global totals, outside the campus card */}
            <div className="mt-3 rounded-[16px] border border-white/[0.12] bg-slate-950/50 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                All campuses · network totals
              </p>
              <div className="mt-2 grid grid-cols-2 divide-x divide-white/10">
                <div className="pr-4">
                  <span className="block text-xl font-extrabold tabular-nums text-white">
                    {counts ? (
                      <CountUpNumber value={counts.projects} />
                    ) : (
                      <span className="inline-block h-6 w-10 animate-pulse rounded bg-white/10" aria-hidden="true" />
                    )}
                  </span>
                  <span className="mt-0.5 block text-[11px] font-medium text-slate-400">Active projects</span>
                </div>
                <div className="pl-4">
                  <span className="block text-xl font-extrabold tabular-nums text-sky-200">
                    {counts ? (
                      <CountUpNumber value={counts.roles} />
                    ) : (
                      <span className="inline-block h-6 w-10 animate-pulse rounded bg-white/10" aria-hidden="true" />
                    )}
                  </span>
                  <span className="mt-0.5 block text-[11px] font-medium text-slate-400">Open roles</span>
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-end">
              <MotionToggle />
            </div>
          </div>
        </div>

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
