'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, Pin, ShieldCheck, Zap } from 'lucide-react';
import type { ProjectWithRoles, RoleNeeded } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { useLanguage, type AppLanguage } from '@/context/LanguageContext';
import { getLocaleTag } from '@/lib/i18n';
import { RoleApplyModal } from './RoleApplyModal';
import { CardStyleWrapper } from './CardStyleWrapper';
import { CategoryPill } from './ui/CategoryPill';
import { CampusStamp } from './ui/CampusStamp';
import { ProProjectPill } from './subscription/ProProjectPill';
import { TierBadge } from './subscription/TierBadge';
import { ProfileAvatar } from '@/components/profile/ProfileMedia';
import { BlurFade } from '@/components/ui/magic-primitives';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isProjectBoosted, isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';

interface ProjectCardProps {
  project: ProjectWithRoles;
  matchSkills?: string[];
}

function formatStaticDate(iso: string, language: AppLanguage): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(getLocaleTag(language), {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function formatRelativeTime(iso: string, nowMs: number, isId: boolean): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const minutes = Math.max(1, Math.round((nowMs - date.getTime()) / 60_000));
  if (minutes < 60) return isId ? `${minutes} mnt lalu` : `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return isId ? `${hours} jam lalu` : `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return isId ? `${days} hr lalu` : `${days}d ago`;
  const months = Math.round(days / 30);
  return isId ? `${months} bln lalu` : `${months}mo ago`;
}

function summarize(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 110) return clean;
  return `${clean.slice(0, 107).trimEnd()}…`;
}

export function ProjectCard({ project, matchSkills }: ProjectCardProps) {
  const { profile } = useAuth();
  const { language, isId } = useLanguage();
  const userSkills = matchSkills ?? profile?.skill_tags ?? [];
  const hasMatchContext = userSkills.length > 0;
  const boostedProject = isProjectBoosted(project);
  const proProject = isProjectPro(project);
  const openRoles = project.roles.filter((role) => role.status === 'Open');
  const [selectedRole, setSelectedRole] = useState<RoleNeeded | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const roleRowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const postedLabel =
    nowMs === null
      ? formatStaticDate(project.created_at, language)
      : formatRelativeTime(project.created_at, nowMs, isId);
  const roleDragRef = useRef<{ x: number; left: number } | null>(null);
  const roleMovedRef = useRef(false);

  const scrollRoles = () => {
    const element = roleRowRef.current;
    if (!element) return;
    const atEnd = element.scrollLeft + element.clientWidth >= element.scrollWidth - 4;
    element.scrollTo({
      left: atEnd ? 0 : element.scrollLeft + 240,
      behavior: 'smooth',
    });
  };

  const handleRolePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return;
    const element = roleRowRef.current;
    if (!element) return;
    roleDragRef.current = { x: event.clientX, left: element.scrollLeft };
    roleMovedRef.current = false;
  };

  const handleRolePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const element = roleRowRef.current;
    const drag = roleDragRef.current;
    if (!element || !drag) return;
    const delta = event.clientX - drag.x;
    if (Math.abs(delta) > 4) roleMovedRef.current = true;
    element.scrollLeft = drag.left - delta;
  };

  const handleRolePointerUp = () => {
    roleDragRef.current = null;
  };

  const best = openRoles
    .map((role) => ({
      role,
      match: calculateSkillMatch(userSkills, role.required_skills),
    }))
    .sort((a, b) => b.match.scorePercentage - a.match.scorePercentage)[0];

  const university =
    project.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
  const quickRole = best?.role ?? openRoles[0] ?? null;
  const bannerSrc = [project.banner_url, project.cover_seed].find(
    (candidate) => typeof candidate === 'string' && /^https?:\/\//i.test(candidate.trim())
  );

  return (
    <BlurFade className="h-full min-w-0">
    <CardStyleWrapper
      themeId={project.card_theme}
      effects={project.card_effects}
      className={`p-4 sm:p-5 sf-card-hover ${
        boostedProject
          ? 'border-amber-500/50 bg-amber-500/[0.04]'
          : proProject
            ? 'sf-pro-card sf-pro-glow'
            : 'border-sf-border bg-sf-surface'
      }`}
    >
      <div className="min-w-0">
        {bannerSrc && (
          <Link
            href={`/projects/${project.id}`}
            className="mb-3 block aspect-[16/5] w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={bannerSrc}
              alt={`${project.title} banner`}
              loading="lazy"
              className="h-full w-full object-cover object-center"
            />
          </Link>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <CampusStamp code={university?.short_name} />
            <CategoryPill category={project.category} />
            <span className="text-xs tabular-nums text-[var(--text-muted)]" suppressHydrationWarning>
              · {postedLabel}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {project.is_pinned && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-action)]/40 bg-[var(--sf-action)]/12 px-2 py-0.5 text-[11px] font-semibold tracking-tight text-[var(--sf-action)]">
                <Pin className="h-3 w-3" aria-hidden="true" />
                {isId ? 'Disematkan' : 'Pinned'}
              </span>
            )}
            {project.is_official && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold tracking-tight text-[var(--sf-emerald-soft)]">
                <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                {project.official_label || (isId ? 'Resmi' : 'Official')}
              </span>
            )}
            {boostedProject && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold tracking-tight text-[var(--sf-gold)]">
                <Zap className="h-3 w-3" aria-hidden="true" />
                {isId ? 'Disorot' : 'Boosted'}
              </span>
            )}
            {proProject && <ProProjectPill compact />}
          </div>
        </div>
      </div>

      <Link
        href={`/projects/${project.id}`}
        className="mt-3 line-clamp-2 min-w-0 text-lg font-bold leading-snug text-sf-foreground transition-colors hover:text-sf-action"
      >
        {project.title}
      </Link>

      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-sf-muted">
        {summarize(project.description)}
      </p>

      <div className="relative mt-4 min-w-0">
        {openRoles.length === 0 ? (
          <p className="text-xs text-sf-quiet">
            {isId ? 'Belum ada peran terbuka saat ini.' : 'No open roles right now.'}
          </p>
        ) : (
          <>
            <div
              ref={roleRowRef}
              onPointerDown={handleRolePointerDown}
              onPointerMove={handleRolePointerMove}
              onPointerUp={handleRolePointerUp}
              onPointerCancel={handleRolePointerUp}
              className={`sf-no-scrollbar flex snap-x snap-mandatory cursor-grab touch-pan-x select-none gap-2 overflow-x-auto pb-1 active:cursor-grabbing ${
                openRoles.length > 2
                  ? 'pr-8 [mask-image:linear-gradient(to_right,black_0%,black_calc(100%-32px),transparent_100%)]'
                  : ''
              }`}
            >
              {openRoles.slice(0, 3).map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => {
                    if (roleMovedRef.current) {
                      roleMovedRef.current = false;
                      return;
                    }
                    setSelectedRole(role);
                  }}
                  className="group/role flex w-[220px] shrink-0 snap-start items-center justify-between gap-3 rounded-lg border border-sf-border bg-sf-canvas/50 px-3 py-2.5 text-left transition-colors hover:border-sf-border-strong hover:bg-sf-raised sm:py-2"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-sf-foreground">
                      {role.role_title}
                    </span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {role.required_skills.slice(0, 3).map((skill) => (
                        <span
                          key={skill}
                          className="max-w-[160px] truncate rounded-md bg-sf-raised px-1.5 py-0.5 text-[10px] text-sf-muted"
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
                        <span className="text-[10px] text-sf-quiet">
                          {isId ? 'Terbuka untuk semua latar belakang skill' : 'Open to all skill backgrounds'}
                        </span>
                      )}
                    </span>
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-sf-quiet transition-colors group-hover/role:text-sf-action"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
            {openRoles.length > 2 && (
              <button
                type="button"
                onClick={scrollRoles}
                aria-label={isId ? 'Geser peran' : 'Scroll roles'}
                className="absolute right-0 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-sf-border bg-sf-surface text-sf-muted shadow-xs transition-colors hover:text-sf-foreground"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </>
        )}
        {openRoles.length > 3 && (
          <p className="mt-1 text-[11px] text-sf-quiet">
            {isId ? `+${openRoles.length - 3} peran lainnya` : `+${openRoles.length - 3} more roles`}
          </p>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href={`/profile/${project.creator_id}`}
            className="group flex min-w-0 items-center gap-2"
          >
            <ProfileAvatar
              url={
                profile?.id === project.creator_id
                  ? profile.avatar_url || project.creator?.avatar_url
                  : project.creator?.avatar_url
              }
              name={project.creator?.full_name}
              size={24}
              className="shrink-0 rounded-full"
            />
            <span className="min-w-0 truncate text-xs text-[var(--text-secondary)] transition-colors group-hover:text-[var(--sf-action)] group-hover:underline">
              {project.creator?.full_name || (isId ? 'Mahasiswa Kampus' : 'Campus Student')}
            </span>
          </Link>
          {project.creator?.trust_score != null && (project.creator?.vouch_count ?? 0) > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--sf-emerald-soft)]">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              {project.creator.trust_score}%
            </span>
          )}
          <TierBadge
            tier={project.owner_tier ?? project.creator?.subscription_tier ?? 'free'}
            variant="compact"
          />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {hasMatchContext && best && openRoles.length > 0 && (
            <span className="rounded-full border border-sf-emerald/30 bg-sf-emerald/10 px-2 py-0.5 text-xs font-bold tabular-nums text-sf-emerald-soft">
              {isId ? `${best.match.scorePercentage}% cocok` : `${best.match.scorePercentage}% match`}
            </span>
          )}
          {quickRole ? (
            <button
              type="button"
              onClick={() => setSelectedRole(quickRole)}
              className="sf-btn-primary h-11 rounded-lg px-4 text-xs sm:h-9 sm:px-3.5"
            >
              {isId ? 'Lamar' : 'Apply'}
            </button>
          ) : (
            <Link href={`/projects/${project.id}`} className="sf-btn-secondary h-11 rounded-lg px-4 text-xs sm:h-9 sm:px-3.5">
              {isId ? 'Lihat' : 'View'}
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
    </CardStyleWrapper>
    </BlurFade>
  );
}
