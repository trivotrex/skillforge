'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { CampusStamp } from '@/components/ui/CampusStamp';
import { useAuth } from '@/context/AuthContext';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isProjectBoosted, isProjectPro } from '@/lib/subscription';
import { HERO_OPPORTUNITY_TRACKS, type HeroOpportunityTrack } from '@/lib/taxonomy';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { useLanguage, type AppLanguage } from '@/context/LanguageContext';
import { getLocaleTag, translateCategory, translateHeroTrack } from '@/lib/i18n';
import type { ProjectWithRoles, RoleNeeded } from '@/types/database';

const HERO_CAMPUSES = [
  { id: 'univ-ui', code: 'UI' },
  { id: 'univ-itb', code: 'ITB' },
  { id: 'univ-ugm', code: 'UGM' },
  { id: 'univ-binus', code: 'BINUS' },
  { id: 'univ-ub', code: 'UB' },
  { id: 'univ-its', code: 'ITS' },
] as const;

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

function formatHeroDeadline(iso: string | undefined, language: AppLanguage): string {
  const isId = language === 'id';
  if (!iso) return isId ? 'Fleksibel' : 'Rolling';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return isId ? 'Fleksibel' : 'Rolling';
  const formatted = new Intl.DateTimeFormat(getLocaleTag(language), {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
  return isId ? `Tutup ${formatted}` : `Closes ${formatted}`;
}

function getCardSignalMeta(
  project: ProjectWithRoles,
  role: RoleNeeded | null,
  universityShortName: string | undefined,
  isId: boolean
): string {
  if (role && role.required_skills.length > 0) {
    return role.required_skills.slice(0, 2).join(' · ');
  }

  const meta = project.competition_meta;
  if (meta) {
    const parts: string[] = [];
    if (meta.sub_track) parts.push(meta.sub_track);
    else if (meta.keywords && meta.keywords.length > 0) parts.push(...meta.keywords.slice(0, 2));

    if (parts.length < 2 && meta.location_label) {
      parts.push(meta.location_label);
    } else if (parts.length < 2 && meta.team_capacity) {
      parts.push(meta.team_capacity);
    }

    if (parts.length > 0) {
      return parts.slice(0, 2).join(' · ');
    }
  }

  if (project.is_cross_campus) {
    return universityShortName
      ? `${universityShortName} · ${isId ? 'Terbuka Nasional' : 'Open National'}`
      : isId
        ? 'Terbuka Nasional'
        : 'Open National';
  }

  if (project.time_commitment) {
    return universityShortName
      ? `${universityShortName} · ${project.time_commitment}`
      : project.time_commitment;
  }

  return universityShortName
    ? `${universityShortName} · ${isId ? 'Terbuka' : 'Open'}`
    : 'UI · ITB · UGM';
}

interface RevolvingHeroProps {
  projects: ProjectWithRoles[] | null;
  isLoading?: boolean;
  onSelectCampus: (universityId: string) => void;
  onSearchBoard: (params: { query: string; track: HeroOpportunityTrack }) => void;
}

export function RevolvingHero({
  projects,
  isLoading = false,
  onSelectCampus,
  onSearchBoard,
}: RevolvingHeroProps) {
  const { profile } = useAuth();
  const { language, isId } = useLanguage();
  const reduced = useReducedMotion();
  const [heroQuery, setHeroQuery] = useState('');
  const [heroTrack, setHeroTrack] = useState<HeroOpportunityTrack>('all');
  const [activePreviewIndex, setActivePreviewIndex] = useState(0);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  const profileSkills = useMemo(() => profile?.skill_tags ?? [], [profile?.skill_tags]);

  const { heroCards, openRoleTotal, activeProjectTotal, activeCampusCount } = useMemo(() => {
    if (!projects || projects.length === 0) {
      return {
        heroCards: [] as Array<{ project: ProjectWithRoles; role: RoleNeeded | null }>,
        openRoleTotal: 0,
        activeProjectTotal: 0,
        activeCampusCount: HERO_CAMPUSES.length,
      };
    }

    const roleCandidates: Array<{ project: ProjectWithRoles; role: RoleNeeded | null }> = [];
    const openProjects: ProjectWithRoles[] = [];
    const campuses = new Set<string>();

    for (const project of projects) {
      if (project.status !== 'Open') continue;
      openProjects.push(project);
      if (project.university_id) campuses.add(project.university_id);
      for (const role of project.roles) {
        if (role.status === 'Open') {
          roleCandidates.push({ project, role });
        }
      }
    }

    const sortByPriority = (
      a: { project: ProjectWithRoles },
      b: { project: ProjectWithRoles }
    ) => {
      const boostDiff = Number(isProjectBoosted(b.project)) - Number(isProjectBoosted(a.project));
      if (boostDiff !== 0) return boostDiff;
      const proDiff = Number(isProjectPro(b.project)) - Number(isProjectPro(a.project));
      if (proDiff !== 0) return proDiff;
      return new Date(b.project.created_at).getTime() - new Date(a.project.created_at).getTime();
    };

    roleCandidates.sort(sortByPriority);

    const fallbackProjects = openProjects
      .map((project) => ({ project, role: null as RoleNeeded | null }))
      .sort(sortByPriority);

    const resolvedCards =
      roleCandidates.length > 0 ? roleCandidates.slice(0, 3) : fallbackProjects.slice(0, 3);

    return {
      heroCards: resolvedCards,
      openRoleTotal: roleCandidates.length,
      activeProjectTotal: openProjects.length,
      activeCampusCount: Math.max(campuses.size, HERO_CAMPUSES.length),
    };
  }, [projects]);

  const safeIndex =
    heroCards.length > 0
      ? ((activePreviewIndex % heroCards.length) + heroCards.length) % heroCards.length
      : 0;
  const activeOpening = heroCards[safeIndex] ?? null;

  const activeUniversity = useMemo(() => {
    if (!activeOpening) return null;
    return (
      activeOpening.project.university ||
      PRESEEDED_UNIVERSITIES.find((item) => item.id === activeOpening.project.university_id) ||
      null
    );
  }, [activeOpening]);

  const activeMatch = useMemo(() => {
    if (!activeOpening?.role) return null;
    if (profileSkills.length === 0) return null;
    return calculateSkillMatch(profileSkills, activeOpening.role.required_skills);
  }, [activeOpening, profileSkills]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearchBoard({ query: heroQuery.trim(), track: heroTrack });
  };

  const handlePrevPreview = () => {
    if (heroCards.length <= 1) return;
    setActivePreviewIndex((prev) => (prev - 1 + heroCards.length) % heroCards.length);
  };

  const handleNextPreview = () => {
    if (heroCards.length <= 1) return;
    setActivePreviewIndex((prev) => (prev + 1) % heroCards.length);
  };

  const handleCardPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || event.pointerType !== 'mouse' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: Number((-y * 5).toFixed(2)),
      rotateY: Number((x * 6).toFixed(2)),
    });
  };

  const handleCardPointerLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  const liveCountLabel =
    openRoleTotal > 0
      ? isId
        ? `${openRoleTotal} peran terbuka`
        : `${openRoleTotal} open roles`
      : activeProjectTotal > 0
        ? isId
          ? `${activeProjectTotal} peluang aktif`
          : `${activeProjectTotal} live opportunities`
        : isId
          ? 'Peluang kampus aktif'
          : 'Live campus opportunities';

  return (
    <section
      id="hero"
      className="relative isolate overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
    >
      {/* Subtle architectural drafting grid + warm studio spotlight for focal depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.42]"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--border-subtle) 1px, transparent 1px), linear-gradient(to bottom, var(--border-subtle) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage:
            'radial-gradient(ellipse 82% 72% at 50% 34%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.35) 60%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 82% 72% at 50% 34%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.35) 60%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[440px]"
        style={{
          background:
            'radial-gradient(ellipse 52% 60% at 50% 38%, color-mix(in srgb, var(--sf-action) 9%, transparent) 0%, transparent 72%)',
        }}
      />

      <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center px-4 pt-7 pb-8 sm:px-6 sm:pt-9 sm:pb-10 lg:pt-10 lg:pb-12">
        {/* Action-oriented stark display headline with vermilion focal word */}
        <h1 className="sf-hero-heading select-none text-center text-[clamp(2.85rem,9.2vw,6.25rem)] font-bold leading-[0.94] tracking-[-0.04em] text-[var(--text-primary)]">
          {isId ? (
            <>
              TEMUKAN <span className="text-[var(--sf-action)]">TIMMU</span>
            </>
          ) : (
            <>
              FIND YOUR <span className="text-[var(--sf-action)]">CREW</span>
            </>
          )}
        </h1>

        {/* Featured Listing Card Deck — cleanly stacked with subtle peeking deck layers */}
        <div
          className="relative mt-5 w-full max-w-[496px] sm:mt-6"
          style={{ perspective: '1000px' }}
        >
          {heroCards.length > 1 && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 -bottom-2.5 h-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 -bottom-1.5 h-8 rounded-2xl border border-[var(--border-strong)]/60 bg-[var(--bg-surface)]/90"
              />
            </>
          )}
          <motion.div
            ref={cardRef}
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
            animate={
              reduced
                ? undefined
                : {
                    rotateX: tilt.rotateX,
                    rotateY: tilt.rotateY,
                  }
            }
            transition={{ type: 'spring', stiffness: 260, damping: 24, mass: 0.6 }}
            className="sf-hero-card-shadow relative overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-5"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Crisp vermilion top hairline framing the featured card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, var(--sf-action) 25%, var(--sf-action) 75%, transparent 100%)',
              }}
            />
            {isLoading && projects === null ? (
              <div
                className="space-y-3.5"
                aria-busy="true"
                aria-label={isId ? 'Memuat peran terbuka' : 'Loading open roles'}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="sf-shimmer h-5 w-24 rounded-md" />
                  <div className="sf-shimmer h-4 w-20 rounded" />
                </div>
                <div className="sf-shimmer h-6 w-4/5 rounded" />
                <div className="sf-shimmer h-4 w-2/3 rounded" />
                <div className="flex items-center justify-between pt-2">
                  <div className="sf-shimmer h-4 w-32 rounded" />
                  <div className="sf-shimmer h-8 w-24 rounded-md" />
                </div>
              </div>
            ) : activeOpening ? (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeOpening.role?.id ?? activeOpening.project.id}
                  initial={reduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: EASE_OUT }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CampusStamp code={activeUniversity?.short_name} />
                      <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                        {translateCategory(activeOpening.project.category, language)}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium tabular-nums text-[var(--text-muted)]">
                      <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {formatHeroDeadline(activeOpening.project.application_deadline, language)}
                    </span>
                  </div>

                  <Link
                    href={`/projects/${activeOpening.project.id}`}
                    className="group mt-3.5 block focus-visible:outline-none"
                  >
                    <h2 className="text-lg font-semibold leading-snug tracking-[-0.02em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--sf-action)] sm:text-xl">
                      {activeOpening.role
                        ? activeOpening.role.role_title
                        : activeOpening.project.title}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {activeOpening.role
                        ? activeOpening.project.title
                        : activeOpening.project.description}
                    </p>
                  </Link>

                  {activeOpening.role && activeOpening.role.required_skills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {activeOpening.role.required_skills.slice(0, 4).map((skill) => {
                        const isMatched = activeMatch?.matchedSkills.includes(skill);
                        return (
                          <span
                            key={skill}
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                              isMatched
                                ? 'border-[var(--sf-emerald)]/35 bg-[var(--sf-emerald)]/10 text-[var(--sf-emerald-soft)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {skill}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Footer: High-signal metadata + downgraded neutral text/outline link */}
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
                    <div className="min-w-0">
                      {activeMatch ? (
                        <span className="inline-flex items-baseline gap-1.5 tabular-nums text-[var(--sf-emerald-soft)]">
                          <strong className="text-sm font-semibold">
                            {activeMatch.scorePercentage}%
                          </strong>
                          <span className="text-xs font-medium">
                            {isId ? 'cocok dengan skillmu' : 'skill match'}
                          </span>
                        </span>
                      ) : (
                        <span className="block truncate text-xs font-medium text-[var(--text-secondary)]">
                          {getCardSignalMeta(
                            activeOpening.project,
                            activeOpening.role,
                            activeUniversity?.short_name,
                            isId
                          )}
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/projects/${activeOpening.project.id}`}
                      className="group inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]/40 hover:bg-[var(--bg-inset)]"
                    >
                      <span>
                        {activeOpening.role
                          ? isId
                            ? 'Lihat peran'
                            : 'View role'
                          : isId
                            ? 'Lihat peluang'
                            : 'View listing'}
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            ) : (
              <div className="py-3 text-center">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {isId ? 'Belum ada lowongan aktif saat ini' : 'No open roles posted yet'}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {isId
                    ? 'Buka lowongan pertama untuk kepanitiaan atau tim kompetisimu.'
                    : 'Post the first role for your campus committee or competition team.'}
                </p>
                <Link
                  href="/projects/create"
                  className="sf-btn-secondary mt-3 inline-flex h-9 rounded-lg px-4 text-xs"
                >
                  {isId ? 'Buka lowongan' : 'Post an opening'}
                </Link>
              </div>
            )}

            {/* Interactive pager with prev/next chevrons + 1/3 counter + dots */}
            {heroCards.length > 1 && (
              <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handlePrevPreview}
                    aria-label={isId ? 'Peluang sebelumnya' : 'Previous featured listing'}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-[var(--text-secondary)] transition-colors hover:border-[var(--border-subtle)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="min-w-[34px] text-center font-mono text-[11px] font-medium tabular-nums text-[var(--text-muted)]">
                    {safeIndex + 1} / {heroCards.length}
                  </span>
                  <button
                    type="button"
                    onClick={handleNextPreview}
                    aria-label={isId ? 'Peluang berikutnya' : 'Next featured listing'}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-[var(--text-secondary)] transition-colors hover:border-[var(--border-subtle)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div
                  className="flex items-center gap-1"
                  role="tablist"
                  aria-label={isId ? 'Pratinjau peluang unggulan' : 'Featured listing previews'}
                >
                  {heroCards.map(({ project, role }, idx) => {
                    const isCurrent = idx === safeIndex;
                    return (
                      <button
                        key={role?.id ?? project.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={
                          isId ? `Tampilkan peluang ${idx + 1}` : `Show listing ${idx + 1}`
                        }
                        onClick={() => setActivePreviewIndex(idx)}
                        className="inline-flex h-7 min-w-[24px] items-center justify-center rounded-md px-1 transition-colors hover:bg-[var(--bg-inset)]"
                      >
                        <span
                          className={`block h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                            isCurrent
                              ? 'w-5 bg-[var(--sf-action)]'
                              : 'w-1.5 bg-[var(--border-strong)]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {/* Humanized two-sided subheadline sitting tightly below the card */}
        <p className="mt-5 max-w-[560px] text-center text-[15px] leading-relaxed text-[var(--text-secondary)] sm:text-base">
          {isId
            ? 'Temukan peran terbuka atau rekrut rekan mahasiswa terverifikasi untuk kepanitiaan, organisasi, dan kompetisi.'
            : 'Discover open roles or recruit verified student teammates for committees, organizations, and competitions.'}
        </p>

        {/* Primary solid-orange CTA + Neutral outline secondary CTA */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#opportunities-board"
            className="sf-btn-primary h-11 rounded-lg px-5 text-sm"
          >
            {isId ? 'Jelajahi peran terbuka' : 'Browse open roles'}
          </a>
          <Link
            href="/projects/create"
            className="sf-btn-secondary h-11 rounded-lg px-5 text-sm"
          >
            {isId ? 'Buka lowongan' : 'Post an opening'}
          </Link>
        </div>

        {/* Elevated Trust & Live Stats Bar directly beneath CTAs */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center text-sm font-medium text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
            <span>
              {isId
                ? 'Khusus mahasiswa terverifikasi .ac.id & .edu'
                : 'Verified .ac.id & .edu students only'}
            </span>
          </span>
          <span aria-hidden="true" className="text-[var(--text-muted)]">
            ·
          </span>
          <span className="tabular-nums">{liveCountLabel}</span>
          <span aria-hidden="true" className="text-[var(--text-muted)]">
            ·
          </span>
          <span className="tabular-nums">
            {isId
              ? `${activeCampusCount} kampus terhubung`
              : `${activeCampusCount} campuses connected`}
          </span>
        </div>

        {/* Quiet Frosted Glass Search Dock — dark ink submit so Browse open roles stays the sole orange CTA */}
        <div className="mt-6 w-full max-w-3xl space-y-2.5">
          <form
            onSubmit={handleSubmit}
            className="sf-glass rounded-xl p-1.5 transition-colors focus-within:border-[var(--border-strong)]"
          >
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
              <div className="relative flex min-w-0 flex-1 items-center">
                <Search
                  className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={heroQuery}
                  onChange={(event) => setHeroQuery(event.target.value)}
                  placeholder={isId ? 'Cari peran atau skill' : 'Search'}
                  aria-label={
                    isId ? 'Cari peran, acara, atau skill' : 'Search roles, events, or skills'
                  }
                  className="sf-input-plain h-11 w-full min-w-0 pl-9 pr-9 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none sm:h-10 sm:text-sm"
                />
                <AnimatePresence>
                  {heroQuery.length > 0 && (
                    <motion.button
                      type="button"
                      initial={reduced ? false : { opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduced ? undefined : { opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.14, ease: EASE_OUT }}
                      onClick={() => setHeroQuery('')}
                      aria-label={isId ? 'Hapus pencarian' : 'Clear search'}
                      className="absolute right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>

              <span
                aria-hidden="true"
                className="hidden h-6 w-px shrink-0 bg-[var(--border-subtle)] sm:block"
              />

              <div className="flex items-center gap-1.5">
                <CustomSelect
                  size="md"
                  variant="inset"
                  searchable={false}
                  value={heroTrack}
                  onChange={(val) => setHeroTrack(val as HeroOpportunityTrack)}
                  options={HERO_OPPORTUNITY_TRACKS.map((track) => ({
                    value: track.value,
                    label: translateHeroTrack(track.value, language),
                  }))}
                  ariaLabel={
                    isId ? 'Filter berdasarkan jenis peluang' : 'Filter by opportunity type'
                  }
                  className="min-w-0 flex-1 rounded-lg sm:w-48 sm:flex-none"
                />

                <button
                  type="submit"
                  className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-[var(--text-primary)] px-4 text-xs font-semibold text-[var(--bg-canvas)] transition-opacity hover:opacity-90 active:scale-[0.98] sm:h-10 sm:text-sm"
                >
                  {isId ? 'Cari' : 'Search'}
                </button>
              </div>
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
            <span>{isId ? 'Kampus:' : 'Campuses:'}</span>
            {HERO_CAMPUSES.map((campus) => (
              <button
                key={campus.id}
                type="button"
                onClick={() => onSelectCampus(campus.id)}
                className="min-h-[32px] px-1 font-medium text-[var(--text-secondary)] underline-offset-4 transition-colors hover:text-[var(--text-primary)] hover:underline"
              >
                {campus.code}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
