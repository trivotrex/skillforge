'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ProjectWithRoles } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { SmartMatchBadge } from './SmartMatchBadge';
import { StatusBadge } from './ui/StatusBadge';
import { ProjectCover } from './ProjectCover';
import { SpotlightCard } from './react-bits/SpotlightCard';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { ArrowLeft, ArrowRight, ChevronRight, Clock } from 'lucide-react';

interface ProjectCardProps {
  project: ProjectWithRoles;
  /** Skills used for scoring. Defaults to the signed-in profile's skills. */
  matchSkills?: string[];
}

// Captured once per client load so render stays pure; cards are client-fetched.
const PAGE_NOW = Date.now();

function formatPosted(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function deadlineBadge(value?: string): { label: string; urgent: boolean } | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const days = Math.ceil((date.getTime() - PAGE_NOW) / 86_400_000);
  if (days < 0) return null;
  if (days <= 7) return { label: `Closes in ${days}d`, urgent: true };
  return { label: `Closes ${formatPosted(value)}`, urgent: false };
}

/** Category tints: amber hackathons, emerald startups, lavender clubs, cyan research. */
function categoryTint(category: string): string {
  switch (category) {
    case 'Hackathon Team':
    case 'Campus Event':
      return 'border-sf-gold/40 bg-sf-gold/10 text-sf-gold';
    case 'Campus Startup':
      return 'border-sf-emerald/40 bg-sf-emerald/10 text-sf-emerald-soft';
    case 'Club/UKM':
      return 'border-sf-lavender/40 bg-sf-lavender/10 text-sf-lavender';
    default:
      return 'border-sf-cyan/40 bg-sf-cyan/10 text-sf-cyan';
  }
}

export function ProjectCard({ project, matchSkills }: ProjectCardProps) {
  const { profile } = useAuth();
  const { reduced } = useMotionPreference();
  const userSkills = matchSkills ?? profile?.skill_tags ?? [];
  const hasMatchContext = userSkills.length > 0;
  const isProjectOpen = project.status === 'Open';
  const proProject = isProjectPro(project);
  const openRoles = isProjectOpen ? project.roles.filter((role) => role.status === 'Open') : [];

  const scrollRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, startX: 0, startScroll: 0, moved: 0 });
  const suppressClickRef = useRef(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [expandedRoleId, setExpandedRoleId] = useState<string | null>(null);

  const matchableRoles = openRoles.filter((role) => role.required_skills.length > 0);
  let bestMatchRole: (typeof matchableRoles)[number] | undefined;
  let bestMatchScore = -1;

  if (hasMatchContext) {
    for (const role of matchableRoles) {
      const score = calculateSkillMatch(userSkills, role.required_skills).scorePercentage;
      if (score > bestMatchScore) {
        bestMatchRole = role;
        bestMatchScore = score;
      }
    }
  }

  const deadline = deadlineBadge(project.application_deadline);
  const university = project.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
  const campusLabel = [university?.short_name, project.is_cross_campus ? 'Cross-campus' : null]
    .filter(Boolean)
    .join(' · ') || 'Campus';
  const posted = formatPosted(project.created_at);

  const updateScrollButtons = useCallback(() => {
    const element = scrollRef.current;
    if (!element) return;
    setCanScrollLeft(element.scrollLeft > 2);
    setCanScrollRight(element.scrollLeft + element.clientWidth < element.scrollWidth - 2);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    const element = scrollRef.current;
    if (!element) return;
    const onResize = () => updateScrollButtons();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [updateScrollButtons, openRoles.length]);

  const scrollByCard = useCallback(
    (direction: 1 | -1) => {
      const element = scrollRef.current;
      if (!element) return;
      const chip = element.querySelector<HTMLElement>('[data-role-chip]');
      const step = chip ? chip.offsetWidth + 10 : element.clientWidth * 0.8;
      element.scrollBy({ left: step * direction, behavior: reduced ? 'auto' : 'smooth' });
    },
    [reduced]
  );

  return (
    <SpotlightCard
      className={`group flex h-full flex-col overflow-hidden rounded-2xl border bg-sf-surface sf-card-hover ${
        proProject
          ? 'border-sf-gold/60 shadow-[0_0_30px_-8px_rgba(245,158,11,0.35)]'
          : 'border-sf-border'
      }`}
      aria-label={project.title}
    >
      <ProjectCover seed={project.cover_seed || project.id} alt={project.title} className="h-24" />

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {proProject && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-sf-gold/55 bg-sf-gold/15 px-2.5 py-1 text-[10px] font-bold text-sf-gold shadow-[0_0_20px_-10px_rgba(245,158,11,0.85)]">
              ⚡ Highlighted Pro Project
            </span>
            <span className="text-[10px] font-medium text-sf-muted">Priority campus placement</span>
          </div>
        )}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11px] font-bold text-slate-200">
              {campusLabel}
            </span>
            {!isProjectOpen && <StatusBadge status="Closed" size="sm" showDot={false} />}
            {deadline?.urgent && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-sf-gold/35 bg-sf-gold/10 px-2 py-1 font-mono text-[11px] font-bold tabular-nums text-sf-gold">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {deadline.label}
              </span>
            )}
          </div>
          <span className={`rounded-lg border px-2 py-1 text-[11px] font-bold ${categoryTint(project.category)}`}>
            {project.category}
          </span>
        </div>

        <Link
          href={`/projects/${project.id}`}
          title={project.title}
          className="line-clamp-2 text-lg font-bold text-white transition-colors hover:text-sky-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent"
        >
          {project.title}
        </Link>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          {project.creator?.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={project.creator.avatar_url}
              alt=""
              loading="lazy"
              className="h-6 w-6 shrink-0 rounded-full border border-white/[0.1] object-cover"
            />
          ) : (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.04] text-[10px] font-bold text-slate-300">
              {project.creator?.full_name?.charAt(0) ?? '?'}
            </span>
          )}
          <span>
            By <strong className="font-medium text-slate-300">{project.creator?.full_name || 'Campus Student'}</strong>
          </span>
          {posted && (
            <>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span>Posted {posted}</span>
            </>
          )}
        </div>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-300">
          {project.description}
        </p>

        {hasMatchContext && bestMatchRole && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3 text-xs">
            <span className="flex min-w-0 items-center gap-1.5 text-slate-400">
              <span className="font-normal">Role fit:</span>
              <span className="truncate font-medium text-slate-200" title={bestMatchRole.role_title}>
                {bestMatchRole.role_title}
              </span>
            </span>
            <SmartMatchBadge userSkills={userSkills} requiredSkills={bestMatchRole.required_skills} compact />
          </div>
        )}

        <div className="mt-4 border-t border-white/[0.08] pt-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-300">
              {openRoles.length === 0
                ? 'No open roles'
                : `${openRoles.length} open role${openRoles.length === 1 ? '' : 's'}`}
            </span>
            {openRoles.length > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollByCard(-1)}
                  disabled={!canScrollLeft}
                  aria-label="Scroll roles left"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.12] bg-white/5 text-slate-300 transition-[background-color,color,transform] duration-200 hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent active:scale-[0.97] disabled:opacity-40 disabled:hover:bg-white/5"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollByCard(1)}
                  disabled={!canScrollRight}
                  aria-label="Scroll roles right"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.12] bg-white/5 text-slate-300 transition-[background-color,color,transform] duration-200 hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent active:scale-[0.97] disabled:opacity-40 disabled:hover:bg-white/5"
                >
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div className="relative">
            <div
              ref={scrollRef}
              role="group"
              aria-label={`Open roles for ${project.title}`}
              tabIndex={openRoles.length > 1 ? 0 : -1}
              onScroll={updateScrollButtons}
              onKeyDown={(event) => {
                if (event.key === 'ArrowRight') {
                  event.preventDefault();
                  scrollByCard(1);
                } else if (event.key === 'ArrowLeft') {
                  event.preventDefault();
                  scrollByCard(-1);
                } else if (event.key === 'Home') {
                  event.preventDefault();
                  scrollRef.current?.scrollTo({ left: 0, behavior: reduced ? 'auto' : 'smooth' });
                } else if (event.key === 'End') {
                  event.preventDefault();
                  scrollRef.current?.scrollTo({
                    left: scrollRef.current.scrollWidth,
                    behavior: reduced ? 'auto' : 'smooth',
                  });
                }
              }}
              onPointerDown={(event) => {
                if (event.pointerType !== 'mouse' || event.button !== 0) return;
                dragRef.current = {
                  active: true,
                  startX: event.clientX,
                  startScroll: event.currentTarget.scrollLeft,
                  moved: 0,
                };
                suppressClickRef.current = false;
              }}
              onPointerMove={(event) => {
                const drag = dragRef.current;
                if (!drag.active) return;
                const delta = event.clientX - drag.startX;
                drag.moved = Math.max(drag.moved, Math.abs(delta));
                if (drag.moved > 6) suppressClickRef.current = true;
                event.currentTarget.scrollLeft = drag.startScroll - delta;
              }}
              onPointerUp={() => {
                dragRef.current.active = false;
              }}
              onPointerCancel={() => {
                dragRef.current.active = false;
              }}
              onClickCapture={(event) => {
                if (suppressClickRef.current) {
                  event.preventDefault();
                  event.stopPropagation();
                  suppressClickRef.current = false;
                }
              }}
              className="sf-fade-right sf-snap-x -mx-1 flex cursor-grab items-start gap-2.5 overflow-x-auto px-1 pb-1.5 select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {openRoles.length === 0 ? (
                <p className="py-1 text-xs text-slate-400">Check the detail page for future openings.</p>
              ) : (
                openRoles.map((role) => {
                  const expanded = expandedRoleId === role.id;
                  const shownSkills = expanded ? role.required_skills : role.required_skills.slice(0, 3);
                  const roleMatch =
                    hasMatchContext && role.required_skills.length > 0
                      ? calculateSkillMatch(userSkills, role.required_skills)
                      : null;
                  return (
                    <div
                      key={role.id}
                      data-role-chip
                      className="w-[220px] shrink-0 snap-start rounded-xl border border-white/[0.1] bg-[#0c1427] p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className="truncate text-xs font-semibold text-white"
                          title={role.role_title}
                          aria-label={role.role_title}
                        >
                          {role.role_title}
                        </p>
                        {roleMatch && (
                          <span
                            className="shrink-0 rounded-md border border-sf-emerald/30 bg-sf-emerald/10 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-sf-emerald-soft"
                            title={`${roleMatch.scorePercentage}% skill fit`}
                          >
                            {roleMatch.scorePercentage}%
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {shownSkills.map((skill) => (
                          <span
                            key={skill}
                            title={skill}
                            className="max-w-full truncate rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-300"
                          >
                            {skill}
                          </span>
                        ))}
                        {role.required_skills.length > 3 && (
                          <button
                            type="button"
                            aria-expanded={expanded}
                            onClick={() => setExpandedRoleId(expanded ? null : role.id)}
                            className="rounded-md border border-white/[0.08] bg-white/[0.02] px-1.5 py-0.5 text-[10px] font-semibold text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sf-accent"
                          >
                            {expanded ? 'Show less' : `+${role.required_skills.length - 3} more`}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end border-t border-white/[0.08] px-5 py-3 sm:px-6">
        <Link
          href={`/projects/${project.id}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-sf-accent transition-colors hover:text-sf-accent-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent"
        >
          View project
          <ChevronRight className="h-4 w-4 transition-transform duration-200" aria-hidden="true" />
        </Link>
      </div>
    </SpotlightCard>
  );
}
