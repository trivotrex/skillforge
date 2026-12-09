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
import { ScrollReveal } from '@/components/ScrollReveal';
import { SmartMatchBadge } from '@/components/SmartMatchBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/ToastProvider';
import { ProjectCover } from '@/components/ProjectCover';
import { TierBadge } from '@/components/subscription/TierBadge';
import { ProProjectPill } from '@/components/subscription/ProProjectPill';
import { BoostProjectModal } from '@/components/BoostProjectModal';
import { ProfileAvatar } from '@/components/profile/ProfileMedia';
import { CategoryPill } from '@/components/ui/CategoryPill';
import { DashboardListSkeleton, ProfileHeaderSkeleton } from '@/components/ui/skeletons';
import { useSubscription } from '@/hooks/useSubscription';
import { isProjectBoosted, isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { getCachedProject, clearCachedProject } from '@/lib/projectCache';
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
  Building2,
  Send,
  ArrowRight,
  Trash2,
  Undo2,
  Lock,
  Settings,
  Zap,
  BadgeCheck,
  Pin,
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

  // Apply modal
  const [selectedRole, setSelectedRole] = useState<RoleNeeded | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [isProjectEditorOpen, setIsProjectEditorOpen] = useState(false);
  const [isBoostModalOpen, setIsBoostModalOpen] = useState(false);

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
        // A just-published project can be readable a beat later; keep showing
        // the cached record instead of flashing a 404.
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
      // Signing out must clear per-user application state on an open page.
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
      <div className="flex-1 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
        <div className="container mx-auto px-4 max-w-4xl py-10 space-y-6">
          <ProfileHeaderSkeleton />
          <DashboardListSkeleton rows={3} />
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex-1 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
        <div className="container mx-auto px-4 max-w-lg py-16 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-muted)] flex items-center justify-center mx-auto border border-[var(--border-subtle)]">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            {isId ? 'Proyek Tidak Ditemukan' : 'Project Not Found'}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {isId
              ? 'Postingan rekrutmen yang diminta mungkin telah dihapus atau tidak ada.'
              : 'The requested recruitment post may have been removed or does not exist.'}
          </p>
          <Link
            href="/opportunities"
            className="sf-btn-primary h-10 text-xs"
          >
            <ChevronLeft className="w-4 h-4" />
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

  const univ = project.university || PRESEEDED_UNIVERSITIES.find((u) => u.id === project.university_id);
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
    ? new Date(project.application_deadline).toLocaleDateString(localeTag, { month: 'short', day: 'numeric' })
    : isId
      ? 'Terbuka bergulir'
      : 'Open rolling';

  return (
    <div className="sf-project-settle container mx-auto px-4 max-w-4xl py-8 space-y-8 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
      {/* Back Link */}
      <Link
        href="/opportunities"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--sf-action)] transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        {isId ? 'Kembali ke Papan Proyek' : 'Back to Projects Board'}
      </Link>

      {/* Project Overview Card */}
      <ScrollReveal>
      <div
        className={`sf-highlight-panel space-y-6 rounded-2xl p-6 shadow-xl sm:p-8 ${
          boostedProject
            ? 'border border-amber-500/50 bg-amber-500/[0.04]'
            : proProject
              ? 'sf-pro-card'
              : ''
        }`}
      >
        {(project.is_pinned || project.is_official || boostedProject || proProject) && (
          <div className="flex flex-wrap items-center gap-2">
            {project.is_pinned && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-action)]/40 bg-[var(--sf-action)]/12 px-2.5 py-1 text-xs font-semibold text-[var(--sf-action)]">
                <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                {isId ? 'Disematkan' : 'Pinned'}
              </span>
            )}
            {project.is_official && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-2.5 py-1 text-xs font-semibold text-[var(--sf-emerald-soft)]">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {project.official_label || (isId ? 'Resmi' : 'Official')}
              </span>
            )}
            {boostedProject && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-[var(--sf-gold)]">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                {isId ? 'Di-boost' : 'Boosted'}
              </span>
            )}
            {proProject && <ProProjectPill />}
            <span className="text-[11px] text-sf-muted">
              {boostedProject
                ? isId
                  ? `Disematkan di bagian atas Jelajahi & Peluang${boostExpiryLabel ? ` hingga ${boostExpiryLabel}` : ''}.`
                  : `Pinned at the top of Explore & Opportunities${boostExpiryLabel ? ` until ${boostExpiryLabel}` : ''}.`
                : isId
                  ? 'Didorong ke Peran Unggulan dan disematkan di atas proyek standar.'
                  : 'Boosted into Featured Roles and pinned above standard projects.'}
            </span>
          </div>
        )}
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
          <ProjectCover
            seed={project.banner_url || project.cover_seed || project.id}
            bannerUrl={project.banner_url}
            alt={project.title}
            campusCode={univ?.short_name}
            category={project.category}
            className="aspect-[16/5] w-full"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {univ && (
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-strong)] flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-sky-400" />
                {univ.name} ({univ.short_name})
              </span>
            )}
            {project.is_cross_campus && (
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[var(--sf-action)]/10 text-[var(--sf-action)] border border-[var(--sf-action)]/30 flex items-center gap-1">
                <Globe2 className="w-3.5 h-3.5 text-sky-400" />
                {isId ? 'Cakupan Antar-Universitas' : 'Inter-University Scope'}
              </span>
            )}
            <CategoryPill category={project.category} />
            <StatusBadge status={project.status} size="md" />
          </div>

          <span className="text-xs text-slate-400 flex items-center gap-1.5">
            <Calendar className="w-4 h-4" />
            {isId ? 'Diposting' : 'Posted'} {new Date(project.created_at).toLocaleDateString(localeTag)}
          </span>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-medium text-[var(--text-primary)] leading-tight">
            {project.title}
          </h1>

          {/* Project Creator Card */}
          <div className="mt-4 flex items-center gap-3 p-3.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] max-w-md">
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
                size={44}
                className="rounded-xl"
              />
            </Link>
            <div className="text-xs">
              <span className="flex flex-wrap items-center gap-2 text-sm">
                <Link
                  href={`/profile/${project.creator_id}`}
                  className="font-bold text-[var(--text-primary)] transition-colors hover:text-[var(--sf-action)] hover:underline"
                >
                  {project.creator?.full_name || (isId ? 'Mahasiswa Kampus' : 'Campus Student')}
                </Link>
                <TierBadge tier={creatorTier} />
              </span>
              <div className="flex flex-wrap items-center gap-1.5 text-[var(--text-secondary)] mt-0.5">
                <span>{project.creator?.major || (isId ? 'Mahasiswa Universitas' : 'University Student')}</span>
                {project.creator?.cohort_year && (
                  <>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span>
                      {isId ? `Angkatan ${project.creator.cohort_year}` : `Class of ${project.creator.cohort_year}`}
                    </span>
                  </>
                )}
              </div>
              {project.creator?.portfolio_url && (
                <a
                  href={project.creator.portfolio_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--sf-action)] hover:underline font-medium mt-0.5"
                >
                  <ExternalLink className="w-3 h-3" />
                  {isId ? 'Portofolio' : 'Portfolio'}
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Project Description */}
        <div className="pt-2">
          <p className="text-sm sm:text-base text-[var(--text-secondary)] whitespace-pre-line leading-relaxed font-normal">
            {project.description}
          </p>
        </div>

        {/* Timeline & team breakdown */}
        <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
            <span className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> {isId ? 'Daftar sebelum' : 'Apply by'}
            </span>
            <span className="mt-1 block text-sm font-semibold text-[var(--text-primary)]">{deadlineLabel}</span>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
            <span className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {isId ? 'Komitmen' : 'Commitment'}
            </span>
            <span className="mt-1 block text-sm font-semibold text-[var(--text-primary)]">
              {project.time_commitment ?? (isId ? 'Fleksibel' : 'Flexible')}
            </span>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
            <span className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <Users className="h-3.5 w-3.5" aria-hidden="true" /> {isId ? 'Tim' : 'Team'}
            </span>
            <span className="mt-1 block text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {project.team_size
                ? isId
                  ? `${project.team_size} mahasiswa`
                  : `${project.team_size} students`
                : isId
                  ? 'Tim kecil'
                  : 'Small team'}
            </span>
          </div>
        </div>

        {/* Creator / Admin Management Notice */}
        {canManageProject && (
          <div className="p-4 rounded-2xl bg-blue-950/40 border border-blue-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[var(--text-primary)]">
              <Briefcase className="w-4 h-4 text-[var(--sf-action)] shrink-0" />
              <span>
                {isCreator ? (
                  isId ? (
                    <>
                      <strong>Kamu adalah pemimpin proyek ini.</strong> Kelola lamaran kandidat masuk di dasbormu.
                    </>
                  ) : (
                    <>
                      <strong>You are the project leader.</strong> Manage incoming candidate applications in your dashboard.
                    </>
                  )
                ) : isId ? (
                  <>
                    <strong>Akses Override Admin aktif.</strong> Kamu dapat mengedit, mem-boost gratis, atau menghapus proyek ini.
                  </>
                ) : (
                  <>
                    <strong>Admin Override active.</strong> You can edit, boost for free, or delete this project.
                  </>
                )}
              </span>
              {boostedProject && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-[var(--sf-gold)]">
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
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {project.status === 'Open' && (
                <button
                  type="button"
                  onClick={() => setIsBoostModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-500/45 bg-amber-500/15 hover:bg-amber-500/20 text-[var(--sf-gold)] font-bold text-xs transition-colors cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                  {isAdmin
                    ? boostedProject
                      ? isId
                        ? 'Perpanjang Boost · Gratis (Admin)'
                        : 'Extend Boost · Free (Admin)'
                      : isId
                        ? 'Boost Proyek · Gratis (Admin)'
                        : 'Boost Project · Free (Admin)'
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
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-950/60 hover:bg-sky-900 text-sky-300 border border-sky-800/80 font-bold text-xs transition-colors cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                {isId ? 'Edit Proyek' : 'Edit Project'}
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/80 font-bold text-xs transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {isId ? 'Hapus Proyek' : 'Delete Project'}
              </button>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1 font-bold text-sky-400 hover:text-sky-300 underline"
              >
                {isId ? 'Buka Dasbor Pemimpin' : 'Go to Leader Dashboard'} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
      </ScrollReveal>

      {/* Roles Needed Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-sky-400" />
              {isId ? 'Peran terbuka' : 'Open roles'}
            </h2>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] text-slate-200 border border-[var(--border-strong)]">
            {project.roles.length}{' '}
            {isId ? 'Posisi' : `Position${project.roles.length === 1 ? '' : 's'}`}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {project.roles.map((role, index) => {
            const existingApplication = getApplicationForRole(role.id);
            const isProjectOpen = project.status === 'Open';
            const isRoleOpen = isProjectOpen && role.status === 'Open';

            return (
              <ScrollReveal key={role.id} delay={(index % 4) * 55}>
              <div className="sf-interactive-card flex flex-col justify-between gap-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-md sm:p-6 md:flex-row md:items-center">
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base sm:text-lg font-bold text-white">
                      {role.role_title}
                    </h3>
<StatusBadge status={!isProjectOpen ? 'Closed' : role.status} size="sm" />
                  </div>

                  {/* Required Skills & Breakdown */}
                  <div>
                    <span className="text-xs font-semibold text-slate-400 block mb-1.5">
                      {isId ? 'Skill Wajib:' : 'Required Skills:'}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {role.required_skills.map((skill) => (
                        <span
                          key={skill}
                          className="text-xs px-2.5 py-1 rounded-xl bg-[var(--bg-elevated)] text-slate-200 border border-[var(--border-strong)] font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Smart Match Breakdown */}
                  {user && (
                    <div className="pt-2">
                      <span className="text-xs font-semibold text-slate-400 block mb-1">
                        {isId ? 'Kecocokanmu:' : 'Your Compatibility:'}
                      </span>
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
                                feature: isId ? 'Rincian celah skill & kecocokan peran' : 'Skill-gap & role-fit breakdown',
                                title: isId ? 'Lihat persis apa yang dibutuhkan peran ini' : 'See exactly what this role needs',
                                description: isId
                                  ? 'Plus (Rp 15.000/bulan) membuka skill yang cocok, skill yang perlu dipelajari, tips pitch, dan rincian lengkap di setiap peran.'
                                  : 'Plus (Rp 15.000/bulan) unlocks matched skills, missing skills to learn, pitch tips, and the full breakdown on every role.',
                                recommendedTier: 'plus',
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-sf-border bg-sf-inset px-2 py-1 text-[10.5px] font-bold text-sf-muted transition-colors hover:text-sf-foreground"
                          >
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            {isId ? 'Lihat rincian celah skill lengkap · Plus' : 'See full skill-gap breakdown · Plus'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right Action Column */}
                <div className="shrink-0 flex flex-col sm:items-end justify-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-[var(--border-subtle)]">
                  {existingApplication && existingApplication.status !== 'Withdrawn' ? (
                    <div className="flex flex-col items-start sm:items-end gap-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <CheckCircle className="w-4 h-4 text-emerald-400" />
                        <span className="text-slate-200">{isId ? 'Dilamar' : 'Applied'}</span>
<StatusBadge status={existingApplication.status} size="sm" />
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {isId ? 'Dikirim' : 'Submitted'}{' '}
                        {new Date(existingApplication.created_at).toLocaleDateString(localeTag)}
                      </span>
                    </div>
                  ) : existingApplication?.status === 'Withdrawn' ? (
                    <div className="flex flex-col items-start sm:items-end gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                        <Undo2 className="w-4 h-4 text-slate-500" />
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
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-sky-700/60 bg-sky-950/40 text-sky-300 hover:bg-sky-900/60 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          {isId ? 'Lamar Ulang untuk Peran Ini' : 'Re-apply for this Role'}
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-slate-400 bg-[var(--bg-inset)] border border-[var(--border-subtle)] px-3 py-1.5 rounded-xl">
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
                    <span className="text-xs font-medium text-slate-400 bg-[var(--bg-inset)] border border-[var(--border-subtle)] px-3 py-1.5 rounded-xl">
                      {isId ? 'Peran Proyekmu' : 'Your Project Role'}
                    </span>
                  ) : !isRoleOpen ? (
                    <span className="text-xs font-medium text-slate-400 bg-[var(--bg-inset)] border border-[var(--border-subtle)] px-3 py-1.5 rounded-xl">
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
                      className="sf-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {isId ? 'Lamar untuk Peran Ini' : 'Apply for this Role'}
                    </button>
                  )}
                </div>
              </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <ModalPortal>
        <div className="fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto overscroll-contain p-4 bg-black/80 backdrop-blur-sm sm:p-6" data-lenis-prevent>
          <div className="my-auto bg-[var(--bg-surface)] rounded-3xl max-w-md w-full border border-rose-900/60 p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-950 text-rose-400 border border-rose-800/80 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                {isId ? 'Hapus Proyek?' : 'Delete Project?'}
              </h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {isId ? (
                  <>
                    Yakin ingin menghapus <strong className="text-white">&ldquo;{project.title}&rdquo;</strong>? Tindakan ini akan menghapus permanen seluruh peran terkait dan catatan pelamar.
                  </>
                ) : (
                  <>
                    Are you sure you want to delete <strong className="text-white">&ldquo;{project.title}&rdquo;</strong>? This action will permanently remove all associated roles and applicant records.
                  </>
                )}
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
              >
                {isId ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteProject}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors cursor-pointer"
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
  );
}

export default function ProjectDetailPage() {
  return (
    <React.Suspense
      fallback={
        <div className="container mx-auto px-4 max-w-4xl py-12 animate-pulse space-y-6 bg-[var(--bg-canvas)] min-h-screen text-slate-100">
          <div className="h-6 w-32 bg-[var(--bg-elevated)] rounded" />
          <div className="h-10 w-2/3 bg-[var(--bg-elevated)] rounded" />
          <div className="h-32 bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] p-6" />
        </div>
      }
    >
      <ProjectDetailContent />
    </React.Suspense>
  );
}
