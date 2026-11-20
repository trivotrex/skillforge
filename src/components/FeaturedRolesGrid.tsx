'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { RoleApplyModal } from '@/components/RoleApplyModal';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { BlurFade } from '@/components/ui/magic-primitives';
import { CategoryPill } from '@/components/ui/CategoryPill';
import { CampusStamp } from '@/components/ui/CampusStamp';
import { ProProjectPill } from '@/components/subscription/ProProjectPill';
import { ProfileAvatar } from '@/components/profile/ProfileMedia';
import { useAuth } from '@/context/AuthContext';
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
  const { profile: viewerProfile } = useAuth();
  const [selected, setSelected] = useState<FeaturedRoleCard | null>(null);

  if (cards.length === 0) return null;

  return (
    <section id="featured-roles" className="container mx-auto max-w-7xl scroll-mt-24 px-4 py-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="max-w-[22ch] text-balance text-3xl font-medium tracking-tight text-[var(--text-primary)] sm:text-4xl">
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

      <div className="mt-8 grid gap-5 lg:grid-cols-12">
        {cards.slice(0, 1).map(({ project, role }) => {
          const university =
            project.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
          const match = calculateSkillMatch(matchSkills, role.required_skills);
          return (
            <BlurFade key={role.id} className="lg:col-span-7 h-full">
              <SpotlightCard
                className={`sf-surface relative flex h-full flex-col justify-between rounded-2xl border p-6 sm:p-8 sf-card-hover ${
                  isProjectPro(project)
                    ? 'sf-pro-card sf-pro-glow'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <CampusStamp code={university?.short_name} />
                      <CategoryPill category={project.category} />
                      {isProjectPro(project) && <ProProjectPill compact />}
                    </div>
                    <span className="font-mono text-xs font-medium tabular-nums text-[var(--text-muted)]">
                      01 / Lead spotlight
                    </span>
                  </div>

                  <h3 className="mt-6 max-w-[18ch] text-balance text-3xl font-semibold leading-[1.04] tracking-[-0.035em] text-[var(--text-primary)] sm:text-4xl">
                    {role.role_title}
                  </h3>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                    <span>{project.title}</span>
                    {project.creator?.full_name && (
                      <>
                        <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                        <Link
                          href={`/profile/${project.creator_id}`}
                          className="group inline-flex items-center gap-1.5 transition-colors hover:text-[var(--sf-action)]"
                        >
                          <ProfileAvatar
                            url={
                              viewerProfile?.id === project.creator_id
                                ? viewerProfile.avatar_url || project.creator.avatar_url
                                : project.creator.avatar_url
                            }
                            name={project.creator.full_name}
                            size={20}
                            className="rounded-full"
                          />
                          <span className="group-hover:underline">{project.creator.full_name}</span>
                        </Link>
                      </>
                    )}
                    {project.creator?.trust_score != null && (project.creator?.vouch_count ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--sf-emerald-soft)]">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        {project.creator.trust_score}% Trust
                      </span>
                    )}
                  </div>

                  <p className="mt-4 max-w-xl text-pretty text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                    {project.description}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {role.required_skills.slice(0, 5).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {skill}
                      </span>
                    ))}
                    {role.required_skills.length > 5 && (
                      <span className="rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--text-muted)]">
                        +{role.required_skills.length - 5}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-8 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
                  {matchSkills.length > 0 ? (
                    <span className="inline-flex items-baseline gap-1.5 tabular-nums text-[var(--sf-emerald-soft)]">
                      <strong className="text-xl font-semibold">{match.scorePercentage}%</strong>
                      <span className="text-xs font-medium">skill match</span>
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      Open role
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelected({ project, role })}
                    className="sf-btn-primary h-10 rounded-lg pl-4 pr-3 text-xs"
                  >
                    Apply to role
                    <ArrowRight className="h-4 w-4 translate-x-[0.5px]" aria-hidden="true" />
                  </button>
                </div>
              </SpotlightCard>
            </BlurFade>
          );
        })}

        <div className="lg:col-span-5 flex flex-col divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] sf-surface overflow-hidden">
          {cards.slice(1).map(({ project, role }, idx) => {
            const university =
              project.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
            const match = calculateSkillMatch(matchSkills, role.required_skills);
            return (
              <div
                key={role.id}
                className="flex flex-1 flex-col justify-between p-5 sm:p-6 transition-colors hover:bg-[var(--bg-elevated)]/60"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <CampusStamp code={university?.short_name} />
                      <CategoryPill category={project.category} />
                      {isProjectPro(project) && <ProProjectPill compact />}
                    </div>
                    <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                      0{idx + 2}
                    </span>
                  </div>

                  <h3 className="mt-3 text-balance text-lg font-semibold leading-snug tracking-tight text-[var(--text-primary)]">
                    {role.role_title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-[var(--text-secondary)]">
                    {project.title}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {role.required_skills.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  {matchSkills.length > 0 ? (
                    <span className="text-sm font-semibold tabular-nums text-[var(--sf-emerald-soft)]">
                      {match.scorePercentage}% match
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-[var(--text-muted)]">Open</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelected({ project, role })}
                    className="sf-btn-secondary h-9 rounded-lg pl-3.5 pr-2.5 text-xs"
                  >
                    Apply
                    <ArrowRight className="h-4 w-4 translate-x-[0.5px]" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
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
