'use client';

import React, { useCallback, useEffect, useRef } from 'react';
import { CampusScene, type CampusVariant } from '@/components/campus/CampusScene';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import type { ProjectWithRoles, RoleNeeded } from '@/types/database';

export interface HeroCampus {
  id: string;
  name: string;
  short: string;
  city: string;
  variant: CampusVariant;
}

export interface CampusRoles {
  project: ProjectWithRoles;
  role: RoleNeeded;
}

interface CampusOrbitProps {
  campuses: HeroCampus[];
  rolesByCampus: Record<string, CampusRoles[]>;
  skillsByCampus: Record<string, string[]>;
  onSelectCampus: (universityId: string) => void;
}

const GLASS =
  'border border-white/[0.12] bg-slate-950/[0.65] backdrop-blur-xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]';

/**
 * Draggable, auto-marqueed campus strip with a vertical-scroll camera drift:
 * scrolling down nudges the row sideways without ever touching page scroll.
 */
export function CampusOrbit({ campuses, rolesByCampus, skillsByCampus, onSelectCampus }: CampusOrbitProps) {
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

  // Auto-marquee.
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

  // Vertical scroll camera drift.
  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        const delta = y - lastY;
        lastY = y;
        if (reducedRef.current || Math.abs(delta) < 1) return;
        const distance = loopDistance();
        if (distance <= 0) return;
        const next = offsetRef.current - delta * 0.35;
        offsetRef.current = ((next % distance) + distance) % distance;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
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
        <p className="text-[11px] text-slate-400">Drag to explore · click to filter</p>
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
                    title={campus.name}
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
                        <p className="mt-1 truncate text-[10px] text-slate-400" title={skills.join(' · ')}>
                          {skills.join(' · ')}
                        </p>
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
