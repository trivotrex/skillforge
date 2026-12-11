'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, ExternalLink, FileImage, Maximize2, Pin, ShieldCheck, Zap } from 'lucide-react';
import type { ProjectWithRoles, RoleNeeded } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { useLanguage, type AppLanguage } from '@/context/LanguageContext';
import { getLocaleTag } from '@/lib/i18n';
import { RoleApplyModal } from './RoleApplyModal';
import { CardStyleWrapper } from './CardStyleWrapper';
import { CategoryPill } from './ui/CategoryPill';
import { CampusStamp } from './ui/CampusStamp';
import { CompetitionMetaPanel } from './ui/CompetitionMetaPanel';
import { ExternalLinkConfirmModal } from './ui/ExternalLinkConfirmModal';
import { PosterLightboxModal } from './ui/PosterLightboxModal';
import { sanitizeExternalUrl } from '@/lib/posterQr';
import { ProProjectPill } from './subscription/ProProjectPill';
import { TierBadge } from './subscription/TierBadge';
import { ProfileAvatar } from '@/components/profile/ProfileMedia';
import { BlurFade } from '@/components/ui/magic-primitives';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isValidMediaUrl } from '@/lib/mediaUpload';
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
  if (clean.length <= 120) return clean;
  return `${clean.slice(0, 117).trimEnd()}…`;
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
  const [isPosterOpen, setIsPosterOpen] = useState(false);
  const [isCtaConfirmOpen, setIsCtaConfirmOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const postedLabel =
    nowMs === null
      ? formatStaticDate(project.created_at, language)
      : formatRelativeTime(project.created_at, nowMs, isId);

  const best = openRoles
    .map((role) => ({
      role,
      match: calculateSkillMatch(userSkills, role.required_skills),
    }))
    .sort((a, b) => b.match.scorePercentage - a.match.scorePercentage)[0];

  const university =
    project.university || PRESEEDED_UNIVERSITIES.find((item) => item.id === project.university_id);
  const quickRole = best?.role ?? openRoles[0] ?? null;
  const bannerSrc = [project.banner_url, project.cover_seed].find((candidate) =>
    isValidMediaUrl(candidate)
  );
  const posterSrc = isValidMediaUrl(project.poster_url) ? project.poster_url.trim() : null;
  const isPosterOnlyProject = Boolean(posterSrc) && project.roles.length === 0;
  const externalCtaUrl = sanitizeExternalUrl(
    project.cta_url || project.competition_meta?.registration_url
  );
  const externalCtaLabel =
    project.cta_label?.trim() || (isId ? 'Daftar Sekarang' : 'Register Now');

  return (
    <BlurFade className="h-full min-w-0">
      <CardStyleWrapper
        themeId={project.card_theme}
        effects={project.card_effects}
        className={`p-5 sf-card-hover ${
          boostedProject
            ? 'border-amber-500/50 bg-amber-500/[0.04]'
            : proProject
              ? 'sf-pro-card sf-pro-glow'
              : 'border-sf-border bg-sf-surface'
        }`}
      >
        <div className="min-w-0">
          {/* Media Preview: wide Banner OR uncropped vertical Poster frame with direct lightbox zoom */}
          {bannerSrc ? (
            <div className="relative mb-3.5 aspect-[16/5] w-full overflow-hidden rounded-md bg-[var(--sf-surface-subtle)]">
              <Link href={`/projects/${project.id}`} className="block h-full w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={bannerSrc}
                  alt={`${project.title} banner`}
                  loading="lazy"
                  className="h-full w-full object-cover object-center"
                />
              </Link>
              {posterSrc && (
                <button
                  type="button"
                  onClick={() => setIsPosterOpen(true)}
                  aria-label={isId ? `Lihat poster ${project.title}` : `View ${project.title} poster`}
                  className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded border border-[var(--sf-border-strong)] bg-[var(--sf-surface)]/95 px-2 py-1 text-[11px] font-medium text-[var(--sf-foreground)] transition-colors hover:border-[var(--sf-action)] hover:text-[var(--sf-action)] cursor-zoom-in"
                >
                  <FileImage className="h-3 w-3 text-[var(--sf-action)]" aria-hidden="true" />
                  <span>{isId ? 'Lihat Poster' : 'View Poster'}</span>
                </button>
              )}
            </div>
          ) : posterSrc ? (
            <button
              type="button"
              onClick={() => setIsPosterOpen(true)}
              aria-label={isId ? `Perbesar poster ${project.title}` : `Zoom in on ${project.title} poster`}
              className="group/poster relative mb-3.5 flex h-44 w-full items-center justify-center overflow-hidden rounded-md border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] p-2 transition-colors hover:border-[var(--sf-action)] cursor-zoom-in"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={posterSrc}
                alt={`${project.title} poster`}
                loading="lazy"
                className="h-full w-full rounded object-contain"
              />
              <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded border border-[var(--sf-border-strong)] bg-[var(--sf-surface)]/95 px-2 py-0.5 text-[11px] font-medium text-[var(--sf-foreground)] transition-colors group-hover/poster:border-[var(--sf-action)]">
                <Maximize2 className="h-3 w-3 text-[var(--sf-action)]" aria-hidden="true" />
                {isId ? 'Poster' : 'Poster'}
              </span>
            </button>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <CampusStamp code={university?.short_name} />
              <CategoryPill category={project.category} />
              <span
                className="text-xs tabular-nums text-[var(--sf-text-muted)]"
                suppressHydrationWarning
              >
                · {postedLabel}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {project.is_pinned && (
                <span className="inline-flex items-center gap-1 rounded border border-[var(--sf-action)]/40 bg-[var(--sf-action)]/10 px-1.5 py-0.5 text-[11px] font-medium text-[var(--sf-action)]">
                  <Pin className="h-3 w-3" aria-hidden="true" />
                  {isId ? 'Disematkan' : 'Pinned'}
                </span>
              )}
              {project.is_official && (
                <span className="inline-flex items-center gap-1 rounded border border-[var(--sf-emerald)]/40 bg-[var(--sf-emerald)]/10 px-1.5 py-0.5 text-[11px] font-medium text-[var(--sf-emerald-soft)]">
                  <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                  {project.official_label || (isId ? 'Resmi' : 'Official')}
                </span>
              )}
              {boostedProject && (
                <span className="inline-flex items-center gap-1 rounded border border-[var(--sf-gold)]/45 bg-[var(--sf-gold)]/12 px-1.5 py-0.5 text-[11px] font-medium text-[var(--sf-gold)]">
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
          className="mt-3 line-clamp-2 min-w-0 text-lg font-semibold leading-snug text-sf-foreground transition-colors hover:text-sf-action"
        >
          {project.title}
        </Link>

        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-sf-muted">
          {summarize(project.description)}
        </p>

        {project.competition_meta && (
          <CompetitionMetaPanel meta={project.competition_meta} variant="compact" />
        )}

        {/* Flattened Hairline-Separated Open Roles (or clean Poster-Only notice) */}
        <div className="mt-4 min-w-0 border-t border-[var(--sf-border)] pt-2">
          {isPosterOnlyProject ? (
            <div className="flex items-center justify-between gap-2 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--sf-foreground)]">
                <FileImage className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
                {isId ? 'Pengumuman & Poster Acara' : 'Event Poster & Notice'}
              </span>
              <button
                type="button"
                onClick={() => setIsPosterOpen(true)}
                className="font-medium text-[var(--sf-action)] hover:underline cursor-zoom-in"
              >
                {isId ? 'Perbesar' : 'Inspect'}
              </button>
            </div>
          ) : openRoles.length === 0 ? (
            <p className="py-1.5 text-xs text-sf-quiet">
              {isId ? 'Belum ada peran terbuka saat ini.' : 'No open roles right now.'}
            </p>
          ) : (
            <div className="divide-y divide-[var(--sf-border)]">
              {openRoles.slice(0, 3).map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  className="group/role flex w-full items-center justify-between gap-3 py-2 text-left transition-colors hover:text-[var(--sf-action)] cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-sf-foreground transition-colors group-hover/role:text-[var(--sf-action)]">
                      {role.role_title}
                    </span>
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      {role.required_skills.slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="max-w-[160px] truncate rounded bg-[var(--sf-surface-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--sf-text-muted)]"
                        >
                          {skill}
                        </span>
                      ))}
                      {role.required_skills.length > 4 && (
                        <span className="px-1 text-[11px] font-medium tabular-nums text-[var(--sf-text-quiet)]">
                          +{role.required_skills.length - 4}
                        </span>
                      )}
                      {role.required_skills.length === 0 && (
                        <span className="text-[11px] text-[var(--sf-text-quiet)]">
                          {isId
                            ? 'Terbuka untuk semua latar belakang skill'
                            : 'Open to all skill backgrounds'}
                        </span>
                      )}
                    </div>
                  </div>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-[var(--sf-text-quiet)] transition-transform group-hover/role:translate-x-0.5 group-hover/role:text-[var(--sf-action)]"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          )}
          {openRoles.length > 3 && (
            <p className="pt-1 text-xs tabular-nums text-[var(--sf-text-quiet)]">
              {isId ? `+${openRoles.length - 3} peran lainnya` : `+${openRoles.length - 3} more roles`}
            </p>
          )}
        </div>

        {/* Clean Typographic Footer */}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--sf-border)] pt-3.5">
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
              <span className="min-w-0 truncate text-xs text-[var(--sf-text-muted)] transition-colors group-hover:text-[var(--sf-action)] group-hover:underline">
                {project.creator?.full_name || (isId ? 'Mahasiswa Kampus' : 'Campus Student')}
              </span>
            </Link>
            {project.creator?.trust_score != null && (project.creator?.vouch_count ?? 0) > 0 && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--sf-emerald-soft)]">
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
              <span className="rounded border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-[var(--sf-emerald-soft)]">
                {isId ? `${best.match.scorePercentage}% cocok` : `${best.match.scorePercentage}% match`}
              </span>
            )}
            {externalCtaUrl && (
              <button
                type="button"
                onClick={() => setIsCtaConfirmOpen(true)}
                className="sf-btn-primary inline-flex h-9 items-center gap-1 rounded-md px-3 text-xs font-semibold cursor-pointer"
              >
                <span className="max-w-[130px] truncate">{externalCtaLabel}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </button>
            )}
            {quickRole ? (
              <button
                type="button"
                onClick={() => setSelectedRole(quickRole)}
                className={
                  externalCtaUrl
                    ? 'sf-btn-secondary h-9 rounded-md px-3.5 text-xs cursor-pointer'
                    : 'sf-btn-primary h-9 rounded-md px-3.5 text-xs cursor-pointer'
                }
              >
                {isId ? 'Lamar' : 'Apply'}
              </button>
            ) : isPosterOnlyProject ? (
              <button
                type="button"
                onClick={() => setIsPosterOpen(true)}
                className={
                  externalCtaUrl
                    ? 'sf-btn-secondary h-9 rounded-md px-3 text-xs cursor-zoom-in'
                    : 'sf-btn-primary h-9 rounded-md px-3.5 text-xs cursor-zoom-in'
                }
              >
                {isId ? 'Poster' : 'Poster'}
              </button>
            ) : (
              <Link
                href={`/projects/${project.id}`}
                className="sf-btn-secondary h-9 rounded-md px-3.5 text-xs"
              >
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

        {posterSrc && (
          <PosterLightboxModal
            isOpen={isPosterOpen}
            src={posterSrc}
            alt={`${project.title} poster`}
            title={project.title}
            fallbackUrl={externalCtaUrl}
            fallbackLabel={externalCtaLabel}
            onClose={() => setIsPosterOpen(false)}
          />
        )}

        <ExternalLinkConfirmModal
          isOpen={isCtaConfirmOpen}
          url={externalCtaUrl}
          label={externalCtaLabel}
          twoStep={false}
          source="cta"
          onClose={() => setIsCtaConfirmOpen(false)}
        />
      </CardStyleWrapper>
    </BlurFade>
  );
}
