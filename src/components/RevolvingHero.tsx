'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin } from 'lucide-react';
import { CampusScene, type CampusVariant } from '@/components/campus/CampusScene';
import { MotionToggle } from '@/components/motion/MotionToggle';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { CountUpNumber } from '@/components/ui/CountUpNumber';
import type { ProjectWithRoles, RoleNeeded } from '@/types/database';

export interface HeroCampus {
  id: string;
  name: string;
  short: string;
  city: string;
  variant: CampusVariant;
}

export const HERO_CAMPUSES: HeroCampus[] = [
  { id: 'univ-ui', name: 'Universitas Indonesia', short: 'UI', city: 'Depok', variant: 0 },
  { id: 'univ-itb', name: 'Institut Teknologi Bandung', short: 'ITB', city: 'Bandung', variant: 1 },
  { id: 'univ-ugm', name: 'Universitas Gadjah Mada', short: 'UGM', city: 'Yogyakarta', variant: 2 },
  { id: 'univ-its', name: 'Institut Teknologi Sepuluh Nopember', short: 'ITS', city: 'Surabaya', variant: 3 },
  { id: 'univ-binus', name: 'Bina Nusantara University', short: 'BINUS', city: 'Jakarta', variant: 4 },
  { id: 'univ-unair', name: 'Universitas Airlangga', short: 'UNAIR', city: 'Surabaya', variant: 5 },
];

const SLIDE_CAMPUSES = HERO_CAMPUSES.slice(0, 5);

interface CampusRoles {
  project: ProjectWithRoles;
  role: RoleNeeded;
}

interface RevolvingHeroProps {
  projects: ProjectWithRoles[] | null;
  counts: { projects: number; roles: number };
  onSelectCampus: (universityId: string) => void;
}

const GLASS =
  'border border-white/12 bg-slate-950/65 backdrop-blur-xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]';

export function RevolvingHero({ projects, counts, onSelectCampus }: RevolvingHeroProps) {
  const { reduced } = useMotionPreference();
  const [slide, setSlide] = useState(0);
  const [spotlight, setSpotlight] = useState(0);
  const [spotPaused, setSpotPaused] = useState(false);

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

  // Ken Burns slideshow: 7s per scene, frozen when motion is reduced.
  useEffect(() => {
    if (reduced) return;
    const timer = window.setInterval(() => {
      setSlide((current) => (current + 1) % SLIDE_CAMPUSES.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [reduced]);

  // Revolving spotlight: 4.5s, paused on hover/focus or reduced motion.
  useEffect(() => {
    if (reduced || spotPaused) return;
    const timer = window.setInterval(() => {
      setSpotlight((current) => (current + 1) % HERO_CAMPUSES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [reduced, spotPaused]);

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

  const activeSlide = SLIDE_CAMPUSES[slide];
  const spotlightCampus = HERO_CAMPUSES[spotlight];
  const spotlightRoles = rolesByCampus[spotlightCampus.id] ?? [];

  return (
    <section id="hero" className="relative isolate overflow-hidden border-b border-white/10 bg-slate-950 text-white">
      {/* Ken Burns layer */}
      <div ref={bgRef} className="absolute inset-0 -z-10 will-change-transform">
        {SLIDE_CAMPUSES.map((campus, index) => {
          const isActive = index === slide;
          return (
            <div
              key={campus.id}
              className="absolute inset-0 transition-opacity duration-[1200ms] ease-out"
              style={{ opacity: isActive ? 1 : 0 }}
              aria-hidden={!isActive}
            >
              <div
                key={isActive ? `active-${slide}` : `idle-${index}`}
                className="absolute inset-0"
                style={{ animation: isActive && !reduced ? 'sf-kenburns 7000ms linear both' : 'none' }}
              >
                <CampusScene variant={campus.variant} label={`${campus.name} campus`} scrim={false} className="h-full w-full" />
              </div>
            </div>
          );
        })}
        {/* Multi-stop contrast scrim keeps the headline razor sharp */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(2,6,23,0.35),rgba(2,6,23,0.8)_70%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-slate-950/30" />
      </div>

      <div className="mx-auto flex min-h-[88svh] max-w-6xl flex-col justify-center px-4 py-20">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-14">
          {/* Headline / CTAs at 1.0x scroll speed */}
          <div className="max-w-3xl">
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold text-sky-100 ${GLASS}`}>
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {activeSlide.name} · {activeSlide.city}
            </span>
            <h1 className="mt-5 text-[clamp(2.4rem,6vw,4.75rem)] font-black leading-[1.02] tracking-[-0.035em] text-white">
              Build with your campus.
              <span className="block text-sky-200">Form your project team.</span>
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

            {/* Corner campus filter chip */}
            <button
              type="button"
              onClick={() => onSelectCampus(activeSlide.id)}
              className={`mt-7 inline-flex max-w-full items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold text-slate-100 transition-transform duration-150 hover:bg-white/10 active:scale-[0.97] ${GLASS}`}
            >
              <MapPin className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              <span className="truncate">
                {activeSlide.name} · {activeSlide.city}
              </span>
              <span className="shrink-0 text-sky-300">Filter to this campus →</span>
            </button>
          </div>

          {/* Revolving campus spotlight (1.06x parallax) */}
          <div ref={spotlightRef} className="will-change-transform">
            <aside
              className={`rounded-[28px] p-3 ${GLASS}`}
              onMouseEnter={() => setSpotPaused(true)}
              onMouseLeave={() => setSpotPaused(false)}
              onFocus={() => setSpotPaused(true)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setSpotPaused(false);
              }}
              aria-live="polite"
            >
              {/* Concentric inner radius: 28 - 12 padding = 16 */}
              <div className="overflow-hidden rounded-[16px] border border-white/10 bg-slate-950/40">
                <div className="relative h-28">
                  {HERO_CAMPUSES.map((campus) => (
                    <div
                      key={campus.id}
                      className="absolute inset-0 transition-opacity duration-[600ms] ease-out"
                      style={{ opacity: campus.id === spotlightCampus.id ? 1 : 0 }}
                      aria-hidden={campus.id !== spotlightCampus.id}
                    >
                      <CampusScene variant={campus.variant} className="h-full w-full" scrim={false} />
                    </div>
                  ))}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                  <div className="absolute left-3 top-3 flex items-center gap-2">
                    <span className="rounded-lg border border-white/20 bg-slate-950/70 px-2 py-0.5 text-[11px] font-bold tracking-wide text-white backdrop-blur-md">
                      {spotlightCampus.short}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-md ${
                        spotlightRoles.length > 0
                          ? 'border border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                          : 'border border-white/15 bg-white/10 text-slate-200'
                      }`}
                    >
                      {spotlightRoles.length > 0 ? `${spotlightRoles.length} open` : 'Recruiting soon'}
                    </span>
                  </div>

                  {/* Countdown ring */}
                  <div className="absolute right-3 top-3" aria-hidden="true">
                    <svg viewBox="0 0 52 52" className="h-9 w-9 -rotate-90">
                      <circle cx="26" cy="26" r="22" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="3" />
                      <circle
                        key={`ring-${spotlight}-${reduced ? 'off' : 'on'}`}
                        cx="26"
                        cy="26"
                        r="22"
                        fill="none"
                        stroke="#7dd3fc"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray="138.23"
                        style={{
                          animation: reduced ? 'none' : 'sf-progress-ring 4500ms linear forwards',
                          animationPlayState: spotPaused ? 'paused' : 'running',
                        }}
                      />
                    </svg>
                  </div>
                </div>

                <div className="space-y-3 p-4">
                  <div>
                    <h2 className="text-base font-bold text-white">{spotlightCampus.name}</h2>
                    <p className="text-xs text-slate-400">{spotlightCampus.city} · Verified campus</p>
                  </div>

                  {spotlightRoles.length > 0 ? (
                    <ul className="space-y-2">
                      {spotlightRoles.slice(0, 3).map(({ project, role }) => (
                        <li key={role.id} className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
                          <p className="text-xs font-semibold text-white">{role.role_title}</p>
                          <p className="text-[11px] text-slate-400">{project.title}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs text-slate-300">
                      No open roles here yet. Explore verified student talent at {spotlightCampus.short} instead.
                    </p>
                  )}

                  {spotlightRoles.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => onSelectCampus(spotlightCampus.id)}
                      className="sf-btn-primary w-full text-xs"
                    >
                      See all {spotlightCampus.short} projects
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    <Link href="/talent" className="sf-btn-secondary w-full text-xs">
                      Explore talent at {spotlightCampus.short}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>

              {/* Real counts, hydrated immediately — never blank grey bars */}
              <div className="mt-3 grid grid-cols-2 divide-x divide-white/10 rounded-[16px] border border-white/10 bg-slate-950/40">
                <div className="px-4 py-3">
                  <span className="block text-2xl font-extrabold tabular-nums text-white">
                    <CountUpNumber value={counts.projects} />
                  </span>
                  <span className="mt-0.5 block text-[11px] font-medium text-slate-400">Active projects</span>
                </div>
                <div className="px-4 py-3">
                  <span className="block text-2xl font-extrabold tabular-nums text-sky-200">
                    <CountUpNumber value={counts.roles} />
                  </span>
                  <span className="mt-0.5 block text-[11px] font-medium text-slate-400">Open roles</span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-end">
                <MotionToggle />
              </div>
            </aside>
          </div>
        </div>

        {/* Orbit strip fills the lower hero */}
        <OrbitStrip
          campuses={HERO_CAMPUSES}
          rolesByCampus={rolesByCampus}
          skillsByCampus={skillsByCampus}
          onSelectCampus={onSelectCampus}
        />
      </div>
    </section>
  );
}

interface OrbitStripProps {
  campuses: HeroCampus[];
  rolesByCampus: Record<string, CampusRoles[]>;
  skillsByCampus: Record<string, string[]>;
  onSelectCampus: (universityId: string) => void;
}

function OrbitStrip({ campuses, rolesByCampus, skillsByCampus, onSelectCampus }: OrbitStripProps) {
  const { reduced } = useMotionPreference();
  const trackRef = useRef<HTMLDivElement>(null);
  const setRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const pausedRef = useRef(false);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const movedRef = useRef(0);
  const reducedRef = useRef(reduced);

  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  const loopDistance = useCallback(() => {
    const set = setRef.current;
    return set ? set.offsetWidth + 16 : 0;
  }, []);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const track = trackRef.current;
      const distance = loopDistance();
      if (track && distance > 0) {
        if (!pausedRef.current && !draggingRef.current && !reducedRef.current) {
          offsetRef.current = (offsetRef.current + (26 * dt) / 1000) % distance;
        }
        track.style.transform = `translate3d(${-offsetRef.current}px, 0, 0)`;
      }
      frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [loopDistance]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    draggingRef.current = true;
    lastXRef.current = event.clientX;
    movedRef.current = 0;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Capture is best-effort.
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const delta = event.clientX - lastXRef.current;
    lastXRef.current = event.clientX;
    movedRef.current += Math.abs(delta);
    const distance = loopDistance();
    const next = offsetRef.current - delta;
    offsetRef.current = distance > 0 ? ((next % distance) + distance) % distance : 0;
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Pointer may already be released.
    }
  };

  return (
    <div className="mt-12">
      <div className="mb-3 flex items-center justify-between gap-4">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">Campus orbit</p>
        <p className="text-[11px] text-slate-500">Drag to explore · click to filter</p>
      </div>
      <div
        className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]"
        onMouseEnter={() => {
          pausedRef.current = true;
        }}
        onMouseLeave={() => {
          pausedRef.current = false;
          draggingRef.current = false;
        }}
        onFocus={() => {
          pausedRef.current = true;
        }}
        onBlur={() => {
          pausedRef.current = false;
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onClickCapture={(event) => {
          if (movedRef.current > 6) {
            event.preventDefault();
            event.stopPropagation();
            movedRef.current = 0;
          }
        }}
        style={{ touchAction: 'pan-y' }}
      >
        <div ref={trackRef} className="flex w-max select-none gap-4 will-change-transform">
          {[0, 1].map((copy) => (
            <div key={copy} ref={copy === 0 ? setRef : undefined} className="flex gap-4" aria-hidden={copy === 1}>
              {campuses.map((campus) => {
                const roles = rolesByCampus[campus.id] ?? [];
                const skills = skillsByCampus[campus.id] ?? [];
                return (
                  <button
                    key={`${copy}-${campus.id}`}
                    type="button"
                    tabIndex={copy === 1 ? -1 : undefined}
                    onClick={() => onSelectCampus(campus.id)}
                    className={`group w-[248px] shrink-0 cursor-grab rounded-[24px] p-2.5 text-left transition-transform duration-150 active:scale-[0.97] active:cursor-grabbing ${GLASS}`}
                  >
                    <div className="relative h-24 overflow-hidden rounded-[14px] border border-white/10">
                      <CampusScene variant={campus.variant} className="h-full w-full" scrim={false} />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 to-transparent" />
                      <span className="absolute left-2 top-2 rounded-md border border-white/20 bg-slate-950/70 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-md">
                        {campus.short}
                      </span>
                    </div>
                    <div className="px-1 pt-2.5">
                      <p className="text-sm font-bold text-white">{campus.name}</p>
                      <p className="text-[11px] text-slate-400">{campus.city}</p>
                      <p className={`mt-1.5 text-[11px] font-semibold ${roles.length > 0 ? 'text-emerald-300' : 'text-amber-300'}`}>
                        {roles.length > 0 ? `🟢 ${roles.length} open role${roles.length === 1 ? '' : 's'}` : '✨ Coming soon · Explore talent'}
                      </p>
                      {skills.length > 0 && (
                        <p className="mt-1 truncate text-[10px] text-slate-500">{skills.join(' · ')}</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
