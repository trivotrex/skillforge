'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { getLocaleTag, translateCategory, translateStatus } from '@/lib/i18n';
import { dataService, getWhatsAppChatUrl, supabase } from '@/lib/supabaseClient';
import {
  ProjectWithRoles,
  ApplicationWithDetails,
  Invitation,
  ProjectStatus,
  RoleStatus,
} from '@/types/database';
import { ApplicantReviewModal } from '@/components/ApplicantReviewModal';
import { AuthTeaserGate } from '@/components/ui/AuthTeaserGate';
import { DashboardListSkeleton, ProfileHeaderSkeleton } from '@/components/ui/skeletons';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/ToastProvider';
import { ApplicationMessageDrawer } from '@/components/ApplicationMessageDrawer';
import { RoleApplyModal } from '@/components/RoleApplyModal';
import { ProjectEditorModal } from '@/components/ProjectEditorModal';
import { VouchModal } from '@/components/VouchModal';
import { SmartMatchBadge } from '@/components/SmartMatchBadge';
import { TierBadge } from '@/components/subscription/TierBadge';
import { ProProjectPill } from '@/components/subscription/ProProjectPill';
import { BoostProjectModal } from '@/components/BoostProjectModal';
import { ProfileAvatar, ProfileBanner } from '@/components/profile/ProfileMedia';
import { useSubscription } from '@/hooks/useSubscription';
import { isProjectBoosted, isProjectPro, applicationTier, isApplicationPro } from '@/lib/subscription';
import {
  Briefcase,
  User,
  Clock,
  CheckCircle2,
  PlusCircle,
  Send,
  Eye,
  Settings,
  Phone,
  Users,
  Check,
  GraduationCap,
  Trash2,
  Undo2,
  MessageSquare,
  ChevronDown,
  ShieldCheck,
  Zap,
} from 'lucide-react';

export default function DashboardPage() {
  const { user, profile, isAdmin, isLoading: isAuthLoading } = useAuth();
  const { language, isId } = useLanguage();
  const { notify } = useToast();
  const { tier, isPro, openUpgradeModal } = useSubscription();
  const [activeTab, setActiveTab] = useState<'running' | 'applied' | 'invitations'>('running');

  const [myProjects, setMyProjects] = useState<ProjectWithRoles[]>([]);
  const [incomingApplications, setIncomingApplications] = useState<ApplicationWithDetails[]>([]);
  const [mySubmittedApplications, setMySubmittedApplications] = useState<ApplicationWithDetails[]>([]);
  const [myInvitations, setMyInvitations] = useState<Invitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Review modal state
  const [selectedApplication, setSelectedApplication] = useState<ApplicationWithDetails | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  // Deletion and Withdrawal confirmation modal state
  const [projectToDelete, setProjectToDelete] = useState<ProjectWithRoles | null>(null);
  const [deleteProjectConfirmText, setDeleteProjectConfirmText] = useState('');
  const [applicationToWithdraw, setApplicationToWithdraw] = useState<ApplicationWithDetails | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Application Messaging Drawer state
  const [activeMessageApp, setActiveMessageApp] = useState<ApplicationWithDetails | null>(null);
  const [isMessageDrawerOpen, setIsMessageDrawerOpen] = useState(false);
  const [reapplyTarget, setReapplyTarget] = useState<ApplicationWithDetails | null>(null);
  const [applicationToRemove, setApplicationToRemove] = useState<ApplicationWithDetails | null>(null);
  const [editingProject, setEditingProject] = useState<ProjectWithRoles | null>(null);
  const [boostTarget, setBoostTarget] = useState<ProjectWithRoles | null>(null);
  const [vouchTarget, setVouchTarget] = useState<{
    project: ProjectWithRoles['roles'][number] extends never ? never : NonNullable<ApplicationWithDetails['project']>;
    role?: ApplicationWithDetails['role'];
    teammate: NonNullable<ApplicationWithDetails['applicant']>;
  } | null>(null);

  const loadDashboardData = useCallback(async () => {
    if (isAuthLoading) return;
    if (!user) {
      setMyProjects([]);
      setIncomingApplications([]);
      setMySubmittedApplications([]);
      setMyInvitations([]);
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      const allProjects = await dataService.getProjects();
      const owned = isAdmin
        ? allProjects
        : allProjects.filter((p) => p.creator_id === user.id);
      setMyProjects(owned);

      const submitted = await dataService.getUserApplications(user.id);
      setMySubmittedApplications(submitted);

      const incoming = await dataService.getApplicationsForCreator(user.id);
      setIncomingApplications(incoming);

      const invites = await dataService.getUserInvitations(user.id);
      setMyInvitations(invites);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, isAuthLoading, user]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleDeleteProject = async (projectId: string) => {
    const title = projectToDelete?.title;
    try {
      setIsActionLoading(true);
      if (isAdmin && projectToDelete && projectToDelete.creator_id !== user?.id) {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token) {
          throw new Error(
            isId ? 'Sesi admin telah berakhir.' : 'Admin session expired.'
          );
        }
        const res = await fetch('/api/admin/manage', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ action: 'delete_project', projectId }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          throw new Error(data?.error || (isId ? 'Penghapusan admin gagal.' : 'Admin delete failed.'));
        }
      } else {
        await dataService.deleteProject(projectId);
      }
      setProjectToDelete(null);
      setDeleteProjectConfirmText('');
      notify({
        title: isId ? 'Proyek dihapus' : 'Project deleted',
        description: title
          ? isId
            ? `${title} dan riwayat lamarannya telah dihapus.`
            : `${title} and its application history were removed.`
          : undefined,
        tone: 'success',
      });
      await loadDashboardData();
    } catch (err) {
      console.error('Failed to delete project:', err);
      notify({
        title: isId ? 'Tidak dapat menghapus proyek' : 'Could not delete project',
        description: isId ? 'Silakan coba lagi sebentar.' : 'Please try again in a moment.',
        tone: 'error',
      });
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleWithdrawApplication = async (applicationId: string) => {
    const roleTitle = applicationToWithdraw?.role?.role_title;
    try {
      setIsActionLoading(true);
      await dataService.withdrawApplication(applicationId);
      setApplicationToWithdraw(null);
      notify({
        title: isId ? 'Lamaran ditarik' : 'Application withdrawn',
        description: roleTitle
          ? isId
            ? `${roleTitle} kini tersimpan di riwayat penarikan Anda.`
            : `${roleTitle} is now in your withdrawn history.`
          : isId
            ? 'Lamaran ini kini berada di riwayat penarikan Anda.'
            : 'It now lives in your withdrawn history.',
        tone: 'success',
      });
      await loadDashboardData();
    } catch (err) {
      console.error('Failed to withdraw application:', err);
      notify({
        title: isId ? 'Tidak dapat menarik lamaran' : 'Could not withdraw application',
        description: isId ? 'Silakan coba lagi sebentar.' : 'Please try again in a moment.',
        tone: 'error',
      });
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleToggleProjectStatus = async (projectId: string, currentStatus: ProjectStatus) => {
    const nextStatus: ProjectStatus = currentStatus === 'Open' ? 'Closed' : 'Open';
    try {
      await dataService.updateProjectStatus(projectId, nextStatus);
      notify({
        title:
          nextStatus === 'Closed'
            ? isId
              ? 'Proyek ditutup'
              : 'Project closed'
            : isId
              ? 'Proyek dibuka kembali'
              : 'Project reopened',
        description:
          nextStatus === 'Closed'
            ? isId
              ? 'Perannya dipindahkan ke bagian tertutup dan lamaran baru diblokir.'
              : 'Its roles moved to the closed section and new applications are blocked.'
            : isId
              ? 'Peran yang terbuka kembali menerima lamaran.'
              : 'Its open roles are accepting applications again.',
        tone: 'success',
      });
      loadDashboardData();
    } catch (err) {
      console.error('Failed to update project status', err);
      notify({
        title: isId ? 'Tidak dapat memperbarui proyek' : 'Could not update the project',
        tone: 'error',
      });
    }
  };

  const handleToggleRoleStatus = async (roleId: string, currentStatus: RoleStatus) => {
    const nextStatus: RoleStatus = currentStatus === 'Open' ? 'Filled' : 'Open';
    try {
      await dataService.updateRoleStatus(roleId, nextStatus);
      notify({
        title:
          nextStatus === 'Filled'
            ? isId
              ? 'Peran ditutup'
              : 'Role closed'
            : isId
              ? 'Peran dibuka kembali'
              : 'Role reopened',
        tone: 'success',
      });
      loadDashboardData();
    } catch (err) {
      console.error('Failed to update role status', err);
      notify({
        title: isId ? 'Tidak dapat memperbarui peran' : 'Could not update the role',
        tone: 'error',
      });
    }
  };

  const handleRemoveApplication = async (applicationId: string) => {
    const name = applicationToRemove?.applicant?.full_name;
    try {
      setIsActionLoading(true);
      await dataService.deleteApplication(applicationId);
      setApplicationToRemove(null);
      notify({
        title: isId ? 'Pelamar dihapus' : 'Applicant removed',
        description: name
          ? isId
            ? `${name} dihapus dari daftar pelamar peran ini.`
            : `${name} was removed from this role's applicant list.`
          : isId
            ? 'Catatan lamaran telah dihapus.'
            : 'The application record was removed.',
        tone: 'success',
      });
      await loadDashboardData();
    } catch (err) {
      console.error('Failed to remove applicant:', err);
      notify({
        title: isId ? 'Tidak dapat menghapus pelamar' : 'Could not remove applicant',
        description: isId ? 'Silakan coba lagi sebentar.' : 'Please try again in a moment.',
        tone: 'error',
      });
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleUpdateInvitation = async (invId: string, status: 'Accepted' | 'Declined') => {
    try {
      await dataService.updateInvitationStatus(invId, status);
      notify({
        title:
          status === 'Accepted'
            ? isId
              ? 'Undangan diterima'
              : 'Invitation accepted'
            : isId
              ? 'Undangan ditolak'
              : 'Invitation declined',
        tone: status === 'Accepted' ? 'success' : 'info',
      });
      loadDashboardData();
    } catch (err) {
      console.error('Failed to update invitation status', err);
      notify({
        title: isId ? 'Tidak dapat memperbarui undangan' : 'Could not update the invitation',
        tone: 'error',
      });
    }
  };

  const handleDashboardTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentTab: 'running' | 'applied' | 'invitations'
  ) => {
    const tabs = ['running', 'applied', 'invitations'] as const;
    const currentIndex = tabs.indexOf(currentTab);
    let nextIndex = currentIndex;

    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = tabs.length - 1;
    else return;

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    setActiveTab(nextTab);
    document.getElementById(`dashboard-tab-${nextTab}`)?.focus();
  };

  const formatBoostExpiry = (iso?: string | null) => {
    if (!iso) return null;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleDateString(getLocaleTag(language), { month: 'short', day: 'numeric' });
  };

  const renderOwnedProject = (proj: ProjectWithRoles) => {
    const boosted = isProjectBoosted(proj);
    const boostExpiry = formatBoostExpiry(proj.boosted_until);

    return (
    <div
      key={proj.id}
      className={`rounded-2xl border p-5 space-y-5 flex flex-col justify-between ${
        boosted
          ? 'border-amber-500/50 bg-amber-500/[0.04]'
          : isProjectPro(proj)
            ? 'sf-pro-card sf-pro-glow'
            : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
      }`}
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
              {translateCategory(proj.category, language)}
            </span>
            {boosted && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-[var(--sf-gold)]">
                <Zap className="h-3 w-3" aria-hidden="true" />
                {boostExpiry
                  ? isId
                    ? `Di-boost hingga ${boostExpiry}`
                    : `Boosted until ${boostExpiry}`
                  : isId
                    ? 'Di-boost'
                    : 'Boosted'}
              </span>
            )}
            {isProjectPro(proj) && <ProProjectPill compact />}
            {proj.status === 'Closed' && (
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-xs font-medium text-[var(--text-muted)]">
                {translateStatus('Closed', language)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleToggleProjectStatus(proj.id, proj.status)}
              title={
                proj.status === 'Open'
                  ? isId
                    ? 'Tutup proyek ini dari lamaran baru'
                    : 'Close this project to new applications'
                  : isId
                    ? 'Buka kembali proyek ini untuk lamaran'
                    : 'Reopen this project for applications'
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {proj.status === 'Open'
                ? isId
                  ? 'Tutup'
                  : 'Close'
                : isId
                  ? 'Buka Lagi'
                  : 'Reopen'}
            </button>
            <button
              type="button"
              onClick={() => setEditingProject(proj)}
              title={isId ? 'Edit proyek, peran, dan slot' : 'Edit project, roles, and slots'}
              className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] rounded-lg transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setProjectToDelete(proj)}
              title={isId ? 'Hapus proyek' : 'Delete project'}
              className="p-1.5 text-[var(--text-muted)] hover:text-[var(--sf-maroon)] hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <Link href={`/projects/${proj.id}`}>
          <h3 className="font-bold text-[var(--text-primary)] text-base hover:text-[var(--sf-action)] transition-colors">
            {proj.title}
          </h3>
        </Link>
        <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed font-normal">
          {proj.description}
        </p>
      </div>

      {/* Roles under this project */}
      <div className="space-y-2">
        {proj.roles.map((r) => (
          <div
            key={r.id}
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--bg-inset)] text-xs border border-[var(--border-subtle)]"
          >
            <span className="font-semibold text-[var(--text-primary)]">{r.role_title}</span>
            <button
              type="button"
              onClick={() => handleToggleRoleStatus(r.id, r.status)}
              className={`px-2 py-0.5 rounded font-semibold text-xs cursor-pointer ${
                r.status === 'Open'
                  ? 'bg-[var(--sf-emerald)]/12 text-[var(--sf-emerald-soft)] border border-[var(--sf-emerald)]/30'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
              }`}
            >
              {translateStatus(r.status, language)}
            </button>
          </div>
        ))}
      </div>

      {proj.status === 'Open' && (
        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <span className="text-xs text-[var(--text-muted)]">
            {boosted
              ? isId
                ? 'Disematkan di atas papan'
                : 'Pinned at top of board'
              : isId
                ? 'Sematkan di atas selama 7 hari'
                : 'Pin at top for 7 days'}
          </span>
          <button
            type="button"
            onClick={() => setBoostTarget(proj)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/45 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-[var(--sf-gold)] transition-transform hover:bg-amber-500/20 active:scale-[0.98] cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            {boosted
              ? isId
                ? 'Perpanjang Boost · Rp 20.000'
                : 'Extend Boost · Rp 20.000'
              : isId
                ? 'Boost Proyek · Rp 20.000'
                : 'Boost Project · Rp 20.000'}
          </button>
        </div>
      )}
    </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex-1 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
        <div className="container mx-auto px-4 max-w-6xl py-8 space-y-6">
          <ProfileHeaderSkeleton />
          <DashboardListSkeleton rows={4} />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthTeaserGate
        title={isId ? 'Pusat kendali proyek Anda' : 'Your project command center'}
        subtitle={
          isId
            ? 'Pantau setiap pelamar, pilih rekan tim yang tepat, dan kelola proyek yang Anda pimpin — semuanya dalam satu ruang kerja kampus terverifikasi.'
            : 'Track every applicant, shortlist the right teammates, and manage the projects you lead — all in one verified campus workspace.'
        }
        preview="dashboard"
        benefits={[
          {
            icon: Send,
            title: isId ? 'Pantau pitch peran secara real time' : 'Track role pitches in real time',
            body: isId
              ? 'Lihat setiap lamaran yang masuk beserta status, pitch, dan kecocokan keahlian secara langsung.'
              : 'See every application land with status, pitch, and skill overlap as it happens.',
          },
          {
            icon: CheckCircle2,
            title: isId ? 'Tinjau & seleksi dalam satu klik' : 'Review & shortlist in one click',
            body: isId
              ? 'Masukkan ke daftar pendek, terima, atau tolak dari satu panel tinjauan dengan serah terima kontak.'
              : 'Shortlist, accept, or decline from a single review panel with contact handoff.',
          },
          {
            icon: Users,
            title: isId ? 'Kelola daftar tim Anda' : 'Manage your team roster',
            body: isId
              ? 'Jaga peran, posisi terisi, dan proyek tertutup tetap rapi dari satu dasbor.'
              : 'Keep roles, filled seats, and closed projects tidy from one dashboard.',
          },
        ]}
      />
    );
  }

  const pendingIncoming = incomingApplications.filter((a) => a.status === 'Pending').length;
  const pendingInvites = myInvitations.filter((i) => i.status === 'Pending').length;
  const applicationIsPro = (app: ApplicationWithDetails) => isApplicationPro(app);
  const sortedIncomingApplications = [...incomingApplications].sort((a, b) => {
    const proDiff = Number(applicationIsPro(b)) - Number(applicationIsPro(a));
    if (proDiff !== 0) return proDiff;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
  const activeSubmittedApplications = mySubmittedApplications.filter((a) => a.status !== 'Withdrawn');
  const withdrawnApplications = mySubmittedApplications.filter((a) => a.status === 'Withdrawn');
  const activeProjects = myProjects.filter((project) => project.status === 'Open');
  const closedProjects = myProjects.filter((project) => project.status === 'Closed');

  return (
    <div className="container mx-auto px-4 max-w-6xl py-8 space-y-8 bg-[var(--bg-canvas)] min-h-screen text-[var(--sf-foreground)]">
      {/* Dashboard Top Header */}
      {profile?.banner_url && (
        <div className="mb-4 aspect-[16/5] w-full overflow-hidden rounded-2xl border border-sf-border">
          <ProfileBanner url={profile.banner_url} className="h-full w-full" />
        </div>
      )}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium text-[var(--text-primary)] flex items-center gap-2.5">
            <ProfileAvatar
              url={profile?.avatar_url}
              name={profile?.full_name}
              size={36}
              className="rounded-xl"
            />
            {isId ? 'Dasbor' : 'Dashboard'}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--sf-text-subtle)] mt-1 flex items-center gap-2">
            <span>
              {isId ? 'Masuk sebagai' : 'Logged in as'}{' '}
              <strong className="text-[var(--sf-foreground)] font-semibold">{profile?.full_name || user.email}</strong>
            </span>
            {profile?.university && (
              <span className="font-bold text-xs px-2 py-0.5 rounded-full bg-[var(--sf-action)]/12 text-[var(--sf-accent-soft)] border border-blue-800">
                {profile.university.name} ({profile.university.short_name})
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            title={isId ? 'Lihat detail paket kamu' : 'View your plan details'}
          >
            <TierBadge tier={tier} showFree variant="pill" />
            <span>{isId ? 'Paket' : 'Plan'}</span>
          </Link>
          <Link
            href="/talent"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-900/60 bg-[var(--sf-action)]/12/60 text-[var(--sf-accent-soft)] hover:bg-blue-900/60 text-xs font-bold transition-colors"
          >
            <Users className="w-4 h-4" />
            {isId ? 'Cari Rekan Kerja' : 'Find Workmates'}
          </Link>
          <Link
            href="/projects/create"
            className="sf-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
          >
            <PlusCircle className="w-4 h-4" />
            {isId ? 'Buat Proyek' : 'New Post'}
          </Link>
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-text-muted)] hover:text-[var(--sf-foreground)] hover:bg-[var(--bg-elevated)] text-xs font-semibold transition-colors"
          >
            <Settings className="w-4 h-4" />
            {isId ? 'Profil' : 'Profile'}
          </Link>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sf-interactive-card flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div>
            <span className="text-xs font-semibold text-[var(--sf-text-subtle)] block">
              {isId ? 'Proyek yang Saya Pimpin' : 'Projects I am Leading'}
            </span>
            <span className="text-2xl font-semibold text-[var(--text-primary)] tabular-nums mt-1 block">
              {activeProjects.length}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[var(--bg-inset)] text-[var(--sf-text-subtle)] border border-[var(--border-subtle)] flex items-center justify-center">
            <Briefcase className="w-5 h-5" />
          </div>
        </div>

        <div className="sf-interactive-card flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div>
            <span className="text-xs font-semibold text-[var(--sf-text-subtle)] block">
              {isId ? 'Pelamar untuk Peran Saya' : 'Applications for My Roles'}
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
                {incomingApplications.length}
              </span>
              {pendingIncoming > 0 && (
                <span className="text-xs font-bold text-[var(--sf-amber)] bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-800/60">
                  {pendingIncoming} {isId ? 'menunggu' : 'pending'}
                </span>
              )}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[var(--bg-inset)] text-[var(--sf-text-subtle)] border border-[var(--border-subtle)] flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
        </div>

        <div className="sf-interactive-card flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div>
            <span className="text-xs font-semibold text-[var(--sf-text-subtle)] block">
              {isId ? 'Lamaran & Undangan Saya' : 'My Applications & Invites'}
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
                {activeSubmittedApplications.length}
              </span>
              {pendingInvites > 0 && (
                <span className="text-xs font-bold text-[var(--sf-accent-soft)] bg-[var(--sf-action)]/12/60 px-2 py-0.5 rounded-full border border-blue-800/60">
                  {isId
                    ? `${pendingInvites} undangan`
                    : `${pendingInvites} invite${pendingInvites > 1 ? 's' : ''}`}
                </span>
              )}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[var(--bg-inset)] text-[var(--sf-text-subtle)] border border-[var(--border-subtle)] flex items-center justify-center">
            <Send className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label={isId ? 'Bagian dasbor' : 'Dashboard sections'}
        className="flex w-full min-w-0 items-center gap-2 overflow-x-auto overscroll-x-contain whitespace-nowrap border-b border-[var(--border-subtle)] pb-px"
        data-lenis-prevent
      >
        <button
          id="dashboard-tab-running"
          role="tab"
          aria-selected={activeTab === 'running'}
          aria-controls="dashboard-panel-running"
          tabIndex={activeTab === 'running' ? 0 : -1}
          type="button"
          onClick={() => setActiveTab('running')}
          onKeyDown={(event) => handleDashboardTabKeyDown(event, 'running')}
          className={`flex shrink-0 items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'running'
              ? 'border-sky-400 text-[var(--sf-accent-soft)]'
              : 'border-transparent text-[var(--sf-text-subtle)] hover:text-[var(--sf-foreground)]'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          {isId ? 'Proyek yang Saya Jalankan' : "Projects I'm Running"}
          <span className="px-2 py-0.5 rounded-full text-xs bg-[var(--bg-elevated)] text-[var(--text-secondary)] font-semibold border border-[var(--border-strong)]">
            {activeProjects.length}
          </span>
        </button>

        <button
          id="dashboard-tab-applied"
          role="tab"
          aria-selected={activeTab === 'applied'}
          aria-controls="dashboard-panel-applied"
          tabIndex={activeTab === 'applied' ? 0 : -1}
          type="button"
          onClick={() => setActiveTab('applied')}
          onKeyDown={(event) => handleDashboardTabKeyDown(event, 'applied')}
          className={`flex shrink-0 items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'applied'
              ? 'border-sky-400 text-[var(--sf-accent-soft)]'
              : 'border-transparent text-[var(--sf-text-subtle)] hover:text-[var(--sf-foreground)]'
          }`}
        >
          <Send className="w-4 h-4" />
          {isId ? 'Lamaran Terkirim' : 'Applications Submitted'}
          <span className="px-2 py-0.5 rounded-full text-xs bg-[var(--bg-elevated)] text-[var(--text-secondary)] font-semibold border border-[var(--border-strong)]">
            {activeSubmittedApplications.length}
          </span>
        </button>

        <button
          id="dashboard-tab-invitations"
          role="tab"
          aria-selected={activeTab === 'invitations'}
          aria-controls="dashboard-panel-invitations"
          tabIndex={activeTab === 'invitations' ? 0 : -1}
          type="button"
          onClick={() => setActiveTab('invitations')}
          onKeyDown={(event) => handleDashboardTabKeyDown(event, 'invitations')}
          className={`flex shrink-0 items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'invitations'
              ? 'border-sky-400 text-[var(--sf-accent-soft)]'
              : 'border-transparent text-[var(--sf-text-subtle)] hover:text-[var(--sf-foreground)]'
          }`}
        >
          <Users className="w-4 h-4" />
          {isId ? 'Undangan Rekan Masuk' : 'Workmate Invites Received'}
          {pendingInvites > 0 ? (
            <span className="px-2 py-0.5 rounded-full text-xs bg-amber-500 text-black font-semibold">
              {pendingInvites}
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full text-xs bg-[var(--bg-elevated)] text-[var(--text-secondary)] font-semibold border border-[var(--border-strong)]">
              {myInvitations.length}
            </span>
          )}
        </button>
      </div>

      {/* Tab 1: Projects I'm Running & Incoming Applicants */}
      {activeTab === 'running' && (
        <div id="dashboard-panel-running" role="tabpanel" aria-labelledby="dashboard-tab-running" tabIndex={0} className="sf-tab-enter space-y-8">
          {/* Section: Incoming Applicant Review */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                  <h2 className="text-lg font-bold text-[var(--sf-foreground)] flex items-center gap-2">
                    <User className="w-5 h-5 text-[var(--sf-accent-soft)]" />
                    {isId
                      ? `Tinjauan pelamar (${incomingApplications.length})`
                      : `Applicant review (${incomingApplications.length})`}
                  </h2>
              </div>
            </div>

            {incomingApplications.length === 0 ? (
              <div className="bg-[var(--bg-surface)] rounded-3xl border border-dashed border-[var(--border-subtle)] p-8 text-center space-y-3">
                <p className="text-xs text-[var(--sf-text-subtle)]">
                  {isId
                    ? 'Belum ada pelamar yang melamar ke peran proyek Anda.'
                    : 'No applicants have applied to your project roles yet.'}
                </p>
                <Link
                  href={activeProjects.length === 0 ? '/projects/create' : '/talent'}
                  className="sf-btn-secondary inline-flex items-center gap-1.5 px-4 text-xs"
                >
                  {activeProjects.length === 0
                    ? isId
                      ? 'Buat postingan proyek'
                      : 'Create a project post'
                    : isId
                      ? 'Cari mahasiswa untuk diundang'
                      : 'Find students to invite'}
                </Link>
              </div>
            ) : (
              <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] overflow-hidden divide-y divide-[var(--border-subtle)]">
                {sortedIncomingApplications.map((app) => {
                  const proApplicant = applicationIsPro(app);
                  return (
                  <div
                    key={app.id}
                    className={`p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                      proApplicant
                        ? 'm-2 rounded-xl border border-amber-400/35 bg-amber-500/[0.06] hover:bg-amber-500/[0.09]'
                        : 'hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[var(--sf-foreground)] text-sm">
                          {app.applicant?.full_name || (isId ? 'Mahasiswa Anonim' : 'Anonymous Student')}
                        </span>
                        <TierBadge tier={applicationTier(app)} />
                        {proApplicant && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-[var(--sf-gold)]">
                            {isId ? 'Pelamar Prioritas Pro' : 'Priority Pro applicant'}
                          </span>
                        )}
                        {app.applicant?.university && (
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--sf-action)]/12 text-[var(--sf-accent-soft)] border border-blue-800">
                            {app.applicant.university.short_name}
                          </span>
                        )}
                        <span className="text-xs text-[var(--sf-text-subtle)]">
                          {isId ? 'melamar untuk' : 'applied for'}{' '}
                          <strong className="text-[var(--sf-foreground)]">{app.role?.role_title}</strong>{' '}
                          {isId ? 'di' : 'in'}{' '}
                          <span className="text-[var(--sf-accent-soft)] font-semibold">{app.project?.title}</span>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sf-text-subtle)]">
                        <span className="flex items-center gap-1.5">
                          <GraduationCap className="w-3.5 h-3.5 text-[var(--sf-accent-soft)] shrink-0" />
                          <span>{app.applicant?.major || (isId ? 'Belum ditentukan' : 'Undeclared')}</span>
                          {app.applicant?.cohort_year && (
                            <>
                              <span aria-hidden="true" className="text-[var(--sf-text-quiet)]">·</span>
                              <span>
                                {isId
                                  ? `Angkatan ${app.applicant.cohort_year}`
                                  : `Class of ${app.applicant.cohort_year}`}
                              </span>
                            </>
                          )}
                        </span>
                        <span aria-hidden="true" className="text-[var(--sf-text-quiet)]">·</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[var(--sf-text-quiet)] shrink-0" />
                          <span>{new Date(app.created_at).toLocaleDateString(getLocaleTag(language))}</span>
                        </span>
                      </div>

                      {/* Smart Match preview */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <SmartMatchBadge
                          userSkills={app.applicant?.skill_tags || []}
                          requiredSkills={app.role?.required_skills || []}
                          compact
                        />
                        {proApplicant && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/10 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[var(--sf-amber)]">
                            {isId ? 'Kecocokan Prioritas Utama' : 'Top Priority Match'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <StatusBadge status={app.status} size="md" />

                      {/* Instant WhatsApp Hand-off button once Shortlisted, Interviewing, or Accepted */}
                      {(app.status === 'Accepted' || app.status === 'Shortlisted' || app.status === 'Interviewing') && app.applicant?.whatsapp_number && (
                        <a
                          href={getWhatsAppChatUrl(
                            app.applicant.whatsapp_number,
                            app.status === 'Accepted'
                              ? isId
                                ? `Halo ${app.applicant.full_name}, kami menerima lamaran Anda untuk ${app.role?.role_title} di ${app.project?.title} di SkillForge.`
                                : `Hi ${app.applicant.full_name}, we accepted your application for ${app.role?.role_title} in ${app.project?.title} on SkillForge.`
                              : isId
                                ? `Halo ${app.applicant.full_name}! Lamaran Anda untuk ${app.role?.role_title} di ${app.project?.title} di SkillForge telah masuk daftar pendek.`
                                : `Hi ${app.applicant.full_name}! Your application for ${app.role?.role_title} in ${app.project?.title} on SkillForge has been shortlisted.`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-[var(--sf-foreground)] text-xs font-semibold transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}

                      {/* In-app Message Drawer button if Shortlisted, Interviewing, or Accepted */}
                      {(app.status === 'Accepted' || app.status === 'Shortlisted' || app.status === 'Interviewing') && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveMessageApp(app);
                            setIsMessageDrawerOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--sf-action-bg)]/10 hover:bg-[var(--sf-action-bg)] text-[var(--sf-action)] hover:text-[var(--sf-foreground)] border border-[var(--sf-action)]/30 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>{isId ? 'Utas' : 'Thread'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedApplication(app);
                          setIsReviewModalOpen(true);
                        }}
                        className="sf-btn-primary inline-flex items-center gap-1 px-3.5 py-2 text-xs cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {isId ? 'Tinjau Pitch' : 'Review Pitch'}
                      </button>

                      {(app.status === 'Declined' ||
                        app.status === 'Rejected' ||
                        app.status === 'Withdrawn') && (
                        <button
                          type="button"
                          onClick={() => setApplicationToRemove(app)}
                          title={isId ? 'Hapus pelamar ini' : 'Remove this applicant'}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-900/60 bg-rose-950/30 text-[var(--sf-maroon)] hover:bg-rose-900/40 text-xs font-bold transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {isId ? 'Hapus' : 'Remove'}
                        </button>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section: My Postings List */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[var(--sf-foreground)] flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[var(--sf-accent-soft)]" />
              {isId ? `Proyek saya (${activeProjects.length})` : `My projects (${activeProjects.length})`}
            </h2>

            {!isPro && (
              <div className="flex flex-col gap-3 rounded-2xl border border-sf-gold/35 bg-sf-gold/[0.05] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sf-gold/40 bg-sf-gold/10 text-sf-gold">
                    <Zap className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[var(--sf-foreground)]">
                      {isId
                        ? 'Boost dengan Pro (Rp 25.000/bulan) untuk menyematkan proyek ini ke Peran Unggulan'
                        : 'Boost with Pro (Rp 25.000/bulan) to pin this project to Featured Roles'}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--sf-text-subtle)]">
                      {isId
                        ? 'Dapatkan 3x lebih banyak pelamar kampus: postingan unggulan bersinar di papan, tampil di jalur Peran Unggulan, dan diurutkan di atas proyek standar.'
                        : 'Get 3x more campus applicants: highlighted posts glow on the board, ride the Featured Roles track, and sort above standard projects.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openUpgradeModal({
                      feature: isId ? 'Proyek Pro unggulan' : 'Highlighted Pro project',
                      title: isId ? 'Berikan sorotan Pro untuk proyek Anda' : 'Give your project the Pro spotlight',
                      description: isId
                        ? 'Pro (Rp 25.000/bulan) menyorot setiap proyek yang Anda buat, memasukkannya ke Peran Unggulan, dan menempatkannya di atas proyek standar. Postingan Anda yang sudah ada langsung diperbarui.'
                        : 'Pro (Rp 25.000/bulan) highlights every project you post, injects it into Featured Roles, and places it above standard projects. Your existing posts update instantly.',
                      recommendedTier: 'pro',
                    })
                  }
                  className="shrink-0 rounded-xl border border-sf-gold/45 bg-sf-gold/15 px-3.5 py-2 text-xs font-bold text-sf-gold transition-transform active:scale-[0.97]"
                >
                  {isId ? 'Boost dengan Pro' : 'Boost with Pro'}
                </button>
              </div>
            )}

            {activeProjects.length === 0 ? (
              <div className="bg-[var(--bg-surface)] rounded-3xl border border-dashed border-[var(--border-subtle)] p-8 text-center space-y-3">
                <p className="text-xs text-[var(--sf-text-subtle)]">
                  {myProjects.length === 0
                    ? isId
                      ? 'Anda belum memublikasikan lowongan rekrutmen proyek apa pun.'
                      : "You haven't posted any project recruitment listings yet."
                    : isId
                      ? 'Tidak ada proyek aktif saat ini. Buka kembali proyek tertutup di bawah untuk menerima lamaran lagi.'
                      : 'No active projects right now. Reopen a closed project below to accept applications again.'}
                </p>
                {myProjects.length === 0 && (
                  <Link
                    href="/projects/create"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-[var(--sf-foreground)] text-xs font-bold shadow-md"
                  >
                    <PlusCircle className="w-4 h-4" />
                    {isId ? 'Buat Postingan Pertama Anda' : 'Create Your First Post'}
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeProjects.map((proj) => {
                  const boosted = isProjectBoosted(proj);
                  const boostExpiry = formatBoostExpiry(proj.boosted_until);
                  return (
                  <div
                    key={proj.id}
                    className={`rounded-2xl border p-5 space-y-4 flex flex-col justify-between ${
                      boosted
                        ? 'border-amber-500/50 bg-amber-500/[0.04]'
                        : isProjectPro(proj)
                          ? 'sf-pro-card sf-pro-glow'
                          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--sf-text-muted)] border border-[var(--border-strong)]">
                            {translateCategory(proj.category, language)}
                          </span>
                          {boosted && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-[var(--sf-gold)]">
                              <Zap className="h-3 w-3" aria-hidden="true" />
                              {boostExpiry
                                ? isId
                                  ? `Di-boost hingga ${boostExpiry}`
                                  : `Boosted until ${boostExpiry}`
                                : isId
                                  ? 'Di-boost'
                                  : 'Boosted'}
                            </span>
                          )}
                          {isProjectPro(proj) && <ProProjectPill compact />}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleProjectStatus(proj.id, proj.status)}
                            title={
                              proj.status === 'Open'
                                ? isId
                                  ? 'Tutup proyek ini dari lamaran baru'
                                  : 'Close this project to new applications'
                                : isId
                                  ? 'Buka kembali proyek ini untuk lamaran'
                                  : 'Reopen this project for applications'
                            }
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                              proj.status === 'Open'
                                ? 'bg-[var(--bg-inset)] text-[var(--sf-text-muted)] border-[var(--border-subtle)] hover:border-emerald-800/60 hover:text-[var(--sf-emerald-soft)]'
                                : 'bg-[var(--bg-inset)] text-[var(--sf-text-subtle)] border-[var(--border-subtle)] hover:border-sky-800/60 hover:text-[var(--sf-accent-soft)]'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${proj.status === 'Open' ? 'bg-emerald-400' : 'bg-[var(--sf-text-quiet)]'}`} />
                            {proj.status === 'Open'
                              ? isId
                                ? 'Tutup proyek'
                                : 'Close project'
                              : isId
                                ? 'Buka kembali proyek'
                                : 'Reopen project'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingProject(proj)}
                            title={isId ? 'Edit proyek, peran, dan slot' : 'Edit project, roles, and slots'}
                            className="p-1 text-[var(--sf-text-subtle)] hover:text-[var(--sf-accent-soft)] hover:bg-[var(--sf-cyan)]/12/40 border border-transparent hover:border-sky-900/60 rounded-lg transition-colors cursor-pointer"
                          >
                            <Settings className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setProjectToDelete(proj)}
                            title={isId ? 'Hapus proyek' : 'Delete project'}
                            className="p-1 text-[var(--sf-text-subtle)] hover:text-[var(--sf-maroon)] hover:bg-rose-950/40 border border-transparent hover:border-rose-900/60 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <Link href={`/projects/${proj.id}`}>
                        <h3 className="font-semibold text-[var(--text-primary)] text-base hover:text-[var(--sf-action)] transition-colors">
                          {proj.title}
                        </h3>
                      </Link>
                      <p className="text-xs text-[var(--sf-text-muted)] line-clamp-2 leading-relaxed font-normal">
                        {proj.description}
                      </p>
                    </div>

                    {/* Roles under this project */}
                    <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                      <span className="text-xs font-bold text-[var(--sf-text-muted)] block">
                        {isId
                          ? `Peran & Posisi (${proj.roles.length}):`
                          : `Roles & Positions (${proj.roles.length}):`}
                      </span>
                      {proj.roles.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between p-2 rounded-xl bg-[var(--bg-inset)] text-xs border border-[var(--border-subtle)]"
                        >
                          <span className="font-semibold text-[var(--sf-foreground)]">{r.role_title}</span>
                          <button
                            type="button"
                            onClick={() => handleToggleRoleStatus(r.id, r.status)}
                            className={`px-2 py-0.5 rounded font-bold text-xs cursor-pointer ${
                              r.status === 'Open'
                                ? 'bg-emerald-950 text-[var(--sf-emerald-soft)] border border-emerald-800/60 hover:bg-emerald-900'
                                : 'bg-[var(--sf-raised)] text-[var(--sf-text-subtle)] border border-slate-700 hover:bg-[var(--sf-raised)]'
                            }`}
                          >
                            {translateStatus(r.status, language)}
                          </button>
                        </div>
                      ))}
                    </div>

                    {proj.status === 'Open' && (
                      <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-[var(--text-muted)]">
                          {boosted
                            ? isId
                              ? 'Disematkan di atas postingan Pro & standar'
                              : 'Pinned above Pro & standard posts'
                            : isId
                              ? 'Sematkan di atas Jelajah & Peluang (7 hari)'
                              : 'Pin at top of Explore & Opportunities (7 days)'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setBoostTarget(proj)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/45 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-[var(--sf-gold)] transition-transform hover:bg-amber-500/20 active:scale-[0.98] cursor-pointer"
                        >
                          <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                          {boosted
                            ? isId
                              ? 'Perpanjang Boost · Rp 20.000'
                              : 'Extend Boost · Rp 20.000'
                            : isId
                              ? 'Boost Proyek · Rp 20.000'
                              : 'Boost Project · Rp 20.000'}
                        </button>
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          {closedProjects.length > 0 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-[var(--sf-foreground)] flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-[var(--sf-text-quiet)]" />
                  {isId
                    ? `Proyek Tertutup (${closedProjects.length})`
                    : `Closed Projects (${closedProjects.length})`}
                </h2>
                <p className="text-xs text-[var(--sf-text-subtle)]">
                  {isId
                    ? 'Ditutup untuk lamaran baru. Keputusan pelamar dan riwayat penarikan tetap tersimpan; buka kembali proyek untuk menerima lamaran lagi.'
                    : 'Closed to new applications. Applicant decisions and withdrawn history are preserved; reopen a project to accept applications again.'}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {closedProjects.map((proj) => renderOwnedProject(proj))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Applications I've Submitted */}
      {activeTab === 'applied' && (
        <div id="dashboard-panel-applied" role="tabpanel" aria-labelledby="dashboard-tab-applied" tabIndex={0} className="sf-tab-enter space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--sf-foreground)] flex items-center gap-2">
              <Send className="w-5 h-5 text-[var(--sf-accent-soft)]" />
              {isId
                ? `Lamaran terkirim (${activeSubmittedApplications.length})`
                : `Applications submitted (${activeSubmittedApplications.length})`}
            </h2>
            <p className="text-xs text-[var(--sf-text-subtle)]">
              {isId
                ? 'Pantau status lamaran Anda. Saluran kontak dan utas pesan terbuka setelah ketua menyeleksi atau menerima Anda. Lamaran yang ditarik tersimpan di bawah sebagai riwayat.'
                : 'Track your application status. Contact and message threads unlock once a lead shortlists or accepts you. Withdrawn applications are kept below as history.'}
            </p>
          </div>

          {activeSubmittedApplications.length === 0 && withdrawnApplications.length === 0 ? (
            <div className="bg-[var(--bg-surface)] rounded-3xl border border-dashed border-[var(--border-subtle)] p-12 text-center space-y-3">
              <p className="text-xs text-[var(--sf-text-subtle)]">
                {isId
                  ? 'Anda belum mengirim lamaran apa pun.'
                  : "You haven't submitted any applications yet."}
              </p>
              <Link
                href="/"
                className="sf-btn-primary inline-flex items-center gap-1.5 px-4 text-xs"
              >
                {isId ? 'Jelajahi Papan Proyek' : 'Explore Projects Board'}
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
            {activeSubmittedApplications.length > 0 ? (
            <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] overflow-hidden divide-y divide-[var(--border-subtle)]">
              {activeSubmittedApplications.map((app) => {
                const creator = app.project?.creator;
                const isAccepted = app.status === 'Accepted';
                const creatorWhatsApp = creator?.whatsapp_number
                  ? getWhatsAppChatUrl(
                      creator.whatsapp_number,
                      isAccepted
                        ? isId
                          ? `Halo ${creator.full_name}, lamaran saya untuk peran ${app.role?.role_title} telah diterima di SkillForge. Siap berkoordinasi!`
                          : `Hi ${creator.full_name}, my application for ${app.role?.role_title} was accepted on SkillForge. Excited to coordinate.`
                        : isId
                          ? `Halo ${creator.full_name}, lamaran saya untuk peran ${app.role?.role_title} masuk daftar pendek di SkillForge. Siap mendiskusikan langkah selanjutnya.`
                          : `Hi ${creator.full_name}, my application for ${app.role?.role_title} was shortlisted on SkillForge. Happy to discuss next steps.`
                    )
                  : '';

                return (
                  <div
                    key={app.id}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[var(--bg-elevated)] transition-colors"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/projects/${app.project?.id}`}
                          className="font-semibold text-[var(--text-primary)] text-sm hover:text-[var(--sf-action)] transition-colors"
                        >
                          {app.project?.title || (isId ? 'Proyek Kampus' : 'Campus Project')}
                        </Link>
                        <span className="text-xs font-semibold text-[var(--sf-accent-soft)] bg-[var(--sf-action)]/12 px-2 py-0.5 rounded-full border border-blue-800">
                          {isId ? 'Peran:' : 'Role:'} {app.role?.role_title}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sf-text-subtle)]">
                        <span>
                          {isId ? 'Ketua:' : 'Lead:'}{' '}
                          <strong className="text-[var(--sf-foreground)] font-semibold">
                            {creator?.full_name || (isId ? 'Ketua Proyek' : 'Project Lead')}
                          </strong>
                        </span>
                        <span aria-hidden="true" className="text-[var(--sf-text-quiet)]">·</span>
                        <span>
                          {isId ? 'Dikirim' : 'Submitted'}{' '}
                          {new Date(app.created_at).toLocaleDateString(getLocaleTag(language))}
                        </span>
                      </div>

                      {/* Pitch excerpt */}
                      <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-inset)] p-2.5 rounded-xl border border-[var(--border-subtle)] mt-2">
                        &ldquo;{app.message}&rdquo;
                      </p>

                      {/* Privacy-Safe Contact Channel & In-App Message Thread for Accepted/Shortlisted/Interviewing Candidate */}
                      {(isAccepted || app.status === 'Shortlisted' || app.status === 'Interviewing') && (
                        <div className="mt-3 p-3 rounded-xl bg-sf-inset border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2 text-[var(--sf-accent-soft)] font-bold">
                            <CheckCircle2 className="w-4 h-4 text-[var(--sf-emerald-soft)] shrink-0" />
                            <span>
                              {isAccepted
                                ? isId
                                  ? 'Diterima · koordinasikan dengan ketua proyek Anda:'
                                  : 'Accepted · coordinate with your project lead:'
                                : app.status === 'Interviewing'
                                ? isId
                                  ? 'Wawancara · buka utas kandidat:'
                                  : 'Interviewing · open candidate thread:'
                                : isId
                                  ? 'Daftar pendek · buka utas kandidat:'
                                  : 'Shortlisted · open candidate thread:'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {creatorWhatsApp && (
                              <a
                                href={creatorWhatsApp}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[var(--sf-foreground)] font-semibold text-xs transition-colors"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                WhatsApp
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMessageApp(app);
                                setIsMessageDrawerOpen(true);
                              }}
                              className="sf-btn-primary h-8 rounded-lg px-3 text-xs cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              {isId ? 'Buka Utas Tim' : 'Open Team Thread'}
                            </button>
                            {isAccepted && app.project && creator && (
                              <button
                                type="button"
                                onClick={() =>
                                  setVouchTarget({
                                    project: app.project!,
                                    role: app.role,
                                    teammate: creator,
                                  })
                                }
                                className="sf-btn-secondary h-8 rounded-lg px-3 text-xs cursor-pointer"
                              >
                                <ShieldCheck className="w-3.5 h-3.5 text-[var(--sf-emerald-soft)]" />
                                {isId ? 'Rekomendasikan Ketua' : 'Vouch Lead'}
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={app.status} size="md" />
                      {(app.status === 'Pending' || app.status === 'Shortlisted') && (
                        <button
                          type="button"
                          onClick={() => setApplicationToWithdraw(app)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-slate-700 hover:border-rose-800 bg-[var(--bg-inset)] hover:bg-rose-950/40 text-[var(--sf-text-subtle)] hover:text-[var(--sf-maroon)] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Undo2 className="w-3 h-3" />
                          {isId ? 'Tarik' : 'Withdraw'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            ) : (
              <div className="bg-[var(--bg-surface)] rounded-3xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-xs text-[var(--sf-text-subtle)]">
                {isId
                  ? 'Tidak ada lamaran aktif saat ini. Lamaran aktif akan muncul di sini.'
                  : 'No active applications right now. Live applications will appear here.'}
              </div>
            )}

            {withdrawnApplications.length > 0 && (
              <details className="group space-y-3" open>
                <summary className="flex cursor-pointer list-none items-start justify-between gap-3 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent [&::-webkit-details-marker]:hidden">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--sf-text-muted)] flex items-center gap-2">
                      <Undo2 className="w-4 h-4 text-[var(--sf-text-quiet)]" />
                      {isId
                        ? `Lamaran Ditarik / Lalu (${withdrawnApplications.length})`
                        : `Withdrawn / Past Applications (${withdrawnApplications.length})`}
                    </h3>
                    <p className="text-xs text-[var(--sf-text-quiet)]">
                      {isId
                        ? 'Disimpan untuk catatan Anda dan tidak dihitung dalam jumlah aktif. Lamar ulang selama peran masih terbuka untuk mengaktifkannya lagi.'
                        : 'Kept for your records and excluded from active counts. Re-apply while a role is still open to revive it.'}
                    </p>
                  </div>
                  <ChevronDown
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sf-text-quiet)] transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="bg-[var(--bg-surface)]/60 rounded-3xl border border-[var(--border-subtle)] overflow-hidden divide-y divide-[var(--border-subtle)]">
                  {withdrawnApplications.map((app) => (
                    <div
                      key={app.id}
                      className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/projects/${app.project?.id}`}
                            className="font-bold text-[var(--sf-text-muted)] text-sm hover:text-[var(--sf-accent-soft)] transition-colors"
                          >
                            {app.project?.title || (isId ? 'Proyek Kampus' : 'Campus Project')}
                          </Link>
                          <span className="text-xs font-semibold text-[var(--sf-text-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 rounded-full border border-[var(--border-subtle)]">
                            {isId ? 'Peran:' : 'Role:'} {app.role?.role_title}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--sf-text-quiet)]">
                          {isId ? 'Dikirim' : 'Submitted'}{' '}
                          {new Date(app.created_at).toLocaleDateString(getLocaleTag(language))}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-inset)] p-2.5 rounded-xl border border-[var(--border-subtle)] mt-1">
                          &ldquo;{app.message}&rdquo;
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {app.project?.status === 'Open' && app.role?.status === 'Open' && (
                          <button
                            type="button"
                            onClick={() => setReapplyTarget(app)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-sky-700/60 bg-[var(--sf-cyan)]/12/40 text-[var(--sf-accent-soft)] hover:bg-sky-900/60 text-xs font-bold transition-colors cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            {isId ? 'Lamar Ulang' : 'Re-apply'}
                          </button>
                        )}
                        <StatusBadge status="Withdrawn" size="md" />
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            )}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Workmate Invitations Received */}
      {activeTab === 'invitations' && (
        <div id="dashboard-panel-invitations" role="tabpanel" aria-labelledby="dashboard-tab-invitations" tabIndex={0} className="sf-tab-enter space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--sf-foreground)] flex items-center gap-2">
              <Users className="w-5 h-5 text-[var(--sf-accent-soft)]" />
              {isId ? `Undangan (${myInvitations.length})` : `Invitations (${myInvitations.length})`}
            </h2>
          </div>

          {myInvitations.length === 0 ? (
            <div className="bg-[var(--bg-surface)] rounded-3xl border border-dashed border-[var(--border-subtle)] p-12 text-center space-y-3">
              <p className="text-xs text-[var(--sf-text-subtle)]">
                {isId
                  ? 'Belum ada undangan rekan kerja yang menunggu saat ini.'
                  : 'No pending workmate invitations at this time.'}
              </p>
              <Link
                href="/profile"
                className="sf-btn-primary inline-flex items-center gap-1.5 px-4 text-xs"
              >
                {isId
                  ? 'Pastikan "Terbuka untuk Rekan Kerja" aktif di profil Anda.'
                  : 'Ensure "Available for Workmates" is turned on in your profile.'}
              </Link>
            </div>
          ) : (
            <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] overflow-hidden divide-y divide-[var(--border-subtle)]">
              {myInvitations.map((inv) => (
                <div
                  key={inv.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[var(--bg-elevated)] transition-colors"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[var(--text-primary)] text-sm">
                        {inv.inviter?.full_name || (isId ? 'Ketua Proyek' : 'Project Lead')}
                      </span>
                      {inv.inviter?.university && (
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--sf-action)]/12 text-[var(--sf-accent-soft)] border border-blue-800">
                          {inv.inviter.university.short_name}
                        </span>
                      )}
                      <span className="text-xs text-[var(--sf-text-subtle)]">
                        {isId ? 'mengundang Anda bergabung ke' : 'invited you to join'}{' '}
                        <strong className="text-[var(--sf-accent-soft)]">{inv.project?.title}</strong>{' '}
                        {isId ? 'sebagai' : 'as'}{' '}
                        <strong className="text-[var(--sf-foreground)]">{inv.role?.role_title}</strong>
                      </span>
                    </div>

                    {inv.custom_message && (
                      <p className="text-xs text-[var(--sf-text-muted)] bg-[var(--bg-inset)] p-3 rounded-xl border border-[var(--border-subtle)]">
                        &ldquo;{inv.custom_message}&rdquo;
                      </p>
                    )}

                    <div className="text-xs text-[var(--sf-text-quiet)]">
                      {isId ? 'Diterima' : 'Received'}{' '}
                      {new Date(inv.created_at).toLocaleDateString(getLocaleTag(language))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {inv.status === 'Pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleUpdateInvitation(inv.id, 'Declined')}
                          className="px-3.5 py-1.5 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          {isId ? 'Tolak' : 'Decline'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateInvitation(inv.id, 'Accepted')}
                          className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-[var(--sf-foreground)] text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {isId ? 'Terima Undangan' : 'Accept Invite'}
                        </button>
                      </>
                    ) : (
                      <StatusBadge status={inv.status} size="md" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Review Modal */}
      <ApplicantReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        application={selectedApplication}
        onStatusUpdated={(newStatus) => {
          if (selectedApplication) {
            setSelectedApplication({ ...selectedApplication, status: newStatus });
            notify({
              title:
                newStatus === 'Accepted'
                  ? isId
                    ? 'Kandidat diterima'
                    : 'Candidate accepted'
                  : newStatus === 'Shortlisted'
                    ? isId
                      ? 'Kandidat masuk daftar pendek'
                      : 'Candidate shortlisted'
                    : newStatus === 'Declined' || newStatus === 'Rejected'
                      ? isId
                        ? 'Kandidat ditolak'
                        : 'Candidate declined'
                      : isId
                        ? `Lamaran ${translateStatus(newStatus, language)}`
                        : `Application ${newStatus}`,
              description: `${selectedApplication.applicant?.full_name ?? (isId ? 'Kandidat' : 'Candidate')} · ${
                selectedApplication.role?.role_title ?? (isId ? 'Peran' : 'Role')
              }`,
              tone: newStatus === 'Accepted' ? 'success' : 'info',
            });
          }
          loadDashboardData();
        }}
      />

      {/* In-App Application Message Drawer */}
      <ApplicationMessageDrawer
        isOpen={isMessageDrawerOpen}
        onClose={() => {
          setIsMessageDrawerOpen(false);
          setActiveMessageApp(null);
        }}
        application={activeMessageApp}
      />

      {/* Re-apply to a withdrawn application */}
      <RoleApplyModal
        isOpen={reapplyTarget !== null}
        onClose={() => setReapplyTarget(null)}
        role={reapplyTarget?.role ?? null}
        project={reapplyTarget?.project ?? null}
        onSuccess={() => {
          setReapplyTarget(null);
          notify({
            title: isId ? 'Lamaran ulang terkirim' : 'Re-application sent',
            description: isId
              ? 'Ketua proyek akan meninjau pitch terbaru Anda.'
              : 'The project lead will review your updated pitch.',
            tone: 'success',
          });
          loadDashboardData();
        }}
      />

      {/* Remove Applicant Confirmation Modal */}
      {applicationToRemove && (
        <ModalPortal>
        <div className="fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto overscroll-contain p-4 bg-black/62 backdrop-blur-sm sm:p-6" data-lenis-prevent>
          <div className="my-auto bg-[var(--bg-surface)] rounded-3xl max-w-md w-full border border-rose-900/60 p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-950 text-[var(--sf-maroon)] border border-rose-800/80 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[var(--sf-foreground)]">
                {isId ? 'Hapus Pelamar?' : 'Remove Applicant?'}
              </h3>
              <p className="text-xs text-[var(--sf-text-muted)] mt-1 leading-relaxed">
                {isId ? (
                  <>
                    Hapus permanen lamaran{' '}
                    <strong className="text-[var(--sf-foreground)]">
                      {applicationToRemove.applicant?.full_name || 'pelamar ini'}
                    </strong>{' '}
                    untuk peran{' '}
                    <strong className="text-[var(--sf-foreground)]">
                      {applicationToRemove.role?.role_title || 'ini'}
                    </strong>
                    ? Pitch dan utas pesannya akan dihapus. Peran tetap terbuka sehingga ia bisa melamar lagi.
                  </>
                ) : (
                  <>
                    Permanently remove{' '}
                    <strong className="text-[var(--sf-foreground)]">
                      {applicationToRemove.applicant?.full_name || 'this applicant'}
                    </strong>
                    &apos;s application for{' '}
                    <strong className="text-[var(--sf-foreground)]">
                      {applicationToRemove.role?.role_title || 'this role'}
                    </strong>
                    ? The pitch and its message thread will be deleted. The role stays open, so they can apply again.
                  </>
                )}
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => setApplicationToRemove(null)}
                className="px-4 py-2 text-xs font-semibold text-[var(--sf-text-subtle)] hover:text-[var(--sf-foreground)] rounded-xl transition-colors cursor-pointer"
              >
                {isId ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => handleRemoveApplication(applicationToRemove.id)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-[var(--sf-foreground)] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {isActionLoading
                  ? isId
                    ? 'Menghapus...'
                    : 'Removing...'
                  : isId
                    ? 'Hapus Pelamar'
                    : 'Remove Applicant'}
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Delete Project Confirmation Modal */}
      {projectToDelete && (
        <ModalPortal>
        <div className="fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto overscroll-contain p-4 bg-black/62 backdrop-blur-sm sm:p-6" data-lenis-prevent>
          <div className="my-auto bg-[var(--bg-surface)] rounded-3xl max-w-md w-full border border-rose-900/60 p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-950 text-[var(--sf-maroon)] border border-rose-800/80 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[var(--text-primary)]">
                {isId ? 'Hapus Proyek?' : 'Delete Project?'}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                {isId ? (
                  <>
                    Yakin ingin menghapus{' '}
                    <strong className="text-[var(--text-primary)]">&ldquo;{projectToDelete.title}&rdquo;</strong>? Ini akan menghapus permanen seluruh posisi dan riwayat pelamar yang terkait dengan proyek ini.
                  </>
                ) : (
                  <>
                    Are you sure you want to delete{' '}
                    <strong className="text-[var(--text-primary)]">&ldquo;{projectToDelete.title}&rdquo;</strong>? This will permanently remove all positions and applicant history associated with this project.
                  </>
                )}
              </p>
            </div>
            {/* Poka-yoke confirmation: require typing the project title before destructive delete */}
            <div className="space-y-1.5">
              <label
                htmlFor="confirm-delete-project-title"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                {isId ? (
                  <>
                    Ketik <strong className="text-[var(--text-primary)]">{projectToDelete.title}</strong> untuk mengonfirmasi:
                  </>
                ) : (
                  <>
                    Type <strong className="text-[var(--text-primary)]">{projectToDelete.title}</strong> to confirm:
                  </>
                )}
              </label>
              <input
                id="confirm-delete-project-title"
                type="text"
                value={deleteProjectConfirmText}
                onChange={(e) => setDeleteProjectConfirmText(e.target.value)}
                placeholder={projectToDelete.title}
                autoComplete="off"
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--sf-maroon)] focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => {
                  setProjectToDelete(null);
                  setDeleteProjectConfirmText('');
                }}
                className="px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-xl transition-colors cursor-pointer"
              >
                {isId ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={
                  isActionLoading ||
                  deleteProjectConfirmText.trim().toLowerCase() !==
                    projectToDelete.title.trim().toLowerCase()
                }
                onClick={() => handleDeleteProject(projectToDelete.id)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-45 disabled:cursor-not-allowed text-[var(--sf-foreground)] text-xs font-semibold transition-colors cursor-pointer"
              >
                {isActionLoading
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

      {/* Withdraw Application Confirmation Modal */}
      {applicationToWithdraw && (
        <ModalPortal>
        <div className="fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto overscroll-contain p-4 bg-black/62 backdrop-blur-sm sm:p-6" data-lenis-prevent>
          <div className="my-auto bg-[var(--bg-surface)] rounded-3xl max-w-md w-full border border-amber-900/60 p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-950 text-[var(--sf-amber)] border border-amber-800/80 flex items-center justify-center">
              <Undo2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[var(--sf-foreground)]">
                {isId ? 'Tarik Lamaran?' : 'Withdraw Application?'}
              </h3>
              <p className="text-xs text-[var(--sf-text-muted)] mt-1 leading-relaxed">
                {isId ? (
                  <>
                    Tarik lamaran Anda untuk{' '}
                    <strong className="text-[var(--sf-foreground)]">&ldquo;{applicationToWithdraw.role?.role_title}&rdquo;</strong> di{' '}
                    <strong className="text-[var(--sf-foreground)]">{applicationToWithdraw.project?.title}</strong>? Lamaran ini akan dipindahkan ke riwayat Ditarik, dan Anda dapat melamar ulang selama peran masih terbuka.
                  </>
                ) : (
                  <>
                    Withdraw your application for{' '}
                    <strong className="text-[var(--sf-foreground)]">&ldquo;{applicationToWithdraw.role?.role_title}&rdquo;</strong> in{' '}
                    <strong className="text-[var(--sf-foreground)]">{applicationToWithdraw.project?.title}</strong>? It moves to your Withdrawn history, and you can re-apply while the role is still open.
                  </>
                )}
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => setApplicationToWithdraw(null)}
                className="px-4 py-2 text-xs font-semibold text-[var(--sf-text-subtle)] hover:text-[var(--sf-foreground)] rounded-xl transition-colors cursor-pointer"
              >
                {isId ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => handleWithdrawApplication(applicationToWithdraw.id)}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-black text-xs font-semibold transition-colors cursor-pointer"
              >
                {isActionLoading
                  ? isId
                    ? 'Menarik...'
                    : 'Withdrawing...'
                  : isId
                    ? 'Konfirmasi Penarikan'
                    : 'Confirm Withdrawal'}
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      <ProjectEditorModal
        isOpen={editingProject !== null}
        project={editingProject}
        onClose={() => setEditingProject(null)}
        onSaved={loadDashboardData}
      />

      <BoostProjectModal
        project={boostTarget}
        onClose={() => setBoostTarget(null)}
        onBoosted={() => void loadDashboardData()}
      />

      <VouchModal
        isOpen={vouchTarget !== null}
        project={vouchTarget?.project ?? null}
        role={vouchTarget?.role ?? null}
        teammate={vouchTarget?.teammate ?? null}
        onClose={() => setVouchTarget(null)}
        onVouched={loadDashboardData}
      />
    </div>
  );
}
