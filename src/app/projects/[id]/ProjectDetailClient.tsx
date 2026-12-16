'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ProjectWithRoles, RoleNeeded, Application } from '@/types/database';
import { dataService, supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { getLocaleTag } from '@/lib/i18n';
import { RoleApplyModal } from '@/components/RoleApplyModal';
import { ProjectEditorModal } from '@/components/ProjectEditorModal';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { CompetitionMetaPanel } from '@/components/ui/CompetitionMetaPanel';
import { ExternalLinkConfirmModal } from '@/components/ui/ExternalLinkConfirmModal';
import { InteractivePosterFrame } from '@/components/ui/InteractivePosterFrame';
import { PosterLightboxModal } from '@/components/ui/PosterLightboxModal';
import { sanitizeExternalUrl } from '@/lib/posterQr';
import { ScrollReveal } from '@/components/ScrollReveal';
import { SmartMatchBadge } from '@/components/SmartMatchBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/ToastProvider';
import { ProjectCover } from '@/components/ProjectCover';
import { TierBadge } from '@/components/subscription/TierBadge';
import { ProProjectPill } from '@/components/subscription/ProProjectPill';
import { BoostProjectModal } from '@/components/BoostProjectModal';
import { ProfileAvatar } from '@/components/profile/ProfileMedia';
import { CampusStamp } from '@/components/ui/CampusStamp';
import { CategoryPill } from '@/components/ui/CategoryPill';
import { DashboardListSkeleton, ProfileHeaderSkeleton } from '@/components/ui/skeletons';
import { useSubscription } from '@/hooks/useSubscription';
import { isProjectBoosted, isProjectPro } from '@/lib/subscription';
import { isValidMediaUrl } from '@/lib/mediaUpload';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { getCachedProject, clearCachedProject } from '@/lib/projectCache';
import {
  APPLICATION_REQUIREMENT_META,
  normalizeApplicantRequirements,
} from '@/lib/profileRequirements';
import {
  Calendar,
  Clock,
  Users,
  ChevronLeft,
  Briefcase,
  AlertCircle,
  ExternalLink,
  CheckCircle,
  Globe2,
  Send,
  ArrowRight,
  Trash2,
  Undo2,
  Lock,
  Settings,
  Zap,
  BadgeCheck,
  Pin,
  Maximize2,
  FileImage,
} from 'lucide-react';

function ProjectDetailContent() {
  const params = useParams();
  const id = params?.id as string;

  const router = useRouter();
  const { user, profile, isAdmin } = useAuth();
  const { language, isId } = useLanguage();
  const { notify } = useToast();
  const { isPlusOrHigher, openUpgradeModal } = useSubscription();
  const cachedProject = getCachedProject(id);
  const [project, setProject] = useState<ProjectWithRoles | null>(cachedProject);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [userApplications, setUserApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(!cachedProject);

  // Modals
  const [selectedRole, setSelectedRole] = useState<RoleNeeded | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [isProjectEditorOpen, setIsProjectEditorOpen] = useState(false);
  const [isBoostModalOpen, setIsBoostModalOpen] = useState(false);
  const [isPosterLightboxOpen, setIsPosterLightboxOpen] = useState(false);
  const [isCtaConfirmOpen, setIsCtaConfirmOpen] = useState(false);

  const loadProject = useCallback(async () => {
    if (!id) return;
    const cached = getCachedProject(id);
    if (cached) {
      setProject(cached);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }
    try {
      const data = await dataService.getProjectById(id);
      if (data) {
        setProject(data);
        clearCachedProject(id);
      } else if (cached) {
        setProject(cached);
      }
    } catch (err) {
      console.error('Failed to load project detail', err);
      if (!cached) setProject(null);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  const loadUserApps = useCallback(async () => {
    if (!user) {
      setUserApplications([]);
      return;
    }
    try {
      const apps = await dataService.getUserApplications(user.id);
      setUserApplications(apps);
    } catch (err) {
      console.error('Error loading user applications', err);
    }
  }, [user]);

  useEffect(() => {
    loadProject();
    loadUserApps();
  }, [loadProject, loadUserApps]);

  const handleDeleteProject = async () => {
    if (!project) return;
    try {
      setIsDeleting(true);
      if (isAdmin && user?.id !== project.creator_id) {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token) {
          throw new Error(
            isId
              ? 'Sesi admin berakhir. Silakan masuk kembali.'
              : 'Admin session expired. Please sign in again.'
          );
        }
        const res = await fetch('/api/admin/manage', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            action: 'delete_project',
            projectId: project.id,
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          throw new Error(data?.error || (isId ? 'Penghapusan admin gagal.' : 'Admin delete failed.'));
        }
      } else {
        await dataService.deleteProject(project.id);
      }
      notify({
        title: isId ? 'Proyek dihapus' : 'Project deleted',
        description: isId
          ? `${project.title} dan riwayat lamarannya telah dihapus.`
          : `${project.title} and its application history were removed.`,
        tone: 'success',
      });
      router.push('/dashboard');
    } catch (err) {
      console.error('Failed to delete project', err);
      notify({
        title: isId ? 'Gagal menghapus proyek' : 'Could not delete project',
        description: isId ? 'Silakan coba lagi sebentar lagi.' : 'Please try again in a moment.',
        tone: 'error',
      });
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex-1 bg-[var(--sf-canvas)] text-[var(--sf-foreground)]">
        <div className="container mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
          <ProfileHeaderSkeleton />
          <DashboardListSkeleton rows={3} />
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex-1 bg-[var(--sf-canvas)] text-[var(--sf-foreground)]">
        <div className="container mx-auto max-w-lg space-y-4 px-4 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--sf-border)] bg-[var(--sf-surface)] text-[var(--sf-text-muted)]">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-medium text-[var(--sf-foreground)]">
            {isId ? 'Proyek Tidak Ditemukan' : 'Project Not Found'}
          </h2>
          <p className="text-xs text-[var(--sf-text-muted)]">
            {isId
              ? 'Postingan rekrutmen yang diminta mungkin telah dihapus atau tidak ada.'
              : 'The requested recruitment post may have been removed or does not exist.'}
          </p>
          <Link href="/opportunities" className="sf-btn-primary h-10 rounded-md text-xs">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {isId ? 'Kembali ke Papan Proyek' : 'Back to Projects Board'}
          </Link>
        </div>
      </div>
    );
  }

  const isCreator = user?.id === project.creator_id;
  const canManageProject = isCreator || isAdmin;
  const userSkills = profile?.skill_tags || [];

  const getApplicationForRole = (roleId: string) => {
    return userApplications.find((a) => a.role_id === roleId);
  };

  const univ =
    project.university || PRESEEDED_UNIVERSITIES.find((u) => u.id === project.university_id);
  const boostedProject = isProjectBoosted(project);
  const proProject = isProjectPro(project);
  const localeTag = getLocaleTag(language);
  const boostExpiryLabel =
    boostedProject && project.boosted_until
      ? new Date(project.boosted_until).toLocaleDateString(localeTag, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : null;
  const creatorTier = project.owner_tier ?? project.creator?.subscription_tier ?? 'free';
  const deadlineLabel = project.application_deadline
    ? new Date(project.application_deadline).toLocaleDateString(localeTag, {
        month: 'short',
        day: 'numeric',
      })
    : isId
      ? 'Terbuka bergulir'
      : 'Open rolling';

  const remoteBannerUrl = [project.banner_url, project.cover_seed].find((candidate) =>
    isValidMediaUrl(candidate)
  );
  const remotePosterUrl = isValidMediaUrl(project.poster_url)
    ? project.poster_url.trim()
    : null;
  const externalCtaUrl = sanitizeExternalUrl(
    project.cta_url || project.competition_meta?.registration_url
  );
  const externalCtaLabel =
    project.cta_label?.trim() || (isId ? 'Daftar Sekarang' : 'Register Now');

  return (
    <div className="sf-project-settle min-h-screen bg-[var(--sf-canvas)] text-[var(--sf-foreground)]">
      <div className="container mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Back Link */}
        <Link
          href="/opportunities"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--sf-text-muted)] transition-colors hover:text-[var(--sf-action)]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          {isId ? 'Kembali ke Papan Proyek' : 'Back to Projects Board'}
        </Link>

        {/* Editorial Top Header & Optional Cover Banner */}
        <ScrollReveal>
          <article className="mt-6 space-y-6">
            {/* Highlight / Status Notice Line (flat) */}
            {(project.is_pinned || project.is_official || boostedProject || proProject) && (
              <div className="flex flex-wrap items-center gap-2">
                {project.is_pinned && (
                  <span className="inline-flex items-center gap-1 rounded border border-[var(--sf-action)]/40 bg-[var(--sf-action-bg)]/10 px-2 py-0.5 text-xs font-medium text-[var(--sf-action)]">
                    <Pin className="h-3 w-3" aria-hidden="true" />
                    {isId ? 'Disematkan' : 'Pinned'}
                  </span>
                )}
                {project.is_official && (
                  <span className="inline-flex items-center gap-1 rounded border border-[var(--sf-emerald)]/40 bg-[var(--sf-emerald)]/10 px-2 py-0.5 text-xs font-medium text-[var(--sf-emerald-soft)]">
                    <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                    {project.official_label || (isId ? 'Resmi' : 'Official')}
                  </span>
                )}
                {boostedProject && (
                  <span className="inline-flex items-center gap-1 rounded border border-[var(--sf-gold)]/45 bg-[var(--sf-gold)]/12 px-2 py-0.5 text-xs font-medium text-[var(--sf-gold)]">
                    <Zap className="h-3 w-3" aria-hidden="true" />
                    {isId ? 'Di-boost' : 'Boosted'}
                  </span>
                )}
                {proProject && <ProProjectPill />}
                <span className="text-xs text-[var(--sf-text-muted)]">
                  {boostedProject
                    ? isId
                      ? `Disematkan di bagian atas Jelajahi & Peluang${boostExpiryLabel ? ` hingga ${boostExpiryLabel}` : ''}`
                      : `Pinned at the top of Explore & Opportunities${boostExpiryLabel ? ` until ${boostExpiryLabel}` : ''}`
                    : isId
                      ? 'Didorong ke Peran Unggulan di atas proyek standar'
                      : 'Highlighted in Featured Roles above standard projects'}
                </span>
              </div>
            )}

            {/* Cover Banner (only render wide cover when banner exists OR neither banner nor poster exists) */}
            {(remoteBannerUrl || !remotePosterUrl) && (
              <div className="overflow-hidden rounded-lg border border-[var(--sf-border)]">
                <ProjectCover
                  seed={project.banner_url || project.cover_seed || project.id}
                  bannerUrl={project.banner_url}
                  alt={project.title}
                  campusCode={univ?.short_name}
                  category={project.category}
                  className="aspect-[16/5] w-full"
                />
              </div>
            )}

            {/* Metadata Badges + Posted Date */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {univ && <CampusStamp code={univ.short_name} city={univ.name} size="md" />}
                {project.is_cross_campus && (
                  <span className="inline-flex items-center gap-1 rounded border border-[var(--sf-action)]/35 bg-[var(--sf-action-bg)]/10 px-2 py-0.5 text-xs font-medium text-[var(--sf-action)]">
                    <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {isId ? 'Lintas Kampus' : 'Cross-Campus'}
                  </span>
                )}
                <CategoryPill category={project.category} />
                <StatusBadge status={project.status} size="md" />
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs tabular-nums text-[var(--sf-text-muted)]">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {isId ? 'Diposting' : 'Posted'}{' '}
                {new Date(project.created_at).toLocaleDateString(localeTag)}
              </span>
            </div>

            {/* Title & Flat Inline Creator Byline */}
            <div className="space-y-4">
              <h1 className="text-2xl font-medium leading-tight tracking-tight text-[var(--sf-foreground)] sm:text-4xl">
                {project.title}
              </h1>

              {/* Flat Byline Row (No Nested Card) */}
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={`/profile/${project.creator_id}`}
                  aria-label={
                    isId
                      ? `Lihat profil ${project.creator?.full_name || 'pembuat'}`
                      : `View ${project.creator?.full_name || 'creator'}'s profile`
                  }
                  className="shrink-0 transition-opacity hover:opacity-90"
                >
                  <ProfileAvatar
                    url={
                      profile?.id === project.creator_id
                        ? profile.avatar_url || project.creator?.avatar_url
                        : project.creator?.avatar_url
                    }
                    name={project.creator?.full_name}
                    size={36}
                    className="rounded-full"
                  />
                </Link>
                <div className="min-w-0 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/profile/${project.creator_id}`}
                      className="text-sm font-semibold text-[var(--sf-foreground)] transition-colors hover:text-[var(--sf-action)] hover:underline"
                    >
                      {project.creator?.full_name || (isId ? 'Mahasiswa Kampus' : 'Campus Student')}
                    </Link>
                    <TierBadge tier={creatorTier} />
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[var(--sf-text-muted)]">
                    <span>
                      {project.creator?.major ||
                        (isId ? 'Mahasiswa Universitas' : 'University Student')}
                    </span>
                    {project.creator?.cohort_year && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {isId
                            ? `Angkatan ${project.creator.cohort_year}`
                            : `Class of ${project.creator.cohort_year}`}
                        </span>
                      </>
                    )}
                    {project.creator?.portfolio_url && (
                      <>
                        <span aria-hidden="true">·</span>
                        <a
                          href={project.creator.portfolio_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[var(--sf-action)] hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          {isId ? 'Portofolio' : 'Portfolio'}
                        </a>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Creator / Admin Management Strip (flat tonal bar, preserves BAYAR GG QRIS Boost) */}
            {canManageProject && (
              <div className="flex flex-col justify-between gap-3 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] px-4 py-3.5 text-xs sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-2 text-[var(--sf-foreground)]">
                  <Briefcase className="h-4 w-4 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
                  <span>
                    {isCreator ? (
                      isId ? (
                        <>
                          <strong className="font-semibold">Kamu adalah pemimpin proyek ini.</strong>{' '}
                          Kelola lamaran masuk di dasbormu.
                        </>
                      ) : (
                        <>
                          <strong className="font-semibold">You are the project leader.</strong>{' '}
                          Manage incoming applications in your dashboard.
                        </>
                      )
                    ) : isId ? (
                      <>
                        <strong className="font-semibold">Pengelolaan proyek aktif.</strong> Kamu
                        dapat mengedit, mem-boost, atau menghapus proyek ini.
                      </>
                    ) : (
                      <>
                        <strong className="font-semibold">Project management active.</strong> You can
                        edit, boost, or delete this project.
                      </>
                    )}
                  </span>
                  {boostedProject && (
                    <span className="inline-flex items-center gap-1 rounded border border-[var(--sf-gold)]/45 bg-[var(--sf-gold)]/12 px-2 py-0.5 text-xs font-semibold text-[var(--sf-gold)]">
                      <Zap className="h-3 w-3" aria-hidden="true" />
                      {boostExpiryLabel
                        ? isId
                          ? `Di-boost hingga ${boostExpiryLabel}`
                          : `Boosted until ${boostExpiryLabel}`
                        : isId
                          ? 'Di-boost'
                          : 'Boosted'}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {project.status === 'Open' && (
                    <button
                      type="button"
                      onClick={() => setIsBoostModalOpen(true)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--sf-gold)]/45 bg-[var(--sf-gold)]/12 px-3 text-xs font-semibold text-[var(--sf-gold)] transition-colors hover:bg-[var(--sf-gold)]/20 cursor-pointer"
                    >
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                      {isAdmin
                        ? boostedProject
                          ? isId
                            ? 'Perpanjang Boost · Gratis'
                            : 'Extend Boost · Free'
                          : isId
                            ? 'Boost Proyek · Gratis'
                            : 'Boost Project · Free'
                        : boostedProject
                          ? isId
                            ? 'Perpanjang Boost · Rp 20.000'
                            : 'Extend Boost · Rp 20.000'
                          : isId
                            ? 'Boost Proyek · Rp 20.000'
                            : 'Boost Project · Rp 20.000'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsProjectEditorOpen(true)}
                    className="sf-btn-secondary h-8 rounded-md bg-[var(--sf-surface)] px-3 text-xs cursor-pointer"
                  >
                    <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                    {isId ? 'Edit Proyek' : 'Edit Project'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--sf-maroon)]/35 bg-[var(--sf-maroon)]/10 px-3 text-xs font-semibold text-[var(--sf-maroon)] transition-colors hover:bg-[var(--sf-maroon)]/18 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {isId ? 'Hapus' : 'Delete'}
                  </button>
                  <Link
                    href="/dashboard"
                    className="sf-link-inline px-1 text-xs text-[var(--sf-action)]"
                  >
                    {isId ? 'Dasbor' : 'Dashboard'}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}

            {/* Main Brief + Optional Uncropped Portrait Poster Split */}
            <div
              className={`border-t border-[var(--sf-border)] pt-6 ${
                remotePosterUrl ? 'grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start' : ''
              }`}
            >
              <div className="space-y-6">
                {/* Description */}
                <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--sf-text-muted)] sm:text-base">
                  {project.description}
                </p>

                {/* Flat Hairline Metadata Grid (zero nested tiles) */}
                <dl className="grid grid-cols-2 divide-y divide-[var(--sf-border)] border-y border-[var(--sf-border)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  <div className="py-3.5 pr-4">
                    <dt className="flex items-center gap-1.5 text-xs text-[var(--sf-text-muted)]">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {isId ? 'Daftar sebelum' : 'Apply by'}
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-[var(--sf-foreground)]">
                      {deadlineLabel}
                    </dd>
                  </div>
                  <div className="py-3.5 sm:px-4">
                    <dt className="flex items-center gap-1.5 text-xs text-[var(--sf-text-muted)]">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {isId ? 'Komitmen' : 'Commitment'}
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-[var(--sf-foreground)]">
                      {project.time_commitment || (isId ? 'Fleksibel' : 'Flexible')}
                    </dd>
                  </div>
                  <div className="col-span-2 py-3.5 sm:col-span-1 sm:pl-4">
                    <dt className="flex items-center gap-1.5 text-xs text-[var(--sf-text-muted)]">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      {isId ? 'Ukuran tim' : 'Team size'}
                    </dt>
                    <dd className="mt-1 text-sm font-medium tabular-nums text-[var(--sf-foreground)]">
                      {project.team_size
                        ? isId
                          ? `${project.team_size} mahasiswa`
                          : `${project.team_size} students`
                        : isId
                          ? 'Tim kecil'
                          : 'Small team'}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Uncropped Portrait Poster Frame with Clickable QR (2-step) + Register Now Fallback */}
              {remotePosterUrl && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[var(--sf-text-muted)]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--sf-foreground)]">
                      <FileImage className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
                      {isId ? 'Poster / Flyer' : 'Event Poster / Flyer'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsPosterLightboxOpen(true)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sf-action)] hover:underline cursor-pointer"
                    >
                      <Maximize2 className="h-3 w-3" aria-hidden="true" />
                      {isId ? 'Perbesar' : 'Zoom'}
                    </button>
                  </div>
                  <InteractivePosterFrame
                    src={remotePosterUrl}
                    alt={`${project.title} poster`}
                    title={project.title}
                    fallbackUrl={externalCtaUrl}
                    fallbackLabel={externalCtaLabel}
                    imgClassName="max-h-[460px]"
                    onOpenLightbox={() => setIsPosterLightboxOpen(true)}
                  />
                </div>
              )}
            </div>

            {/* Custom Action Button Banner when creator provided a custom CTA link */}
            {project.cta_url && externalCtaUrl && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--sf-border-strong)] bg-[var(--sf-surface)] px-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--sf-foreground)]">
                    {isId ? 'Tautan Aksi Resmi' : 'External Action Link'}
                  </p>
                  <p className="truncate font-mono text-xs text-[var(--sf-text-muted)]">
                    {externalCtaUrl}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCtaConfirmOpen(true)}
                  className="sf-btn-primary inline-flex h-9 shrink-0 items-center gap-1.5 px-4 text-xs font-semibold cursor-pointer"
                >
                  <span>{externalCtaLabel}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {project.competition_meta && (
              <div className="pt-2">
                <CompetitionMetaPanel meta={project.competition_meta} variant="full" />
              </div>
            )}
          </article>
        </ScrollReveal>

        {/* Open Roles Section — or Poster-Only Showcase Action Strip */}
        {project.roles.length === 0 && remotePosterUrl ? (
          <section className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--sf-border-strong)] bg-[var(--sf-surface)] p-5">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--sf-foreground)]">
                <FileImage className="h-4 w-4 text-[var(--sf-action)]" aria-hidden="true" />
                {isId ? 'Postingan khusus poster' : 'Poster-only announcement'}
              </p>
              <p className="text-xs text-[var(--sf-text-muted)]">
                {isId
                  ? 'Postingan ini tidak membuka lamaran peran di SkillForge. Perbesar poster untuk membaca detail pendaftaran atau hubungi penyelenggara.'
                  : 'This post has open roles disabled. Inspect the full-screen poster for event details or visit the organizer profile.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPosterLightboxOpen(true)}
                className="sf-btn-primary h-9 rounded-md px-4 text-xs cursor-zoom-in"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                {isId ? 'Perbesar Poster' : 'Inspect Full Poster'}
              </button>
              <Link
                href={`/profile/${project.creator_id}`}
                className="sf-btn-secondary h-9 rounded-md px-4 text-xs"
              >
                {isId ? 'Profil Penyelenggara' : 'Organizer Profile'}
              </Link>
            </div>
          </section>
        ) : (
          <section className="mt-12 space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-xl font-medium text-[var(--sf-foreground)]">
                {isId ? 'Peran terbuka' : 'Open roles'}
              </h2>
              <span className="font-mono text-xs tabular-nums text-[var(--sf-text-muted)]">
                {project.roles.length}{' '}
                {isId ? 'posisi' : project.roles.length === 1 ? 'position' : 'positions'}
              </span>
            </div>

            {/* Application Requirements Notice */}
            {(() => {
              const extraReqs = normalizeApplicantRequirements(project.required_applicant_fields);
              return (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] px-3.5 py-2.5 text-xs">
                  <span className="font-medium text-[var(--sf-text-muted)]">
                    {isId ? 'Syarat melamar:' : 'Required to apply:'}
                  </span>
                  <span className="rounded border border-[var(--sf-border)] bg-[var(--sf-surface)] px-2 py-0.5 font-medium text-[var(--sf-foreground)]">
                    {isId ? 'Nomor Telepon / WhatsApp' : 'Phone / WhatsApp'}
                  </span>
                  {extraReqs.map((reqKey) => {
                    const meta = APPLICATION_REQUIREMENT_META[reqKey];
                    return (
                      <span
                        key={reqKey}
                        className="rounded border border-[var(--sf-action)]/30 bg-[var(--sf-action-subtle)] px-2 py-0.5 font-medium text-[var(--sf-action)]"
                      >
                        {isId ? meta.shortLabelId : meta.shortLabelEn}
                      </span>
                    );
                  })}
                </div>
              );
            })()}

            <div className="divide-y divide-[var(--sf-border)] border-y border-[var(--sf-border)]">
            {project.roles.map((role, index) => {
              const existingApplication = getApplicationForRole(role.id);
              const isProjectOpen = project.status === 'Open';
              const isRoleOpen = isProjectOpen && role.status === 'Open';

              return (
                <ScrollReveal key={role.id} delay={(index % 4) * 45}>
                  <div className="flex flex-col justify-between gap-5 py-6 md:flex-row md:items-center">
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-base font-semibold text-[var(--sf-foreground)] sm:text-lg">
                          {role.role_title}
                        </h3>
                        <StatusBadge status={!isProjectOpen ? 'Closed' : role.status} size="sm" />
                      </div>

                      {/* Required Skills */}
                      {role.required_skills.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="mr-1 text-xs text-[var(--sf-text-quiet)]">
                            {isId ? 'Skill:' : 'Skills:'}
                          </span>
                          {role.required_skills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--sf-foreground)]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Smart Match Breakdown */}
                      {user && (
                        <div className="pt-1">
                          {isPlusOrHigher ? (
                            <SmartMatchBadge
                              userSkills={userSkills}
                              requiredSkills={role.required_skills}
                              showBreakdown
                            />
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                              <SmartMatchBadge
                                userSkills={userSkills}
                                requiredSkills={role.required_skills}
                                compact
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  openUpgradeModal({
                                    feature: isId
                                      ? 'Rincian celah skill & kecocokan peran'
                                      : 'Skill-gap & role-fit breakdown',
                                    title: isId
                                      ? 'Lihat persis apa yang dibutuhkan peran ini'
                                      : 'See exactly what this role needs',
                                    description: isId
                                      ? 'Plus (Rp 15.000/bulan) membuka skill yang cocok, skill yang perlu dipelajari, tips pitch, dan rincian lengkap di setiap peran.'
                                      : 'Plus (Rp 15.000/bulan) unlocks matched skills, missing skills to learn, pitch tips, and the full breakdown on every role.',
                                    recommendedTier: 'plus',
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded border border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)] px-2 py-1 text-xs font-medium text-[var(--sf-text-muted)] transition-colors hover:text-[var(--sf-foreground)] cursor-pointer"
                              >
                                <Lock className="h-3 w-3" aria-hidden="true" />
                                {isId
                                  ? 'Rincian celah skill · Plus'
                                  : 'Skill-gap breakdown · Plus'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right Action Column */}
                    <div className="flex shrink-0 flex-col justify-center gap-2 sm:items-end">
                      {existingApplication && existingApplication.status !== 'Withdrawn' ? (
                        <div className="flex flex-col items-start gap-1 sm:items-end">
                          <div className="flex items-center gap-1.5 text-xs font-semibold">
                            <CheckCircle
                              className="h-4 w-4 text-[var(--sf-emerald-soft)]"
                              aria-hidden="true"
                            />
                            <span className="text-[var(--sf-foreground)]">
                              {isId ? 'Dilamar' : 'Applied'}
                            </span>
                            <StatusBadge status={existingApplication.status} size="sm" />
                          </div>
                          <span className="text-xs tabular-nums text-[var(--sf-text-muted)]">
                            {isId ? 'Dikirim' : 'Submitted'}{' '}
                            {new Date(existingApplication.created_at).toLocaleDateString(localeTag)}
                          </span>
                        </div>
                      ) : existingApplication?.status === 'Withdrawn' ? (
                        <div className="flex flex-col items-start gap-2 sm:items-end">
                          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--sf-text-muted)]">
                            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{isId ? 'Ditarik' : 'Withdrawn'}</span>
                            <StatusBadge status="Withdrawn" size="sm" />
                          </div>
                          {isRoleOpen ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRole(role);
                                setIsApplyModalOpen(true);
                              }}
                              className="sf-btn-secondary h-9 rounded-md px-3.5 text-xs cursor-pointer"
                            >
                              <Send className="h-3.5 w-3.5" aria-hidden="true" />
                              {isId ? 'Lamar Ulang' : 'Re-apply for Role'}
                            </button>
                          ) : (
                            <span className="rounded border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--sf-text-muted)]">
                              {!isProjectOpen
                                ? isId
                                  ? 'Proyek Ditutup'
                                  : 'Project Closed'
                                : isId
                                  ? 'Posisi Terisi'
                                  : 'Position Filled'}
                            </span>
                          )}
                        </div>
                      ) : isCreator ? (
                        <span className="rounded border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--sf-text-muted)]">
                          {isId ? 'Peran Proyekmu' : 'Your Project Role'}
                        </span>
                      ) : !isRoleOpen ? (
                        <span className="rounded border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--sf-text-muted)]">
                          {!project || project.status !== 'Open'
                            ? isId
                              ? 'Proyek Ditutup'
                              : 'Project Closed'
                            : isId
                              ? 'Posisi Terisi'
                              : 'Position Filled'}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRole(role);
                            setIsApplyModalOpen(true);
                          }}
                          className="sf-btn-primary h-10 rounded-md px-4 text-xs cursor-pointer"
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          {isId ? 'Lamar Peran Ini' : 'Apply for Role'}
                        </button>
                      )}
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </section>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <ModalPortal>
            <div
              className="fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/62 p-4 backdrop-blur-sm sm:p-6"
              data-lenis-prevent
            >
              <div className="my-auto w-full max-w-md space-y-4 rounded-lg border border-[var(--sf-maroon)]/40 bg-[var(--sf-surface)] p-6 shadow-xl">
                <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[var(--sf-maroon)]/35 bg-[var(--sf-maroon)]/10 text-[var(--sf-maroon)]">
                  <Trash2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-lg font-medium text-[var(--sf-foreground)]">
                    {isId ? 'Hapus proyek?' : 'Delete project?'}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--sf-text-muted)]">
                    {isId ? (
                      <>
                        Yakin ingin menghapus{' '}
                        <strong className="font-semibold text-[var(--sf-foreground)]">
                          &ldquo;{project.title}&rdquo;
                        </strong>
                        ? Tindakan ini akan menghapus permanen seluruh peran terkait dan catatan
                        pelamar.
                      </>
                    ) : (
                      <>
                        Are you sure you want to delete{' '}
                        <strong className="font-semibold text-[var(--sf-foreground)]">
                          &ldquo;{project.title}&rdquo;
                        </strong>
                        ? This permanently removes all associated roles and applicant records.
                      </>
                    )}
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2 border-t border-[var(--sf-border)] pt-4">
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => setShowDeleteConfirm(false)}
                    className="sf-btn-secondary h-9 rounded-md px-3.5 text-xs cursor-pointer"
                  >
                    {isId ? 'Batal' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={handleDeleteProject}
                    className="h-9 rounded-md bg-rose-600 px-3.5 text-xs font-semibold [color:#ffffff] transition-colors hover:bg-rose-500 cursor-pointer disabled:opacity-50"
                  >
                    {isDeleting
                      ? isId
                        ? 'Menghapus...'
                        : 'Deleting...'
                      : isId
                        ? 'Konfirmasi Hapus'
                        : 'Confirm Delete'}
                  </button>
                </div>
              </div>
            </div>
          </ModalPortal>
        )}

        {/* Poster Full-Screen Lightbox */}
        {remotePosterUrl && (
          <PosterLightboxModal
            isOpen={isPosterLightboxOpen}
            src={remotePosterUrl}
            alt={`${project.title} poster`}
            title={project.title}
            fallbackUrl={externalCtaUrl}
            fallbackLabel={externalCtaLabel}
            onClose={() => setIsPosterLightboxOpen(false)}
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

        {/* Role Application Modal */}
        <RoleApplyModal
          isOpen={isApplyModalOpen}
          onClose={() => {
            setIsApplyModalOpen(false);
            setSelectedRole(null);
          }}
          role={selectedRole}
          project={project}
          onSuccess={() => {
            loadUserApps();
          }}
        />

        <ProjectEditorModal
          isOpen={isProjectEditorOpen}
          project={project}
          onClose={() => setIsProjectEditorOpen(false)}
          onSaved={loadProject}
        />

        <BoostProjectModal
          isOpen={isBoostModalOpen}
          project={project}
          onClose={() => setIsBoostModalOpen(false)}
          onBoosted={() => void loadProject()}
        />
      </div>
    </div>
  );
}

export default function ProjectDetailPage() {
  return (
    <React.Suspense
      fallback={
        <div className="container mx-auto min-h-screen max-w-5xl animate-pulse space-y-6 bg-[var(--sf-canvas)] px-4 py-12 text-[var(--sf-foreground)] sm:px-6">
          <div className="h-5 w-36 rounded bg-[var(--bg-elevated)]" />
          <div className="h-10 w-2/3 rounded bg-[var(--bg-elevated)]" />
          <div className="h-36 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface)] p-6" />
        </div>
      }
    >
      <ProjectDetailContent />
    </React.Suspense>
  );
}
