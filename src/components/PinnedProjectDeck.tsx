'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Gauge,
  GraduationCap,
  Sparkles,
} from 'lucide-react';
import { MagneticButton } from '@/components/igloo/MagneticButton';
import { IglooShardsBackground } from '@/components/igloo/IglooShardsBackground';
import { RoleApplyModal } from '@/components/RoleApplyModal';
import { useAuth } from '@/context/AuthContext';
import { useKineticScroll, type KineticFrame } from '@/hooks/useKineticScroll';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import type { ProjectWithRoles, RoleNeeded } from '@/types/database';

export interface FeaturedRoleCard {
  project: ProjectWithRoles;
  role: RoleNeeded;
}

interface PinnedProjectDeckProps {
  cards: FeaturedRoleCard[];
  onApplied?: () => void;
}

interface SelectedRole {
  project: ProjectWithRoles;
  role: RoleNeeded;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function PinnedProjectDeck({ cards, onApplied }: PinnedProjectDeckProps) {
  const { profile } = useAuth();
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const stageContentRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const progressSummaryRefs = useRef<Array<HTMLParagraphElement | null>>([]);
  const hudRef = useRef<HTMLDivElement>(null);
  const velocityRef = useRef<HTMLSpanElement>(null);
  const depthRef = useRef<HTMLSpanElement>(null);
  const activeIndexRef = useRef(0);
  const lastHudUpdateRef = useRef(0);
  const reducedMotionRef = useRef(false);
  const touchLayoutRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [selectedRole, setSelectedRole] = useState<SelectedRole | null>(null);

  const skillMatches = useMemo(
    () => cards.map(({ role }) => calculateSkillMatch(
      profile?.skill_tags ?? [],
      role.required_skills,
      profile?.major,
      role.role_title
    )),
    [cards, profile?.major, profile?.skill_tags]
  );

  useEffect(() => {
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const touchQuery = window.matchMedia('(pointer: coarse)');
    const syncPreferences = () => {
      reducedMotionRef.current = reducedQuery.matches;
      touchLayoutRef.current = touchQuery.matches || window.innerWidth < 768;
      setIsReducedMotion(reducedQuery.matches);
    };
    syncPreferences();
    reducedQuery.addEventListener('change', syncPreferences);
    touchQuery.addEventListener('change', syncPreferences);
    window.addEventListener('resize', syncPreferences, { passive: true });
    return () => {
      reducedQuery.removeEventListener('change', syncPreferences);
      touchQuery.removeEventListener('change', syncPreferences);
      window.removeEventListener('resize', syncPreferences);
    };
  }, []);

  useEffect(() => {
    activeIndexRef.current = clamp(activeIndex, 0, Math.max(0, cards.length - 1));
  }, [activeIndex, cards.length]);

  const animateDeck = useCallback((frame: KineticFrame) => {
    const count = cards.length;
    if (count === 0) return;

    const phase = clamp(frame.progress, 0, 1) * count;
    const current = Math.min(count - 1, Math.floor(phase + 0.002));
    const localProgress = clamp(phase - current, 0, 1);
    const touch = touchLayoutRef.current;
    const reduced = reducedMotionRef.current;

    const activeIndexChanged = activeIndexRef.current !== current;
    if (activeIndexChanged) {
      activeIndexRef.current = current;
      setActiveIndex(current);
      const progressText = `${String(current + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}`;
      progressSummaryRefs.current.forEach((summary) => {
        if (summary) summary.textContent = progressText;
      });
    }

    const pinnedValue = String(frame.isPinned);
    if (stageRef.current?.dataset.pinned !== pinnedValue && stageRef.current) {
      stageRef.current.dataset.pinned = pinnedValue;
    }
    if (hudRef.current?.getAttribute('aria-hidden') !== String(!frame.isPinned)) {
      hudRef.current?.setAttribute('aria-hidden', String(!frame.isPinned));
    }
    if (progressFillRef.current) {
      progressFillRef.current.style.transform = `scaleY(${clamp(frame.progress, 0, 1)})`;
    }

    const exitingDepth = localProgress > 0.82
      ? Math.round(160 * ((localProgress - 0.82) / 0.18))
      : localProgress < 0.15
        ? Math.round(-140 * (1 - localProgress / 0.15))
        : 0;
    const now = performance.now();
    if (activeIndexChanged || now - lastHudUpdateRef.current > 64) {
      if (velocityRef.current) velocityRef.current.textContent = `${Math.abs(frame.velocity).toFixed(2)} px/ms`;
      if (depthRef.current) depthRef.current.textContent = `${exitingDepth} px`;
      lastHudUpdateRef.current = now;
    }

    if (reduced) return;

    for (let index = 0; index < count; index += 1) {
      const card = cardRefs.current[index];
      if (!card) continue;

      let transform = '';
      let opacity = 1;
      let blur = 0;
      const zIndex = count - Math.abs(index - current);
      let pointerEvents: 'auto' | 'none' = 'none';

      if (index < current) {
        const distance = current - index - 1;
        const pitch = touch ? 0 : Math.min(7, Math.abs(frame.velocity) * 2.8);
        transform = `translate3d(0, -${120 + distance * 16}%, ${touch ? 0 : 160 + distance * 24}px) rotateX(${touch ? 0 : 18 + pitch}deg) scale(${Math.max(0.84, 1 - distance * 0.035)})`;
        opacity = 0;
        blur = 0;
      } else if (index === current) {
        pointerEvents = 'auto';
        if (localProgress > 0.82) {
          const peel = (localProgress - 0.82) / 0.18;
          const pitch = touch ? 0 : Math.min(7, Math.abs(frame.velocity) * 2.8);
          transform = `translate3d(0, ${-120 * peel}%, ${160 * peel}px) rotateX(${(touch ? 0 : 18 + pitch) * peel}deg) scale(${1 - peel * 0.04})`;
          opacity = 1 - peel;
        } else {
          transform = 'translate3d(0, 0, 0) scale(1)';
          opacity = 1;
        }
      } else {
        const distance = index - current;
        const lift = touch ? 24 : 48;
        const depth = touch ? 64 : 140;
        transform = `translate3d(0, ${lift * distance}px, ${-depth * distance}px) scale(${Math.max(touch ? 0.86 : 0.76, Math.pow(touch ? 0.96 : 0.9, distance))})`;
        opacity = Math.max(0.06, 0.34 - (distance - 1) * 0.09);
        blur = touch ? 0 : Math.min(3, distance * 1.1);
      }

      card.style.transform = transform;
      card.style.opacity = String(opacity);
      card.style.filter = blur ? `blur(${blur}px)` : 'none';
      card.style.zIndex = String(zIndex);
      card.style.pointerEvents = pointerEvents;
    }
  }, [cards.length]);

  const kinetic = useKineticScroll({
    containerRef: trackRef,
    stickyRef: stageRef,
    onFrame: animateDeck,
  });

  useEffect(() => {
    setIsPinned(kinetic.isPinned);
  }, [kinetic.isPinned]);

  const goToCard = useCallback((index: number) => {
    const cardIndex = clamp(index, 0, cards.length - 1);
    if (reducedMotionRef.current) {
      cardRefs.current[cardIndex]?.scrollIntoView({
        behavior: 'auto',
        block: 'center',
      });
      return;
    }

    const track = trackRef.current;
    if (!track) return;
    const start = track.getBoundingClientRect().top + window.scrollY;
    const scrollRange = Math.max(0, track.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: start + scrollRange * (cardIndex / cards.length) + 8,
      behavior: 'smooth',
    });
  }, [cards.length]);

  const handleStageKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(target.tagName)) return;
    if (!kinetic.isPinned || isReducedMotion) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      goToCard(activeIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      goToCard(activeIndex - 1);
    }
  };

  if (cards.length === 0) return null;

  return (
    <section
      ref={trackRef}
      className="sf-pinned-track relative"
      aria-label="Featured campus roles"
      style={{
        height: `${(cards.length + 1) * 100}vh`,
        '--deck-count': cards.length,
        '--deck-mobile-height': `${cards.length * 75}vh`,
        '--deck-mobile-height-svh': `${cards.length * 75}svh`,
      } as CSSProperties}
    >
      <a
        href="#opportunities"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-20 focus:z-[60] focus:rounded-xl focus:bg-blue-600 focus:px-4 focus:py-3 focus:text-white"
      >
        Skip featured roles and browse all opportunities
      </a>

      <div
        ref={stageRef}
        data-pinned="false"
        role="region"
        aria-label="Featured roles. Use Arrow Up and Arrow Down while this stage is focused to change cards."
        tabIndex={0}
        onKeyDown={handleStageKeyDown}
        data-reduced-motion={isReducedMotion}
        className="sf-pinned-stage sticky top-0 z-10 h-screen w-full overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300 focus-visible:outline-offset-[-4px]"
      >
        <IglooShardsBackground className="absolute inset-0 z-0" showGrid={false} />
        <div className="sf-pinned-vignette pointer-events-none absolute inset-0 z-[1]" aria-hidden="true" />

        <div ref={stageContentRef} className="sf-pinned-content relative z-[2] mx-auto flex h-[calc(100%_-_4rem)] max-w-[1440px] flex-col items-center justify-center gap-4 px-5 pb-8 pt-24 sm:px-8 md:flex-row md:gap-8 lg:gap-12 lg:px-12">
          <aside className="sf-pinned-rail hidden w-48 shrink-0 self-center md:block" aria-label="Featured role progress">
            <div className="mb-6">
              <p className="text-sm font-semibold text-slate-300">Featured roles</p>
              <p ref={(node) => { progressSummaryRefs.current[0] = node; }} data-deck-progress className="mt-1 font-mono text-xs tabular-nums text-sky-300">
                {String(activeIndex + 1).padStart(2, '0')} / {String(cards.length).padStart(2, '0')}
              </p>
            </div>
            <div className="relative pl-5">
              <div className="sf-pinned-rail-track absolute bottom-2 left-0 top-2 w-px" aria-hidden="true">
                <div ref={progressFillRef} className="sf-pinned-rail-fill h-full w-full origin-top" />
              </div>
              <ol className="space-y-2">
                {cards.map(({ project, role }, index) => (
                  <li key={role.id}>
                    <button
                      type="button"
                      aria-current={index === activeIndex ? 'step' : undefined}
                      aria-label={`Go to role ${index + 1}: ${role.role_title} at ${project.title}`}
                      onClick={() => goToCard(index)}
                      className={`sf-pinned-rail-step group w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300 ${index === activeIndex ? 'is-active' : ''}`}
                    >
                      <span className="block text-xs font-semibold text-slate-500 group-hover:text-slate-300">{String(index + 1).padStart(2, '0')}</span>
                      <span className="mt-0.5 block truncate font-semibold text-slate-300 group-hover:text-white">{role.role_title}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
            <p className="mt-6 flex items-center gap-2 text-xs text-slate-500">
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" /> Scroll to explore
            </p>
          </aside>

          <div className="sf-pinned-mobile-rail flex shrink-0 flex-col gap-2 md:hidden">
            <p ref={(node) => { progressSummaryRefs.current[1] = node; }} data-deck-progress className="font-mono text-xs tabular-nums text-sky-300">
              {String(activeIndex + 1).padStart(2, '0')} / {String(cards.length).padStart(2, '0')}
            </p>
            <p className="max-w-[80vw] truncate text-sm font-semibold text-slate-100" aria-live="polite">
              {cards[activeIndex]?.role.role_title ?? cards[0].role.role_title}
            </p>
            <div className="flex gap-1.5" role="group" aria-label="Choose featured role">
              {cards.map(({ role }, index) => (
                <button
                  key={role.id}
                  type="button"
                  aria-current={index === activeIndex ? 'step' : undefined}
                  aria-label={`Go to featured role ${index + 1}: ${role.role_title}`}
                  onClick={() => goToCard(index)}
                  className={`sf-pinned-mobile-step focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300 focus-visible:outline-offset-1 ${index === activeIndex ? 'is-active' : ''}`}
                />
              ))}
            </div>
          </div>

          <div className="sf-pinned-card-stage relative min-w-0 flex-1" aria-live="off">
            <div className="sf-pinned-card-glow pointer-events-none absolute -inset-8 rounded-[36px]" aria-hidden="true" />
            <div className="sf-pinned-cards relative mx-auto w-full max-w-[900px]">
              {cards.map(({ project, role }, index) => {
                const university = project.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
                const match = skillMatches[index];
                const hasProfileSkills = Boolean(profile?.skill_tags?.length);
                const isActive = index === activeIndex;

                return (
                  <article
                    key={role.id}
                    ref={(node) => { cardRefs.current[index] = node; }}
                    className="sf-pinned-card absolute inset-0 flex flex-col overflow-hidden rounded-[26px] border border-sky-300/15 bg-[#0d1628]/95 p-4 shadow-[0_28px_80px_rgba(0,0,0,0.42)] sm:rounded-[30px] sm:p-6 lg:p-8"
                    style={{ zIndex: cards.length - index, transform: 'translate3d(0,0,0)' }}
                    aria-labelledby={`pinned-role-${role.id}`}
                    aria-hidden={!isReducedMotion && !isActive}
                    inert={!isReducedMotion && !isActive}
                    onPointerMove={(event) => {
                      if (event.pointerType !== 'mouse') return;
                      const rect = event.currentTarget.getBoundingClientRect();
                      event.currentTarget.style.setProperty('--glare-x', `${event.clientX - rect.left}px`);
                      event.currentTarget.style.setProperty('--glare-y', `${event.clientY - rect.top}px`);
                    }}
                  >
                    <div className="sf-pinned-card-glare pointer-events-none absolute inset-0" aria-hidden="true" />
                    <div className="sf-pinned-card-inner relative z-[1] flex min-h-0 flex-1 flex-col">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/20 bg-sky-400/10 px-3 py-1.5 text-xs font-semibold text-sky-100">
                            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                            {university?.short_name ?? 'Campus'}
                          </span>
                          <span className="truncate rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300">
                            {project.is_cross_campus ? 'Cross-campus' : project.category}
                          </span>
                        </div>
                        <div
                          key={`${role.id}-${activeIndex}`}
                          className={`sf-pinned-match inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 ${isActive ? 'sf-match-snap' : ''}`}
                          aria-label={hasProfileSkills ? `${match.scorePercentage}% skill match` : 'Add skills to your profile for a personalized match'}
                        >
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="text-sm font-bold tabular-nums">{match.scorePercentage}%</span>
                          <span className="hidden text-xs font-semibold sm:inline">match</span>
                        </div>
                      </div>

                      <div className="sf-pinned-card-body mt-4 min-h-0 flex-1 sm:mt-5">
                        <h2 id={`pinned-role-${role.id}`} className="mt-1.5 max-w-3xl text-[clamp(1.5rem,3.6vw,2.875rem)] font-extrabold leading-[1.04] tracking-[-0.03em] text-white">
                          {role.role_title}
                        </h2>
                        <p className="mt-1.5 text-sm font-semibold text-sky-100">For {project.title}</p>
                        <p className="mt-2 line-clamp-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:mt-3 sm:text-base">
                          {project.description}
                        </p>

                        <div className="mt-4 sm:mt-5">
                          <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-400">Skills this team needs</h3>
                          {role.required_skills.length > 0 ? (
                            <ul className="mt-2.5 flex flex-wrap gap-2" aria-label="Required skills">
                              {role.required_skills.slice(0, 5).map((skill) => (
                                <li key={skill} className={`sf-pinned-skill ${match.matchedSkills.includes(skill) ? 'is-matched' : ''}`}>
                                  {skill}
                                </li>
                              ))}
                              {role.required_skills.length > 5 && (
                                <li className="sf-pinned-skill">+{role.required_skills.length - 5} more</li>
                              )}
                            </ul>
                          ) : (
                            <p className="mt-2.5 text-sm text-slate-300">Open to all skill backgrounds</p>
                          )}
                          {!hasProfileSkills && role.required_skills.length > 0 && (
                            <p className="mt-2 text-xs text-slate-400">Add your skills to your profile for a personalized match.</p>
                          )}
                        </div>
                      </div>

                      <div className="sf-pinned-card-footer mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 sm:mt-4 sm:pt-4">
                        <p className="text-xs text-slate-400">{university?.city ?? 'Indonesia'}{role.open_slots ? ` · ${role.open_slots} ${role.open_slots === 1 ? 'spot' : 'spots'}` : ''}</p>
                        <div className="flex flex-wrap items-center gap-3">
                          <Link
                            href={`/projects/${project.id}`}
                            tabIndex={!isReducedMotion && !isActive ? -1 : undefined}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-300 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"
                          >
                            Project details <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                          <MagneticButton
                            type="button"
                            strength={12}
                            disabled={!isReducedMotion && !isActive}
                            onClick={() => setSelectedRole({ project, role })}
                            className="sf-button-primary min-h-11 gap-2 rounded-xl px-5 py-2.5 text-sm font-bold disabled:pointer-events-none disabled:opacity-0"
                            aria-label={`Apply for ${role.role_title} on ${project.title}`}
                          >
                            Apply for this role <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </MagneticButton>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="sf-pinned-key-hint hidden shrink-0 flex-col gap-2 text-xs text-slate-500 lg:flex" aria-hidden="true">
            <span className="inline-flex items-center gap-1"><ArrowUp className="h-3.5 w-3.5" /> Previous</span>
            <span className="inline-flex items-center gap-1"><ArrowDown className="h-3.5 w-3.5" /> Next</span>
          </div>
        </div>

        <div ref={hudRef} className="sf-pinned-hud pointer-events-none absolute bottom-16 right-5 z-[3] hidden items-center gap-3 rounded-full border border-sky-300/15 bg-slate-950/80 px-3 py-2.5 text-xs backdrop-blur-md md:flex" aria-hidden={!isPinned}>
          <span className="flex items-center gap-2 text-sky-200"><Activity className="h-3.5 w-3.5" aria-hidden="true" /><span ref={velocityRef}>0.00 px/ms</span></span>
          <span className="h-4 w-px bg-white/10" aria-hidden="true" />
          <span className="flex items-center gap-2 text-indigo-200"><Gauge className="h-3.5 w-3.5" aria-hidden="true" /><span>Depth</span><span ref={depthRef} className="tabular-nums">0 px</span></span>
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
