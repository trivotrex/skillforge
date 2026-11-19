'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { RoleApplyModal } from '@/components/RoleApplyModal';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { BlurFade } from '@/components/ui/magic-primitives';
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
    <section id="featured-roles" className="container mx-auto max-w-7xl scroll-mt-24 px-4 py-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="max-w-[22ch] text-balance text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Open roles hiring this week
          </h2>
          <p className="mt-2 max-w-xl text-pretty text-sm text-[var(--text-secondary)]">
            Active campus roles ordered by Pro priority and freshness.
          </p>
        </div>
        <Link href="/opportunities" className="sf-link-inline text-xs">
          Browse all opportunities
          <ArrowRight className="h-4 w-4 translate-x-[0.5px]" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-12">
        {cards.map(({ project, role }, index) => {
          const university =
            project.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
          const match = calculateSkillMatch(matchSkills, role.required_skills);
          const isFeature = index === 0;
          const span = isFeature
            ? 'md:col-span-2 lg:col-span-6'
            : 'lg:col-span-3';

          return (
            <BlurFade
              key={role.id}
              delay={index * 0.06}
              className={`${span} h-full`}
            >
              <SpotlightCard
                className={`relative flex h-full flex-col justify-between rounded-2xl border sf-card-hover ${
                  isFeature ? 'p-6' : 'p-5'
                } ${
                  isProjectPro(project)
                    ? 'sf-pro-card sf-pro-glow'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {isProjectPro(project) && <ProProjectPill compact />}
                      <CategoryPill category={project.category} />
                    </div>
                    <span className="text-xs font-medium tabular-nums text-[var(--text-muted)]">
                      0{index + 1}
                    </span>
                  </div>

                  <h3
                    className={`mt-4 min-w-0 font-bold leading-snug tracking-tight text-[var(--text-primary)] ${
                      isFeature ? 'text-2xl sm:text-3xl' : 'text-lg'
                    }`}
                  >
                    {role.role_title}
                  </h3>
                  <p className="mt-1.5 text-xs font-medium text-[var(--text-secondary)]">
                    {project.title}
                    <span className="mx-1.5 text-[var(--text-muted)]">·</span>
                    {university?.short_name ?? 'Campus'}
                  </p>
                  <p
                    className={`mt-3 text-xs leading-relaxed text-[var(--text-secondary)] ${
                      isFeature ? 'max-w-xl line-clamp-3' : 'line-clamp-2'
                    }`}
                  >
                    {project.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {role.required_skills.slice(0, isFeature ? 4 : 3).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
                      >
                        {skill}
                      </span>
                    ))}
                    {role.required_skills.length > (isFeature ? 4 : 3) && (
                      <span className="rounded-md border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--text-muted)]">
                        +{role.required_skills.length - (isFeature ? 4 : 3)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                  {matchSkills.length > 0 ? (
                    <span className="inline-flex items-baseline gap-1 tabular-nums text-[var(--sf-emerald-soft)]">
                      <strong className="text-base font-bold">{match.scorePercentage}%</strong>
                      <span className="text-xs font-medium">match</span>
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      Open
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelected({ project, role })}
                    className={`sf-btn-primary rounded-lg text-xs ${isFeature ? 'h-10 pl-4 pr-3' : 'h-9 pl-3.5 pr-2.5'}`}
                  >
                    Apply
                    <ArrowRight className="h-4 w-4 translate-x-[0.5px]" aria-hidden="true" />
                  </button>
                </div>
              </SpotlightCard>
            </BlurFade>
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
