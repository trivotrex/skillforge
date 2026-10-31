'use client';

import React from 'react';
import Link from 'next/link';
import { ProjectWithRoles } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { SmartMatchBadge } from './SmartMatchBadge';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { Calendar, ChevronRight } from 'lucide-react';

interface ProjectCardProps {
  project: ProjectWithRoles;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const { profile } = useAuth();
  const userSkills = profile?.skill_tags || [];
  const isProjectOpen = project.status === 'Open';
  const openRoles = isProjectOpen ? project.roles.filter((role) => role.status === 'Open') : [];
  const filledRoles = project.roles.length - openRoles.length;

  const matchableRoles = openRoles.filter((role) => role.required_skills.length > 0);
  let bestMatchRole: (typeof matchableRoles)[number] | undefined;
  let bestMatchScore = -1;

  if (userSkills.length > 0) {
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
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="sf-chip rounded-lg px-2 py-1 text-[11px]">{campusLabel}</span>
            {!isProjectOpen && (
              <span className="rounded-lg bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-400 border border-slate-700">
                Closed
              </span>
            )}
          </div>
          <span className="flex items-center gap-1.5">
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {formattedDate}
          </span>
        </div>

        <h3 className="line-clamp-1 text-lg font-bold text-white transition-colors group-hover:text-sf-accent-soft sm:text-xl">
          {project.title}
        </h3>

        <p className="mt-1.5 text-xs text-slate-400">
          By {project.creator?.full_name || 'Campus Student'}
          {project.creator?.major ? ` · ${project.creator.major}` : ''}
        </p>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-300">
          {project.description}
        </p>

        {bestMatchRole && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sf-border pt-3 text-xs">
            <span className="text-slate-400">Closest skill overlap · {bestMatchRole.role_title}</span>
            <SmartMatchBadge
              userSkills={userSkills}
              requiredSkills={bestMatchRole.required_skills}
              compact
            />
          </div>
        )}

        <div className="mt-4 border-t border-sf-border pt-4">
          <div className="mb-1 flex items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-slate-300">Roles</span>
            <span className="text-slate-400">
              {!isProjectOpen
                ? 'Project Closed'
                : `${openRoles.length} open${filledRoles > 0 ? ` · ${filledRoles} filled` : ''}`}
            </span>
          </div>

          <div className="divide-y divide-sf-border">
            {openRoles.slice(0, 3).map((role) => (
              <div key={role.id} className="py-2.5 first:pt-2 text-xs">
                <span className="font-semibold text-white">{role.role_title}</span>
                {role.required_skills.length > 0 && (
                  <p className="mt-1 text-slate-400">{role.required_skills.join(' · ')}</p>
                )}
              </div>
            ))}
            {openRoles.length === 0 && (
              <p className="py-2.5 text-xs text-slate-400">No open roles right now.</p>
            )}
            {openRoles.length > 3 && (
              <p className="pt-2.5 text-xs text-slate-400">
                +{openRoles.length - 3} more open role{openRoles.length - 3 === 1 ? '' : 's'}
              </p>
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
