'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { RoleApplyModal } from '@/components/RoleApplyModal';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { BlurFade, BorderBeam } from '@/components/ui/magic-primitives';
import { HairlineDivider } from '@/components/ui/hairline-primitives';
import { LivePulseDot } from '@/components/ui/uiverse-micro';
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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
            <LivePulseDot tone="emerald" />
            01 / Featured signals
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-[-0.04em] text-[var(--text-primary)] sm:text-4xl">
            Roles worth opening.
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
            The highest-signal open roles on the board this week, ordered by Pro priority and
            freshness.
          </p>
        </div>
        <Link href="/opportunities" className="sf-link-inline text-xs">
          Browse all opportunities
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <HairlineDivider className="my-6" />

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-12">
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
              delay={index * 0.08}
              className={`${span} h-full`}
            >
              <SpotlightCard
                className={`relative flex h-full flex-col justify-between rounded-2xl border sf-card-hover ${
                  isFeature ? 'p-6 sm:p-7' : 'p-5'
                } ${
                  isProjectPro(project)
                    ? 'sf-pro-card sf-pro-glow'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                {isProjectPro(project) && <BorderBeam className="rounded-2xl" />}

                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {isProjectPro(project) && <ProProjectPill compact />}
                      <CategoryPill category={project.category} />
                    </div>
                    <span className="font-mono text-[10px] tabular-nums text-[var(--text-quiet)]">
                      0{index + 1}
                    </span>
                  </div>

                  <h3
                    className={`mt-4 min-w-0 font-black leading-[1.02] tracking-[-0.035em] text-[var(--text-primary)] ${
                      isFeature ? 'text-2xl sm:text-3xl' : 'text-lg'
                    }`}
                  >
                    {role.role_title}
                  </h3>
                  <p className="mt-2 text-xs font-medium text-[var(--text-secondary)]">
                    {project.title}
                    <span className="mx-1.5 text-[var(--text-quiet)]">·</span>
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
                        className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)]"
                      >
                        {skill}
                      </span>
                    ))}
                    {role.required_skills.length > (isFeature ? 4 : 3) && (
                      <span className="rounded-md border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                        +{role.required_skills.length - (isFeature ? 4 : 3)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                  {matchSkills.length > 0 ? (
                    <span className="inline-flex items-baseline gap-1 font-mono text-[var(--sf-emerald)]">
                      <strong className="text-lg font-black">{match.scorePercentage}%</strong>
                      <span className="text-[10px] uppercase tracking-[0.12em]">fit</span>
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                      Open role
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelected({ project, role })}
                    className={`sf-btn-primary text-xs ${isFeature ? 'h-10 px-4' : 'h-9'}`}
                  >
                    Apply
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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
