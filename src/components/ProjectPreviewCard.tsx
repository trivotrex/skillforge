'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { ProjectCover } from '@/components/ProjectCover';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { ProProjectPill } from '@/components/subscription/ProProjectPill';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import type { ProjectWithRoles } from '@/types/database';

interface ProjectPreviewCardProps {
  project: ProjectWithRoles;
  matchSkills: string[];
}

export function ProjectPreviewCard({ project, matchSkills }: ProjectPreviewCardProps) {
  const university =
    project.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
  const openRoles = project.status === 'Open' ? project.roles.filter((role) => role.status === 'Open') : [];
  const bestMatch = Math.max(
    0,
    ...openRoles.map(
      (role) => calculateSkillMatch(matchSkills, role.required_skills).scorePercentage
    )
  );

  return (
    <SpotlightCard className="flex h-full flex-col overflow-hidden rounded-2xl border border-sf-border bg-sf-surface sf-card-hover">
      <ProjectCover seed={project.cover_seed || project.id} alt={project.title} className="h-20" />
      <div className="flex flex-1 flex-col p-5">
        {isProjectPro(project) && (
          <div className="mb-2">
            <ProProjectPill compact />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-sf-muted">
          <span className="rounded-md border border-sf-border bg-sf-inset px-2 py-0.5">
            {university?.short_name ?? 'Campus'}
          </span>
          <span>{project.category}</span>
        </div>

        <Link
          href={`/projects/${project.id}`}
          className="mt-2 line-clamp-2 text-base font-bold leading-snug text-sf-foreground transition-colors hover:text-sf-action"
        >
          {project.title}
        </Link>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-sf-muted">
          {project.description}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-[11px]">
          <span className="font-medium text-sf-quiet">
            {openRoles.length} open role{openRoles.length === 1 ? '' : 's'}
          </span>
          {matchSkills.length > 0 && openRoles.length > 0 && (
            <span className="font-mono font-bold tabular-nums text-sf-emerald-soft">
              {bestMatch}% fit
            </span>
          )}
        </div>

        <Link
          href={`/projects/${project.id}`}
          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-sf-action"
        >
          View project
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </SpotlightCard>
  );
}
