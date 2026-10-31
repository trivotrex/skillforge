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
import { Calendar, ChevronRight, Clock, Users } from 'lucide-react';

interface ProjectCardProps {
  project: ProjectWithRoles;
  /** Skills used for scoring. Defaults to the signed-in profile's skills. */
  matchSkills?: string[];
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

  const formattedDate = new Date(project.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  const deadline = project.application_deadline
    ? new Date(project.application_deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : null;
  const university = project.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
  const campusLabel = [university?.short_name, project.is_cross_campus ? 'Cross-campus' : null]
    .filter(Boolean)
    .join(' · ') || 'Campus';

  return (
    <Link
      href={`/projects/${project.id}`}
      aria-label={`View project: ${project.title}`}
      className="sf-surface sf-interactive-card group block h-full overflow-hidden rounded-2xl text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-sf-accent"
    >
      <article className="flex h-full flex-col">
        <ProjectCover seed={project.cover_seed || project.id} className="h-24" />

        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="rounded-lg border border-[#24375b] bg-[#16223e] px-2.5 py-1 text-[11px] font-bold text-slate-200">
                {campusLabel}
              </span>
              {!isProjectOpen && <StatusBadge status="Closed" size="sm" showDot={false} />}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <span className="font-medium text-slate-300">{project.category}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                <span>{formattedDate}</span>
              </span>
            </div>
          </div>

          <h3 className="line-clamp-2 text-lg font-bold text-white transition-colors group-hover:text-sf-accent-soft">
            {project.title}
          </h3>

          <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
            {project.creator?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={project.creator.avatar_url}
                alt=""
                loading="lazy"
                className="h-6 w-6 shrink-0 rounded-full border border-sf-border object-cover"
              />
            ) : (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-sf-border bg-[#16223e] text-[10px] font-bold text-slate-300">
                {project.creator?.full_name?.charAt(0) ?? '?'}
              </span>
            )}
            <span>
              By <strong className="font-medium text-slate-300">{project.creator?.full_name || 'Campus Student'}</strong>
            </span>
            {project.creator?.major && (
              <>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>{project.creator.major}</span>
              </>
            )}
          </div>

          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-300">
            {project.description}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sf-border pt-3 text-xs">
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="font-normal">Role fit:</span>
              <span className="font-medium text-slate-200">{bestMatchRole?.role_title ?? 'Multiple roles'}</span>
            </span>
            {hasMatchContext && bestMatchRole ? (
              <SmartMatchBadge
                userSkills={userSkills}
                requiredSkills={bestMatchRole.required_skills}
                compact
              />
            ) : (
              <span className="rounded-full border border-sf-border bg-white/[0.03] px-2.5 py-0.5 text-[11px] font-medium text-slate-400">
                Set skills to see match
              </span>
            )}
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
            <div>
              <dt className="flex items-center gap-1.5 text-slate-500">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> Apply by
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-200">{deadline ?? 'Rolling'}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-slate-500">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Commitment
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-200">{project.time_commitment ?? 'Flexible'}</dd>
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

          <div className="mt-4 border-t border-sf-border pt-4">
            <div className="mb-1 flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-slate-300">Positions</span>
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

            <div
              className="sf-fade-x -mx-1 flex cursor-grab snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-1 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                    className="min-w-[176px] shrink-0 snap-start rounded-xl border border-sf-border bg-[#0c1427] px-3 py-2"
                  >
                    <p className="text-xs font-semibold text-white">{role.role_title}</p>
                    {role.required_skills.length > 0 && (
                      <p className="mt-1 truncate text-[11px] text-slate-400">{role.required_skills.join(' · ')}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-sf-border px-5 py-3 sm:px-6">
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-sf-accent transition-colors group-hover:text-sf-accent-soft">
            View project
            <ChevronRight className="sf-card-arrow h-4 w-4 transition-transform duration-200" aria-hidden="true" />
          </span>
        </div>
      </article>
    </Link>
  );
}
