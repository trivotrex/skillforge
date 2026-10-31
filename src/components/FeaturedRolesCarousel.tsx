'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Clock,
  GraduationCap,
  Pause,
  Play,
  Users,
} from 'lucide-react';
import { RoleApplyModal } from '@/components/RoleApplyModal';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import type { ProjectWithRoles, RoleNeeded } from '@/types/database';

export interface FeaturedRoleCard {
  project: ProjectWithRoles;
  role: RoleNeeded;
}

interface FeaturedRolesCarouselProps {
  cards: FeaturedRoleCard[];
  /** Skills available for match scoring (profile or hero-quiz selection). */
  matchSkills: string[];
  onApplied?: () => void;
}

const AUTOPLAY_MS = 7000;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function FeaturedRolesCarousel({ cards, matchSkills, onApplied }: FeaturedRolesCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState(false);
  const [selectedRole, setSelectedRole] = useState<{ project: ProjectWithRoles; role: RoleNeeded } | null>(null);
  const activeIndexRef = useRef(0);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReduced(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  const matches = useMemo(
    () =>
      cards.map(({ role }) =>
        calculateSkillMatch(matchSkills, role.required_skills)
      ),
    [cards, matchSkills]
  );

  const hasMatchContext = matchSkills.length > 0;
  const autoplayActive = !isUserPaused && !isInteracting && !prefersReduced && !selectedRole && cards.length > 1;

  const goTo = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track) return;
      const target = clamp(index, 0, cards.length - 1);
      track.scrollTo({
        left: target * track.clientWidth,
        behavior: prefersReduced ? 'auto' : 'smooth',
      });
    },
    [cards.length, prefersReduced]
  );

  useEffect(() => {
    if (!autoplayActive) return;
    const timer = window.setInterval(() => {
      const next = (activeIndexRef.current + 1) % cards.length;
      goTo(next);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [autoplayActive, cards.length, goTo]);

  const handleScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const next = clamp(Math.round(track.scrollLeft / track.clientWidth), 0, cards.length - 1);
    if (next !== activeIndexRef.current) setActiveIndex(next);
  }, [cards.length]);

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

  const scrollToBoard = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const board = document.getElementById('opportunities-board');
    if (!board) return;
    event.preventDefault();
    board.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  };

  if (cards.length === 0) return null;

  return (
    <section
      id="featured-roles"
      aria-labelledby="featured-roles-heading"
      aria-roledescription="carousel"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsInteracting(true)}
      onMouseLeave={() => setIsInteracting(false)}
      onFocus={() => setIsInteracting(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsInteracting(false);
      }}
      className="container mx-auto max-w-6xl scroll-mt-24 px-4 py-12"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="featured-roles-heading" className="text-xl font-bold text-white sm:text-2xl">
            Featured roles this week
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Hand-picked open roles across verified campus teams.
          </p>
        </div>
        <a href="#opportunities-board" onClick={scrollToBoard} className="sf-btn-secondary text-xs">
          Skip to all opportunities
          <ArrowDown className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)] lg:gap-10">
        {/* Left-hand selector list — full titles, never truncated */}
        <ol className="hidden lg:block" aria-label="Featured roles">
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
                  <span className={`mt-0.5 font-mono text-xs tabular-nums ${isActive ? 'text-sky-300' : 'text-slate-500'}`}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-snug">{role.role_title}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-slate-500">{project.title}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="min-w-0">
          <div
            ref={trackRef}
            onScroll={handleScroll}
            className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-live="polite"
          >
            {cards.map(({ project, role }, index) => {
              const university =
                project.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
              const match = matches[index];
              const isActive = index === activeIndex;

              return (
                <article
                  key={role.id}
                  aria-roledescription="slide"
                  aria-label={`${index + 1} of ${cards.length}: ${role.role_title}`}
                  className="w-full shrink-0 snap-start px-0.5 sm:px-1"
                >
                  <div className="flex h-full flex-col rounded-2xl border border-sf-border bg-sf-surface p-6 sm:p-7">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-800/60 bg-sky-950/60 px-2.5 py-1 text-xs font-semibold text-sky-200">
                        <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                        {university?.short_name ?? 'Campus'}
                      </span>
                      <span className="rounded-full border border-sf-border bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-slate-300">
                        {project.is_cross_campus ? 'Cross-campus' : project.category}
                      </span>

                      {hasMatchContext ? (
                        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
                          {isActive ? <span className="sf-match-snap">{match.scorePercentage}% match</span> : <span>{match.scorePercentage}% match</span>}
                        </span>
                      ) : (
                        <span className="ml-auto rounded-full border border-sf-border bg-white/[0.03] px-3 py-1 text-xs font-medium text-slate-400">
                          Set skills to see match
                        </span>
                      )}
                    </div>

                    <h3 className="mt-5 text-2xl font-extrabold leading-tight tracking-[-0.02em] text-white sm:text-[1.75rem]">
                      {role.role_title}
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-slate-300">{project.title}</p>
                    <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-300">
                      {project.description}
                    </p>

                    <div className="mt-5">
                      <h4 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
                        Skills this team needs
                      </h4>
                      {role.required_skills.length > 0 ? (
                        <ul className="mt-2.5 flex flex-wrap gap-2" aria-label="Required skills">
                          {role.required_skills.slice(0, 6).map((skill) => (
                            <li
                              key={skill}
                              className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                                hasMatchContext && match.matchedSkills.includes(skill)
                                  ? 'border-sky-500/30 bg-sky-500/10 text-sky-200'
                                  : 'border-sf-border bg-white/[0.03] text-slate-300'
                              }`}
                            >
                              {skill}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2.5 text-sm text-slate-400">Open to all skill backgrounds</p>
                      )}
                    </div>

                    <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-sf-border pt-4 text-xs sm:grid-cols-3">
                      <div>
                        <dt className="flex items-center gap-1.5 text-slate-500">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> Apply by
                        </dt>
                        <dd className="mt-0.5 font-semibold text-slate-200">
                          {formatDate(project.application_deadline) ?? 'Rolling'}
                        </dd>
                      </div>
                      <div>
                        <dt className="flex items-center gap-1.5 text-slate-500">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Commitment
                        </dt>
                        <dd className="mt-0.5 font-semibold text-slate-200">
                          {project.time_commitment ?? 'Flexible'}
                        </dd>
                      </div>
                      <div>
                        <dt className="flex items-center gap-1.5 text-slate-500">
                          <Users className="h-3.5 w-3.5" aria-hidden="true" /> Team
                        </dt>
                        <dd className="mt-0.5 font-semibold text-slate-200">
                          {project.team_size ? `${project.team_size} students` : 'Small team'}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                      <Link
                        href={`/projects/${project.id}`}
                        className="sf-link-inline text-sm"
                      >
                        Project details
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setSelectedRole({ project, role })}
                        className="sf-btn-primary text-sm"
                      >
                        Apply for this role
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Controls: arrows, dots, autoplay progress + pause/play */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2" role="group" aria-label="Carousel controls">
              <button
                type="button"
                onClick={() => goTo(activeIndex - 1)}
                disabled={activeIndex === 0}
                aria-label="Previous featured role"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sf-border bg-white/[0.03] text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-40 disabled:hover:bg-white/[0.03]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => goTo(activeIndex + 1)}
                disabled={activeIndex === cards.length - 1}
                aria-label="Next featured role"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sf-border bg-white/[0.03] text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-40 disabled:hover:bg-white/[0.03]"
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
                      className={`h-2 rounded-full transition-all ${
                        index === activeIndex ? 'w-6 bg-sky-400' : 'w-2 bg-slate-600 hover:bg-slate-500'
                      }`}
                    />
                  </li>
                ))}
              </ol>
            </div>

            {cards.length > 1 && (
              <div className="flex items-center gap-3">
                <div className="h-1 w-24 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                  <div
                    key={`${activeIndex}-${autoplayActive ? 'on' : 'off'}`}
                    className="sf-carousel-progress h-full bg-sky-400"
                    style={{ animationPlayState: autoplayActive ? 'running' : 'paused' }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setIsUserPaused((value) => !value)}
                  aria-pressed={isUserPaused}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-slate-400 transition-colors hover:text-white"
                >
                  {isUserPaused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
                  {isUserPaused ? 'Play' : 'Pause'}
                </button>
              </div>
            )}
          </div>

          {/* Mobile position hint (selector list is desktop-only) */}
          <p className="mt-3 text-xs text-slate-500 lg:hidden">
            {activeIndex + 1} of {cards.length} · swipe or use the arrows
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

function formatDate(value?: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
