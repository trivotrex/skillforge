'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { ProjectWithRoles, RoleNeeded } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { RoleApplyModal } from './RoleApplyModal';
import { SpotlightCard } from './react-bits/SpotlightCard';
import { CategoryPill } from './ui/CategoryPill';
import { ProProjectPill } from './subscription/ProProjectPill';
import { TierBadge } from './subscription/TierBadge';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';

interface ProjectCardProps {
  project: ProjectWithRoles;
  matchSkills?: string[];
}

const PAGE_NOW = Date.now();

function relativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const minutes = Math.max(1, Math.round((PAGE_NOW - date.getTime()) / 60_000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return `${Math.round(days / 30)}mo ago`;
}

function summarize(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 110) return clean;
  return `${clean.slice(0, 107).trimEnd()}…`;
}

export function ProjectCard({ project, matchSkills }: ProjectCardProps) {
  const { profile } = useAuth();
  const userSkills = matchSkills ?? profile?.skill_tags ?? [];
  const hasMatchContext = userSkills.length > 0;
  const proProject = isProjectPro(project);
  const openRoles = project.roles.filter((role) => role.status === 'Open');
  const [selectedRole, setSelectedRole] = useState<RoleNeeded | null>(null);

  const best = openRoles
    .map((role) => ({
      role,
      match: calculateSkillMatch(userSkills, role.required_skills),
    }))
    .sort((a, b) => b.match.scorePercentage - a.match.scorePercentage)[0];

  const university =
    project.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
  const quickRole = best?.role ?? openRoles[0] ?? null;

  return (
    <SpotlightCard
      className={`flex h-full flex-col rounded-2xl border p-5 sf-card-hover ${
        proProject ? 'sf-pro-card sf-pro-glow' : 'border-sf-border bg-sf-surface'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <CategoryPill category={project.category} />
          <span className="text-xs font-medium text-sf-muted">
            {university?.short_name ?? 'Campus'}
          </span>
          <span className="text-xs text-sf-quiet">· {relativeTime(project.created_at)}</span>
        </div>
        {proProject && <ProProjectPill compact />}
      </div>

      <Link
        href={`/projects/${project.id}`}
        className="mt-3 line-clamp-2 text-lg font-bold leading-snug text-sf-foreground transition-colors hover:text-sf-action"
      >
        {project.title}
      </Link>

      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-sf-muted">
        {summarize(project.description)}
      </p>

      <div className="mt-4 space-y-2">
        {openRoles.length === 0 ? (
          <p className="text-xs text-sf-quiet">No open roles right now.</p>
        ) : (
          openRoles.slice(0, 3).map((role) => (
            <button
              key={role.id}
              type="button"
              onClick={() => setSelectedRole(role)}
              className="group/role flex w-full items-center justify-between gap-3 rounded-xl border border-sf-border bg-sf-canvas/50 px-3 py-2 text-left transition-colors hover:border-sf-border-strong hover:bg-sf-raised"
            >
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold text-sf-foreground">
                  {role.role_title}
                </span>
                <span className="mt-1 flex flex-wrap gap-1">
                  {role.required_skills.slice(0, 3).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md bg-sf-raised px-1.5 py-0.5 text-[10px] text-sf-muted"
                    >
                      {skill}
                    </span>
                  ))}
                  {role.required_skills.length > 3 && (
                    <span className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-sf-quiet">
                      +{role.required_skills.length - 3}
                    </span>
                  )}
                  {role.required_skills.length === 0 && (
                    <span className="text-[10px] text-sf-quiet">Open to all skill backgrounds</span>
                  )}
                </span>
              </span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 text-sf-quiet transition-colors group-hover/role:text-sf-action"
                aria-hidden="true"
              />
            </button>
          ))
        )}
        {openRoles.length > 3 && (
          <p className="text-[11px] text-sf-quiet">+{openRoles.length - 3} more roles</p>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-sf-border pt-4">
        <div className="flex min-w-0 items-center gap-2">
          {project.creator?.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={project.creator.avatar_url}
              alt=""
              loading="lazy"
              className="h-6 w-6 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sf-raised text-[10px] font-bold text-sf-muted">
              {project.creator?.full_name?.charAt(0) ?? '?'}
            </span>
          )}
          <span className="truncate text-xs text-sf-muted">
            {project.creator?.full_name || 'Campus Student'}
          </span>
          <TierBadge
            tier={project.owner_tier ?? project.creator?.subscription_tier ?? 'free'}
            variant="compact"
          />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {hasMatchContext && best && openRoles.length > 0 && (
            <span className="rounded-full border border-sf-emerald/30 bg-sf-emerald/10 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-sf-emerald-soft">
              {best.match.scorePercentage}% match
            </span>
          )}
          {quickRole ? (
            <button
              type="button"
              onClick={() => setSelectedRole(quickRole)}
              className="sf-btn-primary h-9 text-xs"
            >
              Apply
            </button>
          ) : (
            <Link href={`/projects/${project.id}`} className="sf-btn-secondary h-9 text-xs">
              View
            </Link>
          )}
        </div>
      </div>

      {selectedRole && (
        <RoleApplyModal
          isOpen
          role={selectedRole}
          project={project}
          onClose={() => setSelectedRole(null)}
          onSuccess={() => setSelectedRole(null)}
        />
      )}
    </SpotlightCard>
  );
}
