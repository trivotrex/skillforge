'use client';

import React from 'react';
import Link from 'next/link';
import { ProjectWithRoles } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { SmartMatchBadge } from './SmartMatchBadge';
import { StatusBadge } from './ui/StatusBadge';
import { ProjectCover } from './ProjectCover';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { ArrowRight, ChevronRight, Clock } from 'lucide-react';

interface ProjectCardProps {
  project: ProjectWithRoles;
  /** Skills used for scoring. Defaults to the signed-in profile's skills. */
  matchSkills?: string[];
}

// Captured once per client load so render stays pure; cards are client-fetched.
const PAGE_NOW = Date.now();

function relativeDate(iso: string): string {
  const diff = PAGE_NOW - new Date(iso).getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return '1d ago';
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function ProjectCard({ project, matchSkills }: ProjectCardProps) {
  const { profile } = useAuth();
  const userSkills = matchSkills ?? profile?.skill_tags ?? [];
  const hasMatchContext = userSkills.length > 0;
  const isProjectOpen = project.status === 'Open';
  const openRoles = isProjectOpen ? project.roles.filter((role) => role.status === 'Open') : [];
  const filledRoles = project.roles.length - openRoles.length;

  const chipDrag = React.useRef({ active: false, startX: 0, startScroll: 0, moved: 0 });
  const chipSuppressClick = React.useRef(false);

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

  const daysUntilDeadline = project.application_deadline
    ? Math.ceil((new Date(project.application_deadline).getTime() - PAGE_NOW) / 86_400_000)
    : null;
  const isUrgent = daysUntilDeadline !== null && daysUntilDeadline >= 0 && daysUntilDeadline <= 7;

  const university = project.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
  const campusLabel = [university?.short_name, project.is_cross_campus ? 'Cross-campus' : null]
    .filter(Boolean)
    .join(' · ') || 'Campus';

  return (
    <Link
      href={`/projects/${project.id}`}
      aria-label={`View project: ${project.title}`}
      className="group block h-full overflow-hidden rounded-2xl border border-white/[0.1] bg-sf-surface text-left transition-all duration-200 hover:-translate-y-1.5 hover:scale-[1.01] hover:border-blue-400/55 hover:bg-slate-900/90 hover:shadow-[0_20px_40px_-15px_rgba(59,130,246,0.28)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-sf-accent active:scale-[0.99]"
    >
      <article className="flex h-full flex-col">
        <ProjectCover seed={project.cover_seed || project.id} className="h-24" />

        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11px] font-bold text-slate-200">
                {campusLabel}
              </span>
              {!isProjectOpen && <StatusBadge status="Closed" size="sm" showDot={false} />}
              {isUrgent && (
                <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[11px] font-bold text-amber-200">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  Closes in {daysUntilDeadline}d
                </span>
              )}
            </div>
            <span className="font-medium text-slate-300">{project.category}</span>
          </div>

          <h3 className="line-clamp-2 text-lg font-bold text-white transition-colors group-hover:text-sky-200">
            {project.title}
          </h3>

          <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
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
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{relativeDate(project.created_at)}</span>
          </div>

          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-300">
            {project.description}
          </p>

          {hasMatchContext && bestMatchRole && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3 text-xs">
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="font-normal">Role fit:</span>
                <span className="font-medium text-slate-200">{bestMatchRole.role_title}</span>
              </span>
              <SmartMatchBadge userSkills={userSkills} requiredSkills={bestMatchRole.required_skills} compact />
            </div>
          )}

          <div className="mt-4 border-t border-white/[0.08] pt-4">
            <div className="mb-2 flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-slate-300">Roles</span>
              <span className="flex items-center gap-1.5 text-slate-400">
                {!isProjectOpen ? (
                  <StatusBadge status="Closed" size="sm" />
                ) : (
                  <>
                    <span className="font-semibold text-white">{openRoles.length} open</span>
                    {(filledRoles > 0 || project.filled_roles_count) && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span>{filledRoles || project.filled_roles_count} filled</span>
                      </>
                    )}
                  </>
                )}
              </span>
            </div>

            <div className="relative">
              <div
                className="sf-fade-x -mx-1 flex cursor-grab snap-x snap-mandatory gap-2.5 overflow-x-auto px-1 pb-1.5 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                onPointerDown={(event) => {
                  if (event.pointerType !== 'mouse' || event.button !== 0) return;
                  chipDrag.current = {
                    active: true,
                    startX: event.clientX,
                    startScroll: event.currentTarget.scrollLeft,
                    moved: 0,
                  };
                  chipSuppressClick.current = false;
                }}
                onPointerMove={(event) => {
                  const drag = chipDrag.current;
                  if (!drag.active) return;
                  const delta = event.clientX - drag.startX;
                  drag.moved = Math.max(drag.moved, Math.abs(delta));
                  if (drag.moved > 6) chipSuppressClick.current = true;
                  event.currentTarget.scrollLeft = drag.startScroll - delta;
                }}
                onPointerUp={() => {
                  chipDrag.current.active = false;
                }}
                onPointerCancel={() => {
                  chipDrag.current.active = false;
                }}
                onClickCapture={(event) => {
                  if (chipSuppressClick.current) {
                    event.preventDefault();
                    event.stopPropagation();
                    chipSuppressClick.current = false;
                  }
                }}
              >
                {openRoles.length === 0 ? (
                  <p className="py-1 text-xs text-slate-400">No open roles right now.</p>
                ) : (
                  openRoles.map((role) => (
                    <div
                      key={role.id}
                      className="min-w-[190px] shrink-0 snap-start rounded-xl border border-white/[0.1] bg-[#0c1427] p-3"
                    >
                      <p className="line-clamp-1 text-xs font-semibold text-white">{role.role_title}</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {role.required_skills.slice(0, 3).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-300"
                          >
                            {skill}
                          </span>
                        ))}
                        {role.required_skills.length > 3 && (
                          <span
                            title={role.required_skills.slice(3).join(' · ')}
                            className="rounded-md border border-white/[0.08] bg-white/[0.02] px-1.5 py-0.5 text-[10px] font-semibold text-slate-400"
                          >
                            +{role.required_skills.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {openRoles.length >= 2 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 rounded-full border border-white/[0.12] bg-slate-950/80 px-2 py-1 text-[10px] font-semibold text-slate-300 backdrop-blur-md"
                >
                  <ArrowRight className="h-3 w-3" />
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-white/[0.08] px-5 py-3 sm:px-6">
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-sf-accent transition-colors group-hover:text-sf-accent-soft">
            View project
            <ChevronRight className="h-4 w-4 transition-transform duration-200" aria-hidden="true" />
          </span>
        </div>
      </article>
    </Link>
  );
}
