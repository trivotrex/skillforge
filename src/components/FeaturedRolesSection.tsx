'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  GraduationCap,
  Pause,
  Play,
} from 'lucide-react';
import { RoleApplyModal } from '@/components/RoleApplyModal';
import { MotionToggle } from '@/components/motion/MotionToggle';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { ProjectCover } from '@/components/ProjectCover';
import { TiltedCard } from '@/components/react-bits/TiltedCard';
import { Magnet } from '@/components/react-bits/Magnet';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import type { ProjectWithRoles, RoleNeeded } from '@/types/database';

export interface FeaturedRoleCard {
  project: ProjectWithRoles;
  role: RoleNeeded;
}

interface FeaturedRolesSectionProps {
  cards: FeaturedRoleCard[];
  matchSkills: string[];
  totalOpenRoles?: number;
  onApplied?: () => void;
}

const GLIDE_MS = 550;
const AUTOPLAY_MS = 5000;
const GAP = 20;
const GLIDE_EASE = 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1), opacity 550ms cubic-bezier(0.22, 1, 0.36, 1)';
const GLASS =
  'border border-sf-border bg-sf-surface shadow-[0_18px_40px_-34px_rgba(31,42,36,0.26)]';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Cubic-bezier evaluator so glides use the exact authored curve, not linear. */
function makeCubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const a = (p1: number, p2: number) => 1 - 3 * p2 + 3 * p1;
  const b = (p1: number, p2: number) => 3 * p2 - 6 * p1;
  const c = (p1: number) => 3 * p1;
  const calc = (t: number, p1: number, p2: number) => ((a(p1, p2) * t + b(p1, p2)) * t + c(p1)) * t;
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let mid = t;
    for (let i = 0; i < 10; i += 1) {
      const x = calc(mid, x1, x2);
      if (Math.abs(x - t) < 1e-5) break;
      if (x < t) lo = mid;
      else hi = mid;
      mid = (lo + hi) / 2;
    }
    return calc(mid, y1, y2);
  };
}

const glideEase = makeCubicBezier(0.22, 1, 0.36, 1);

export function FeaturedRolesSection({ cards, matchSkills, totalOpenRoles, onApplied }: FeaturedRolesSectionProps) {
  const { reduced } = useMotionPreference();
  const router = useRouter();
  const sectionRef = useRef<HTMLElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const progressTrackRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const innerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const glidingRef = useRef(0);
  const scrollRafRef = useRef(0);
  const dragRef = useRef({ active: false, startX: 0, startScroll: 0, moved: 0, pointerId: -1, captured: false });
  const suppressClickRef = useRef(false);
  const wheelVelocityRef = useRef(0);
  const wheelRafRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [sectionVisible, setSectionVisible] = useState(true);
  const [selectedRole, setSelectedRole] = useState<{ project: ProjectWithRoles; role: RoleNeeded } | null>(null);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  const matches = useMemo(
    () => cards.map(({ role }) => calculateSkillMatch(matchSkills, role.required_skills)),
    [cards, matchSkills]
  );
  const hasMatchContext = matchSkills.length > 0;

  const getStep = useCallback(() => {
    const first = trackRef.current?.querySelector<HTMLElement>('[data-slide]');
    return first ? first.offsetWidth + GAP : 0;
  }, []);

  const cancelGlide = useCallback(() => {
    if (glidingRef.current) {
      window.cancelAnimationFrame(glidingRef.current);
      glidingRef.current = 0;
    }
  }, []);

  const animateScrollTo = useCallback(
    (left: number) => {
      const track = trackRef.current;
      if (!track) return;
      cancelGlide();
      if (reduced) {
        track.scrollLeft = left;
        return;
      }
      const start = track.scrollLeft;
      const delta = left - start;
      if (Math.abs(delta) < 1) return;
      const startedAt = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / GLIDE_MS);
        track.scrollLeft = start + delta * glideEase(progress);
        if (progress < 1) glidingRef.current = window.requestAnimationFrame(tick);
      };
      glidingRef.current = window.requestAnimationFrame(tick);
    },
    [cancelGlide, reduced]
  );

  const goTo = useCallback(
    (index: number, manual = true) => {
      if (cards.length === 0) return;
      const target = ((index % cards.length) + cards.length) % cards.length;
      if (manual) setIsPlaying(false);
      animateScrollTo(target * getStep());
    },
    [animateScrollTo, cards.length, getStep]
  );

  const onScroll = useCallback(() => {
    if (scrollRafRef.current) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = 0;
      const track = trackRef.current;
      if (!track) return;
      const step = getStep();
      const progress = step > 0 ? track.scrollLeft / step : 0;
      const index = clamp(Math.round(progress), 0, cards.length - 1);
      if (index !== activeIndexRef.current) {
        activeIndexRef.current = index;
        setActiveIndex(index);
      }
      const max = track.scrollWidth - track.clientWidth;
      if (fillRef.current) {
        fillRef.current.style.width = `${max > 0 ? clamp((track.scrollLeft / max) * 100, 0, 100) : 0}%`;
      }
      for (let i = 0; i < cards.length; i += 1) {
        const el = innerRefs.current[i];
        if (!el) continue;
        const offset = reduced ? 0 : clamp(-(i - progress) * 18, -22, 22);
        el.style.transform = `translate3d(${offset}px, 0, 0)`;
      }
    });
  }, [cards.length, getStep, reduced]);

  // Autoplay: honest state machine. Off-screen or any manual interaction stops it.
  useEffect(() => {
    if (!isPlaying || isHovered || reduced || !sectionVisible || cards.length < 2) return;
    const timer = window.setTimeout(() => {
      const next = (activeIndexRef.current + 1) % cards.length;
      animateScrollTo(next * getStep());
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [isPlaying, isHovered, reduced, sectionVisible, activeIndex, cards.length, animateScrollTo, getStep]);

  // Wheel over the cards drives the horizontal carousel with inertia. At the
  // edges the page keeps its normal vertical scroll.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onWheel = (event: WheelEvent) => {
      const raw = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (Math.abs(raw) < 0.5) return;
      const max = track.scrollWidth - track.clientWidth;
      if (max <= 0) return;
      if ((raw > 0 && track.scrollLeft >= max - 1) || (raw < 0 && track.scrollLeft <= 1)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      cancelGlide();
      setIsPlaying(false);
      const multiplier =
        event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? track.clientWidth : 1;
      const pixelDelta = clamp(raw * multiplier, -120, 120);
      wheelVelocityRef.current += pixelDelta * 0.35;
      if (!wheelRafRef.current) {
        let last = performance.now();
        const tick = (now: number) => {
          const dt = Math.min(34, now - last) / 16.67;
          last = now;
          const currentMax = track.scrollWidth - track.clientWidth;
          const next = clamp(track.scrollLeft + wheelVelocityRef.current * dt, 0, currentMax);
          track.scrollLeft = next;
          wheelVelocityRef.current *= 0.92;
          if (Math.abs(wheelVelocityRef.current) > 0.35 && next > 0 && next < currentMax) {
            wheelRafRef.current = requestAnimationFrame(tick);
          } else {
            wheelRafRef.current = 0;
            wheelVelocityRef.current = 0;
            const step = getStep();
            if (step > 0) animateScrollTo(Math.round(track.scrollLeft / step) * step);
          }
        };
        wheelRafRef.current = requestAnimationFrame(tick);
      }
    };
    track.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      track.removeEventListener('wheel', onWheel);
      if (wheelRafRef.current) cancelAnimationFrame(wheelRafRef.current);
      wheelRafRef.current = 0;
      wheelVelocityRef.current = 0;
    };
  }, [animateScrollTo, cancelGlide, getStep]);

  useEffect(() => {
    return () => {
      cancelGlide();
      if (scrollRafRef.current) window.cancelAnimationFrame(scrollRafRef.current);
    };
  }, [cancelGlide]);

  // Scroll-scrub assist: a soft glow and progress-track emphasis tied to how
  // centered this section is in the viewport. Purely decorative, opacity only.
  useEffect(() => {
    if (reduced) {
      if (glowRef.current) glowRef.current.style.opacity = '0';
      if (progressTrackRef.current) progressTrackRef.current.style.opacity = '1';
      return;
    }
    const section = sectionRef.current;
    if (!section) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const viewport = window.innerHeight || 1;
      const center = rect.top + rect.height / 2;
      const visibility = Math.max(0, 1 - Math.abs(center - viewport / 2) / (viewport * 0.9));
      if (glowRef.current) glowRef.current.style.opacity = String(visibility * 0.55);
      if (progressTrackRef.current) progressTrackRef.current.style.opacity = String(0.45 + visibility * 0.55);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [reduced]);

  // Autoplay must not advance while the section is off screen.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setSectionVisible(entry.isIntersecting),
      { threshold: 0.15 }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;
    cancelGlide();
    setIsPlaying(false);
    suppressClickRef.current = false;
    dragRef.current = {
      active: true,
      startX: event.clientX,
      startScroll: track.scrollLeft,
      moved: 0,
      pointerId: event.pointerId,
      captured: false,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active) return;
    const delta = event.clientX - drag.startX;
    drag.moved = Math.max(drag.moved, Math.abs(delta));
    if (drag.moved > 6) {
      suppressClickRef.current = true;
      if (!drag.captured) {
        drag.captured = true;
        setIsDragging(true);
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Capture is best-effort.
        }
      }
    }
    const track = trackRef.current;
    if (track) track.scrollLeft = drag.startScroll - delta;
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active) return;
    drag.active = false;
    setIsDragging(false);
    if (drag.captured) {
      try {
        event.currentTarget.releasePointerCapture(drag.pointerId);
      } catch {
        // Pointer may already be released.
      }
      drag.captured = false;
    }
    if (drag.moved > 6) {
      const step = getStep();
      const nearest = Math.round((trackRef.current?.scrollLeft ?? 0) / (step || 1));
      animateScrollTo(clamp(nearest, 0, cards.length) * step);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT|OPTION)$/.test(target.tagName)) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(activeIndexRef.current + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(activeIndexRef.current - 1);
    }
  };

  const handleSlideClick = (event: React.MouseEvent<HTMLElement>, projectId: string) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if ((event.target as HTMLElement).closest('a,button')) return;
    router.push(`/projects/${projectId}`);
  };

  if (cards.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      id="featured-roles"
      aria-labelledby="featured-roles-heading"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsHovered(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsHovered(false);
      }}
      className="container relative isolate mx-auto max-w-6xl scroll-mt-24 px-4 py-12 focus:outline-none"
    >
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(ellipse at 50% 30%, rgba(31, 111, 74, 0.10), transparent 60%)',
        }}
      />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="featured-roles-heading" className="text-xl font-bold text-white sm:text-2xl">
            Featured roles this week
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Hand-picked open roles across verified campus teams.
          </p>
          <span
            aria-hidden="true"
            className="sf-heading-underline mt-3 block h-0.5 w-16 origin-left rounded-full bg-gradient-to-r from-sky-400 to-blue-600"
          />
        </div>
        <Link
          href="/opportunities"
          className="sf-btn-secondary text-xs"
        >
          Skip to all opportunities
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)] lg:gap-10">
        <ol className="hidden lg:block" aria-label="Featured roles">
          <li className="mb-3 flex items-baseline justify-between border-b border-sf-border pb-2">
            <span className="text-xs font-semibold text-slate-400">Roles</span>
            <span className="font-mono text-xs tabular-nums text-sky-300">
              {String(activeIndex + 1).padStart(2, '0')} / {String(cards.length).padStart(2, '0')}
            </span>
          </li>
          {cards.map(({ project, role }, index) => {
            const isActive = index === activeIndex;
            return (
              <li key={role.id} className="border-t border-sf-border first:border-t-0">
                <button
                  type="button"
                  aria-current={isActive ? 'true' : undefined}
                  onClick={() => goTo(index)}
                  className={`group flex w-full items-start gap-3 py-4 text-left transition-colors ${
                    isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className={`mt-0.5 font-mono text-xs tabular-nums ${isActive ? 'text-sky-300' : 'text-slate-400'}`}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-snug">{role.role_title}</span>
                    <span className="mt-1 inline-flex rounded-md border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                      {project.university?.short_name ??
                        PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id)?.short_name ??
                        'Campus'}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="min-w-0">
          <div
            ref={trackRef}
            onScroll={onScroll}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onClickCapture={(event) => {
              if (suppressClickRef.current) {
                event.preventDefault();
                event.stopPropagation();
                suppressClickRef.current = false;
              }
            }}
            onDragStart={(event) => event.preventDefault()}
            className="sf-fade-right sf-snap-x flex gap-5 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
          >
            {cards.map(({ project, role }, index) => {
              const university =
                project.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
              const match = matches[index];
              const isActive = index === activeIndex;
              const proProject = isProjectPro(project);

              return (
                <article
                  key={role.id}
                  data-slide
                  aria-roledescription="slide"
                  aria-label={`${index + 1} of ${cards.length}: ${role.role_title}`}
                  onClick={(event) => handleSlideClick(event, project.id)}
                  className="group w-[82%] shrink-0 cursor-pointer snap-start select-none sm:w-[82%]"
                  style={{
                    transform: `scale(${isActive ? 1 : 0.94})`,
                    opacity: isActive ? 1 : 0.86,
                    transition: reduced ? 'none' : GLIDE_EASE,
                    transformOrigin: 'center center',
                  }}
                >
                  <TiltedCard
                    tilt={isActive ? 6 : 0}
                    className={`flex h-full flex-col rounded-[28px] p-3 sf-card-hover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 ${GLASS} ${
                      isActive ? 'ring-1 ring-sf-action/30' : ''
                    } ${proProject ? 'border-sf-gold/55 shadow-[0_0_32px_-12px_rgba(245,158,11,0.45)]' : ''}`}
                  >
                    <div className="flex flex-1 flex-col rounded-[16px] border border-sf-border bg-sf-inset p-5 sm:p-6">
                      {proProject && (
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full border border-sf-gold/55 bg-sf-gold/15 px-2.5 py-1 text-[10px] font-bold text-sf-gold shadow-[0_0_20px_-10px_rgba(245,158,11,0.85)]">
                            ⚡ Highlighted Pro Project
                          </span>
                          <span className="text-[10px] text-sf-muted">Featured first</span>
                        </div>
                      )}
                      <div className="mb-4 overflow-hidden rounded-xl border border-white/10">
                        <ProjectCover
                          seed={project.cover_seed || project.id}
                          alt={project.title}
                          className="h-24 transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                        />
                      </div>
                      <div ref={(node) => { innerRefs.current[index] = node; }} className="will-change-transform">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/25 bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-200">
                            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                            {university?.short_name ?? 'Campus'}
                          </span>
                          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-slate-300">
                            {project.is_cross_campus ? 'Cross-campus' : project.category}
                          </span>
                          {hasMatchContext && (
                            <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
                              {match.scorePercentage}% match
                            </span>
                          )}
                        </div>

                        <h3 className="mt-4 text-2xl font-extrabold leading-tight tracking-[-0.02em] text-white sm:text-[1.75rem]">
                          {role.role_title}
                        </h3>
                        <p className="mt-1 text-sm font-semibold text-slate-300">{project.title}</p>
                      </div>

                      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-300">
                        {project.description}
                      </p>

                      <div className="mt-4">
                        <h4 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">
                          Skills this team needs
                        </h4>
                        {role.required_skills.length > 0 ? (
                          <ul className="mt-2.5 flex flex-wrap gap-2" aria-label="Required skills">
                            {role.required_skills.slice(0, 3).map((skill, skillIndex) => (
                              <li
                                key={skill}
                                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-[opacity,transform] duration-300 ease-out ${
                                  hasMatchContext && match.matchedSkills.includes(skill)
                                    ? 'border-sky-500/30 bg-sky-500/10 text-sky-200'
                                    : 'border-white/10 bg-white/[0.04] text-slate-300'
                                }`}
                                style={{
                                  transitionDelay: isActive && !reduced ? `${skillIndex * 30}ms` : '0ms',
                                  transform: isActive ? 'translate3d(0, 0, 0)' : 'translate3d(0, 4px, 0)',
                                  opacity: isActive ? 1 : 0.5,
                                }}
                              >
                                {skill}
                              </li>
                            ))}
                            {role.required_skills.length > 3 && (
                              <li
                                title={role.required_skills.slice(3).join(' · ')}
                                className="rounded-lg border border-white/[0.08] bg-white/[0.02] px-2.5 py-1 text-xs font-semibold text-slate-400"
                              >
                                +{role.required_skills.length - 3} more
                              </li>
                            )}
                          </ul>
                        ) : (
                          <p className="mt-2.5 text-sm text-slate-400">Open to all skill backgrounds</p>
                        )}
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                        <Link href={`/projects/${project.id}`} className="sf-link-inline text-sm">
                          Project details
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <Magnet>
                          <button
                            type="button"
                            onClick={() => setSelectedRole({ project, role })}
                            className="sf-btn-primary text-sm"
                          >
                            Apply for this role
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </Magnet>
                      </div>
                    </div>
                  </TiltedCard>
                </article>
              );
            })}

            {/* End-cap: peekable, scrolls to the full board */}
            <article data-slide className="w-[82%] shrink-0 snap-start">
              <div className={`flex h-full flex-col items-start justify-center rounded-[28px] p-3 ${GLASS} opacity-80`}>
                <div className="flex h-full w-full flex-col items-start justify-center rounded-[16px] border border-white/10 bg-slate-950/40 p-8">
                  <p className="text-sm font-semibold text-slate-300">That&apos;s the hand-picked set.</p>
                  <p className="mt-2 text-2xl font-extrabold tracking-[-0.02em] text-white">
                    Explore all {totalOpenRoles ?? cards.length} open roles on the board
                  </p>
                  <Link href="/opportunities" className="sf-btn-primary mt-5 text-sm">
                    Open the full board
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          </div>

          {/* Position progress (horizontal scroll), not an autoplay timer */}
          <div className="mt-1 flex items-center gap-3">
            <div ref={progressTrackRef} className="h-1 flex-1 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
              <div ref={fillRef} className="h-full w-0 rounded-full bg-gradient-to-r from-[#ff6b4a] to-[#f59e0b]" />
            </div>
            <span className="shrink-0 text-[11px] font-medium text-slate-400" aria-live="polite">
              Position {activeIndex + 1} of {cards.length}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2" role="group" aria-label="Carousel controls">
              <button
                type="button"
                onClick={() => goTo(activeIndex - 1)}
                aria-label="Previous featured role"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-slate-300 transition-transform duration-150 hover:bg-white/10 hover:text-white active:scale-[0.97]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => goTo(activeIndex + 1)}
                aria-label="Next featured role"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-slate-300 transition-transform duration-150 hover:bg-white/10 hover:text-white active:scale-[0.97]"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <ol className="ml-2 flex items-center gap-2" aria-label="Choose featured role">
                {cards.map(({ role }, index) => (
                  <li key={role.id}>
                    <button
                      type="button"
                      onClick={() => goTo(index)}
                      aria-label={`Go to featured role ${index + 1}`}
                      aria-current={index === activeIndex ? 'true' : undefined}
                      className={`h-2 rounded-full transition-[width,background-color] duration-500 ease-out ${
                        index === activeIndex ? 'w-6 bg-sky-400' : 'w-2 bg-slate-600 hover:bg-slate-500'
                      }`}
                    />
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex items-center gap-2">
              {cards.length > 1 && (
                <button
                  type="button"
                  onClick={() => setIsPlaying((value) => !value)}
                  aria-pressed={isPlaying}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 transition-transform duration-150 hover:bg-white/10 hover:text-white active:scale-[0.97]"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
                  {isPlaying ? 'Pause' : 'Play'}
                </button>
              )}
              <MotionToggle />
            </div>
          </div>

          <p className="mt-3 text-[11px] text-slate-400">
            Scroll, drag, swipe, or use the arrows. Autoplay advances every 5s only while this section is on screen.
          </p>
        </div>
      </div>

      {selectedRole && (
        <RoleApplyModal
          isOpen
          role={selectedRole.role}
          project={selectedRole.project}
          onClose={() => setSelectedRole(null)}
          onSuccess={() => {
            setSelectedRole(null);
            onApplied?.();
          }}
        />
      )}
    </section>
  );
}
