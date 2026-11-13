'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { RoleApplyModal } from '@/components/RoleApplyModal';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { CategoryPill } from '@/components/ui/CategoryPill';
import { ProProjectPill } from '@/components/subscription/ProProjectPill';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import type { ProjectWithRoles, RoleNeeded } from '@/types/database';

export interface FeaturedRoleCard {
  project: ProjectWithRoles;
  role: RoleNeeded;
}

interface FeaturedRolesGridProps {
  cards: FeaturedRoleCard[];
  matchSkills: string[];
  onApplied?: () => void;
}

export function FeaturedRolesGrid({ cards, matchSkills, onApplied }: FeaturedRolesGridProps) {
  const [selected, setSelected] = useState<FeaturedRoleCard | null>(null);

  if (cards.length === 0) return null;

  return (
    <section id="featured-roles" className="container mx-auto max-w-6xl scroll-mt-24 px-4 py-14">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-xl font-bold text-sf-foreground sm:text-2xl">Featured roles</h2>
        <Link href="/opportunities" className="sf-link-inline text-xs">
          Browse all opportunities
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {cards.map(({ project, role }) => {
          const university =
            project.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
          const match = calculateSkillMatch(matchSkills, role.required_skills);

          return (
            <SpotlightCard
              key={role.id}
              className={`flex h-full flex-col justify-between rounded-2xl border p-5 sf-card-hover ${
                isProjectPro(project) ? 'sf-pro-card sf-pro-glow' : 'border-sf-border bg-sf-surface'
              }`}
            >
              {isProjectPro(project) && (
                <div className="mb-3">
                  <ProProjectPill compact />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <CategoryPill category={project.category} />
                <span className="text-xs font-medium text-sf-muted">
                  {university?.short_name ?? 'Campus'}
                </span>
              </div>

              <h3 className="mt-3 min-w-0 text-base font-bold leading-snug text-sf-foreground">
                {role.role_title}
              </h3>
              <p className="mt-0.5 text-xs text-sf-quiet">{project.title}</p>
              <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-sf-muted">
                {project.description}
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {role.required_skills.slice(0, 3).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md border border-sf-border bg-sf-inset px-2 py-0.5 text-[10px] text-sf-muted"
                  >
                    {skill}
                  </span>
                ))}
                {role.required_skills.length > 3 && (
                  <span className="rounded-md border border-sf-border px-2 py-0.5 text-[10px] font-semibold text-sf-quiet">
                    +{role.required_skills.length - 3}
                  </span>
                )}
              </div>

              <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                {matchSkills.length > 0 ? (
                  <span className="font-mono text-[11px] font-bold tabular-nums text-sf-emerald-soft">
                    {match.scorePercentage}% fit
                  </span>
                ) : (
                  <span className="text-[11px] text-sf-quiet">Open role</span>
                )}
                <button
                  type="button"
                  onClick={() => setSelected({ project, role })}
                  className="sf-btn-primary h-9 text-xs"
                >
                  Apply
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </SpotlightCard>
          );
        })}
      </div>

      {selected && (
        <RoleApplyModal
          isOpen
          role={selected.role}
          project={selected.project}
          onClose={() => setSelected(null)}
          onSuccess={() => {
            setSelected(null);
            onApplied?.();
          }}
        />
      )}
    </section>
  );
}
