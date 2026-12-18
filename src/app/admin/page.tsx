'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import NotFound from '@/app/not-found';
import { ModalPortal } from '@/components/ui/ModalPortal';
import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileImage,
  Lock,
  Megaphone,
  Palette,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
  Zap,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { getLocaleTag, translateCategory, translateTierLabel } from '@/lib/i18n';
import { curatedIdToUuid, getActiveCuratedCompetitions } from '@/lib/curatedCompetitions';
import { isValidMediaUrl } from '@/lib/mediaUpload';
import { supabase } from '@/lib/supabaseClient';
import { isProjectBoosted } from '@/lib/subscription';
import { PROJECT_CATEGORIES } from '@/lib/taxonomy';
import {
  getEffectiveModerationState,
  MODERATION_DURATION_OPTIONS,
  MODERATION_REASON_TEMPLATES,
  RESTRICTED_ACTION_OPTIONS,
} from '@/lib/moderation';
import type {
  AnnouncementTone,
  CommitteeRequest,
  ModerationLogEntry,
  Profile,
  ProjectWithRoles,
  RestrictedAction,
  SiteAnnouncement,
  SubscriptionTier,
} from '@/types/database';
import { useToast } from '@/components/ui/ToastProvider';
import { ProjectEditorModal } from '@/components/ProjectEditorModal';
import { ProjectMediaUploader } from '@/components/ProjectMediaUploader';
import { BoostProjectModal } from '@/components/BoostProjectModal';
import { CardStyleModal } from '@/components/CardStyleModal';
import { TierBadge } from '@/components/subscription/TierBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ProfileAvatar } from '@/components/profile/ProfileMedia';
import { SkillCombobox } from '@/components/ui/SkillCombobox';
import { CustomSelect } from '@/components/ui/CustomSelect';

type ModerationActionKind = 'warn' | 'restrict' | 'suspend' | 'ban' | 'restore';
type AdminTab = 'projects' | 'users' | 'committees' | 'announcements' | 'moderation';

const MODERATION_ACTION_META: Record<
  ModerationActionKind,
  {
    label: string;
    labelId: string;
    toneClass: string;
    description: string;
    descriptionId: string;
  }
> = {
  warn: {
    label: 'Warn',
    labelId: 'Peringatkan',
    toneClass: 'border-amber-500/40 bg-amber-500/12 text-[var(--sf-gold)]',
    description: 'Sends a formal warning banner and increments warning count.',
    descriptionId: 'Mengirim spanduk peringatan resmi dan menambah jumlah peringatan.',
  },
  restrict: {
    label: 'Restrict',
    labelId: 'Batasi',
    toneClass: 'border-orange-500/40 bg-orange-500/12 text-orange-400',
    description: 'Disables selected capabilities (posting, applying, messaging) for a set duration.',
    descriptionId: 'Menonaktifkan fitur tertentu (posting, melamar, pesan) selama durasi tertentu.',
  },
  suspend: {
    label: 'Suspend',
    labelId: 'Tangguhkan',
    toneClass: 'border-rose-500/40 bg-rose-500/12 text-[var(--sf-maroon)]',
    description: 'Temporarily locks the account out of SkillForge until the timer expires.',
    descriptionId: 'Mengunci akun sementara dari SkillForge hingga durasi berakhir.',
  },
  ban: {
    label: 'Ban',
    labelId: 'Blokir',
    toneClass: 'border-rose-600/60 bg-rose-600/20 text-[var(--sf-maroon)]',
    description: 'Permanently bans the account at both the profile and Supabase Auth layers.',
    descriptionId: 'Memblokir akun secara permanen di lapisan profil maupun Supabase Auth.',
  },
  restore: {
    label: 'Restore / Unban',
    labelId: 'Pulihkan / Buka Blokir',
    toneClass: 'border-emerald-500/40 bg-emerald-500/12 text-[var(--sf-emerald-soft)]',
    description: 'Clears active restrictions, suspensions, or bans and restores full access.',
    descriptionId: 'Menghapus pembatasan, penangguhan, atau pemblokiran aktif dan memulihkan akses penuh.',
  },
};

const REASON_TEMPLATE_LABELS_ID: Record<string, string> = {
  spam_mlm: 'Spam, MLM, atau promosi komersial tanpa izin',
  fake_identity: 'Identitas mahasiswa palsu atau penyamaran',
  harassment_hate: 'Pelecehan, perundungan, atau ujaran kebencian (SARA)',
  defamation_doxxing: 'Pencemaran nama baik atau penyebaran data kontak pribadi',
  academic_fraud: 'Kecurangan akademik atau joki tugas',
  scam_phishing: 'Penipuan, phishing, atau akses tidak sah',
  inappropriate_media: 'Media profil/proyek tidak pantas atau tidak aman',
  custom: 'Alasan administratif khusus',
};

const DURATION_LABELS_ID: Record<string, string> = {
  '24': '24 jam',
  '72': '3 hari',
  '168': '7 hari',
  '336': '14 hari',
  '720': '30 hari',
  indefinite: 'Tidak terbatas (hingga dipulihkan)',
};

const RESTRICTED_ACTION_ID: Record<RestrictedAction, { label: string; hint: string }> = {
  post_project: {
    label: 'Buat & edit proyek',
    hint: 'Memblokir penerbitan papan proyek baru',
  },
  apply_role: {
    label: 'Lamar ke peran terbuka',
    hint: 'Memblokir pengiriman lamaran peran baru',
  },
  send_message: {
    label: 'Kirim pesan obrolan',
    hint: 'Memblokir pengiriman pesan di utas terenkripsi',
  },
};

function ModerationStatusPill({ profile }: { profile: Profile }) {
  const { language, isId } = useLanguage();
  const state = getEffectiveModerationState(profile);
  if (state.status === 'active') return null;

  if (state.status === 'banned') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/50 bg-rose-500/15 px-2 py-0.5 text-xs font-semibold text-[var(--sf-maroon)]">
        <Ban className="h-2.5 w-2.5" />
        {isId ? 'Diblokir' : 'Banned'}
      </span>
    );
  }
  if (state.status === 'suspended') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-xs font-semibold text-[var(--sf-maroon)]">
        <ShieldAlert className="h-2.5 w-2.5" />
        {isId ? 'Ditangguhkan' : 'Suspended'}
        {state.until
          ? isId
            ? ` · hingga ${new Date(state.until).toLocaleDateString(getLocaleTag(language))}`
            : ` · until ${new Date(state.until).toLocaleDateString(getLocaleTag(language))}`
          : ''}
      </span>
    );
  }
  if (state.status === 'restricted') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/40 bg-orange-500/10 px-2 py-0.5 text-xs font-semibold text-orange-400">
        <ShieldAlert className="h-2.5 w-2.5" />
        {isId
          ? `Dibatasi (${state.restrictedActions.length})`
          : `Restricted (${state.restrictedActions.length})`}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-[var(--sf-gold)]">
      <AlertTriangle className="h-2.5 w-2.5" />
      {isId ? 'Diperingatkan' : 'Warned'}
      {state.warningCount > 0 ? ` (${state.warningCount})` : ''}
    </span>
  );
}

export default function AdminDashboardPage() {
  const { user, isAdmin, isLoading: isAuthLoading } = useAuth();
  const { language, isId } = useLanguage();
  const { notify } = useToast();

  const [tab, setTab] = useState<AdminTab>('projects');
  const [projects, setProjects] = useState<ProjectWithRoles[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [moderationLogs, setModerationLogs] = useState<ModerationLogEntry[]>([]);
  const [committeeRequests, setCommitteeRequests] = useState<CommitteeRequest[]>([]);
  const [announcements, setAnnouncements] = useState<SiteAnnouncement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [projectSourceFilter, setProjectSourceFilter] = useState<'all' | 'internal' | 'external'>('all');

  const [editingProject, setEditingProject] = useState<ProjectWithRoles | null>(null);
  const [boostTarget, setBoostTarget] = useState<ProjectWithRoles | null>(null);
  const [styleTarget, setStyleTarget] = useState<ProjectWithRoles | null>(null);
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);

  // Official Post Creator modal
  const [officialModalOpen, setOfficialModalOpen] = useState(false);
  const [officialSubmitting, setOfficialSubmitting] = useState(false);
  const [officialTitle, setOfficialTitle] = useState('');
  const [officialDescription, setOfficialDescription] = useState('');
  const [officialCategory, setOfficialCategory] = useState<string>('Hackathon');
  const [officialPostAs, setOfficialPostAs] = useState<string>('');
  const [officialLabel, setOfficialLabel] = useState('SkillForge Official');
  const [officialTagEnabled, setOfficialTagEnabled] = useState(true);
  const [officialPinned, setOfficialPinned] = useState(true);
  const [officialRoleTitle, setOfficialRoleTitle] = useState('Committee Member');
  const [officialRoleSkills, setOfficialRoleSkills] = useState<string[]>(['Project Management']);
  const [officialBannerUrl, setOfficialBannerUrl] = useState('');
  const [officialPosterUrl, setOfficialPosterUrl] = useState('');
  const [officialUploadingMedia, setOfficialUploadingMedia] = useState(false);

  // Committee decline reason modal
  const [declineTarget, setDeclineTarget] = useState<CommitteeRequest | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [reviewingReqId, setReviewingReqId] = useState<string | null>(null);

  // Announcement form state
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annTone, setAnnTone] = useState<AnnouncementTone>('info');
  const [annLinkLabel, setAnnLinkLabel] = useState('');
  const [annLinkHref, setAnnLinkHref] = useState('');
  const [annPinned, setAnnPinned] = useState(true);
  const [annCreating, setAnnCreating] = useState(false);

  // Profile editor modal
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileDraft, setProfileDraft] = useState<{
    full_name: string;
    major: string;
    faculty: string;
    cohort_year: number;
    bio: string;
    portfolio_url: string;
    skill_tags: string[];
    subscription_tier: SubscriptionTier;
    is_available_for_workmates: boolean;
  } | null>(null);

  // Moderation modal state
  const [modTarget, setModTarget] = useState<Profile | null>(null);
  const [modAction, setModAction] = useState<ModerationActionKind>('warn');
  const [modReasonCode, setModReasonCode] = useState<string>(MODERATION_REASON_TEMPLATES[0].code);
  const [modReasonText, setModReasonText] = useState<string>(
    MODERATION_REASON_TEMPLATES[0].description
  );
  const [modDuration, setModDuration] = useState<string>('168');
  const [modScopes, setModScopes] = useState<RestrictedAction[]>(['post_project', 'apply_role']);
  const [modSubmitting, setModSubmitting] = useState(false);

  const getToken = useCallback(async (): Promise<string> => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) {
      throw new Error(
        isId
          ? 'Sesi admin telah berakhir. Silakan masuk kembali.'
          : 'Admin session expired. Please sign in again.'
      );
    }
    return session.access_token;
  }, [isId]);

  const adminPost = async (payload: Record<string, unknown>) => {
    const token = await getToken();
    const res = await fetch('/api/admin/manage', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error || (isId ? 'Aksi admin gagal.' : 'Admin action failed.'));
    return data;
  };

  const loadAdminData = useCallback(async () => {
    if (!user || !isAdmin) {
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      const token = await getToken();
      const res = await fetch('/api/admin/manage', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || (isId ? 'Tidak dapat memuat data admin.' : 'Could not load admin data.'));
      }
      setProjects((data?.projects || []) as ProjectWithRoles[]);
      setProfiles((data?.profiles || []) as Profile[]);
      setModerationLogs((data?.moderationLogs || []) as ModerationLogEntry[]);
      setCommitteeRequests((data?.committeeRequests || []) as CommitteeRequest[]);
      setAnnouncements((data?.announcements || []) as SiteAnnouncement[]);
      if (!officialPostAs && user.id) {
        setOfficialPostAs(user.id);
      }
    } catch (err) {
      notify({
        title: isId ? 'Tidak dapat memuat panel admin' : 'Could not load admin panel',
        description: err instanceof Error ? err.message : isId ? 'Silakan coba lagi.' : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  }, [getToken, isAdmin, isId, notify, officialPostAs, user]);

  useEffect(() => {
    if (!isAuthLoading) {
      void loadAdminData();
    }
  }, [isAuthLoading, loadAdminData]);

  // --- Official Post Creation ---
  const handleCreateOfficialPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!officialTitle.trim() || !officialDescription.trim()) return;
    try {
      setOfficialSubmitting(true);
      const selectedAuthor = profiles.find((p) => p.id === officialPostAs);
      const data = await adminPost({
        action: 'create_official_project',
        projectData: {
          creator_id: officialPostAs || user?.id,
          university_id: selectedAuthor?.university_id ?? null,
          title: officialTitle.trim(),
          description: officialDescription.trim(),
          category: officialCategory,
          is_official: officialTagEnabled,
          official_label: officialTagEnabled
            ? officialLabel.trim() || selectedAuthor?.committee_name || 'Official'
            : null,
          is_pinned: officialPinned,
          is_cross_campus: true,
          ...(officialBannerUrl ? { banner_url: officialBannerUrl, cover_seed: officialBannerUrl } : {}),
          ...(officialPosterUrl ? { poster_url: officialPosterUrl } : {}),
        },
        roles: officialRoleTitle.trim()
          ? [
              {
                role_title: officialRoleTitle.trim(),
                required_skills: officialRoleSkills,
                status: 'Open',
              },
            ]
          : [],
      });
      if (data?.project) {
        setProjects((prev) => [data.project as ProjectWithRoles, ...prev]);
      }
      notify({
        title: isId ? 'Postingan resmi dipublikasikan' : 'Official post published',
        description: officialPinned
          ? isId
            ? 'Disematkan di atas Jelajah & Peluang.'
            : 'Pinned to top of Explore & Opportunities.'
          : undefined,
        tone: 'success',
      });
      setOfficialModalOpen(false);
      setOfficialTitle('');
      setOfficialDescription('');
      setOfficialBannerUrl('');
      setOfficialPosterUrl('');
    } catch (err) {
      notify({
        title: isId ? 'Tidak dapat memublikasikan postingan resmi' : 'Could not publish official post',
        description: err instanceof Error ? err.message : isId ? 'Silakan coba lagi.' : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setOfficialSubmitting(false);
    }
  };

  const handleTogglePin = async (project: ProjectWithRoles) => {
    try {
      const nextPinned = !project.is_pinned;
      await adminPost({
        action: 'toggle_project_pin',
        projectId: project.id,
        isPinned: nextPinned,
      });
      setProjects((prev) =>
        prev.map((p) => (p.id === project.id ? { ...p, is_pinned: nextPinned } : p))
      );
      notify({
        title: nextPinned
          ? isId
            ? 'Proyek disematkan di atas'
            : 'Project pinned to top'
          : isId
            ? 'Semat proyek dilepas'
            : 'Project unpinned',
        description: project.title,
        tone: 'success',
      });
    } catch (err) {
      notify({
        title: isId ? 'Gagal mengubah sematan' : 'Pin toggle failed',
        description:
          err instanceof Error
            ? err.message
            : isId
              ? 'Jalankan migrasi SQL terbaru terlebih dahulu.'
              : 'Run the latest SQL migration first.',
        tone: 'error',
      });
    }
  };

  const handleToggleOfficial = async (project: ProjectWithRoles) => {
    try {
      const nextOfficial = !project.is_official;
      const label = nextOfficial
        ? project.creator?.committee_name || 'Official'
        : null;
      await adminPost({
        action: 'toggle_project_official',
        projectId: project.id,
        isOfficial: nextOfficial,
        officialLabel: label,
      });
      setProjects((prev) =>
        prev.map((p) =>
          p.id === project.id ? { ...p, is_official: nextOfficial, official_label: label } : p
        )
      );
      notify({
        title: nextOfficial
          ? isId
            ? 'Ditandai sebagai Resmi'
            : 'Marked as Official'
          : isId
            ? 'Lencana Resmi dihapus'
            : 'Official badge removed',
        description: project.title,
        tone: 'success',
      });
    } catch (err) {
      notify({
        title: isId ? 'Gagal memperbarui' : 'Update failed',
        description:
          err instanceof Error
            ? err.message
            : isId
              ? 'Jalankan migrasi SQL terbaru terlebih dahulu.'
              : 'Run the latest SQL migration first.',
        tone: 'error',
      });
    }
  };

  // --- Committee Reviews ---
  const handleReviewCommittee = async (
    req: CommitteeRequest,
    decision: 'approved' | 'declined',
    reason?: string
  ) => {
    try {
      setReviewingReqId(req.id);
      const data = await adminPost({
        action: 'review_committee_request',
        requestId: req.id,
        decision,
        adminReason: reason,
      });
      if (data?.request) {
        setCommitteeRequests((prev) =>
          prev.map((item) => (item.id === req.id ? (data.request as CommitteeRequest) : item))
        );
      }
      if (decision === 'approved') {
        setProfiles((prev) =>
          prev.map((p) =>
            p.id === req.user_id
              ? { ...p, is_verified_committee: true, committee_name: req.committee_name }
              : p
          )
        );
      }
      setDeclineTarget(null);
      setDeclineReason('');
      notify({
        title:
          decision === 'approved'
            ? isId
              ? 'Komite disetujui'
              : 'Committee approved'
            : isId
              ? 'Komite ditolak'
              : 'Committee declined',
        description: req.committee_name,
        tone: decision === 'approved' ? 'success' : 'info',
      });
    } catch (err) {
      notify({
        title: isId ? 'Tinjauan gagal' : 'Review failed',
        description: err instanceof Error ? err.message : isId ? 'Silakan coba lagi.' : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setReviewingReqId(null);
    }
  };

  // --- Announcements ---
  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    try {
      setAnnCreating(true);
      const data = await adminPost({
        action: 'create_announcement',
        announcementData: {
          title: annTitle.trim(),
          body: annBody.trim(),
          tone: annTone,
          link_label: annLinkLabel.trim() || null,
          link_href: annLinkHref.trim() || null,
          is_pinned: annPinned,
          is_active: true,
        },
      });
      if (data?.announcement) {
        setAnnouncements((prev) => [data.announcement as SiteAnnouncement, ...prev]);
      }
      setAnnTitle('');
      setAnnBody('');
      setAnnLinkLabel('');
      setAnnLinkHref('');
      notify({
        title: isId ? 'Pengumuman situs dipublikasikan' : 'Site announcement published',
        tone: 'success',
      });
    } catch (err) {
      notify({
        title: isId ? 'Tidak dapat memublikasikan pengumuman' : 'Could not publish announcement',
        description:
          err instanceof Error
            ? err.message
            : isId
              ? 'Jalankan migrasi SQL terbaru terlebih dahulu.'
              : 'Run the latest SQL migration first.',
        tone: 'error',
      });
    } finally {
      setAnnCreating(false);
    }
  };

  const handleToggleAnnouncement = async (
    ann: SiteAnnouncement,
    patch: { is_active?: boolean; is_pinned?: boolean }
  ) => {
    try {
      const data = await adminPost({
        action: 'toggle_announcement',
        announcementId: ann.id,
        announcementData: patch,
      });
      if (data?.announcement) {
        setAnnouncements((prev) =>
          prev.map((item) => (item.id === ann.id ? (data.announcement as SiteAnnouncement) : item))
        );
      }
    } catch (err) {
      notify({
        title: isId ? 'Gagal memperbarui' : 'Update failed',
        description:
          err instanceof Error
            ? err.message
            : isId
              ? 'Tidak dapat memperbarui pengumuman.'
              : 'Could not update announcement.',
        tone: 'error',
      });
    }
  };

  const handleDeleteAnnouncement = async (ann: SiteAnnouncement) => {
    try {
      await adminPost({ action: 'delete_announcement', announcementId: ann.id });
      setAnnouncements((prev) => prev.filter((item) => item.id !== ann.id));
      notify({ title: isId ? 'Pengumuman dihapus' : 'Announcement deleted', tone: 'success' });
    } catch (err) {
      notify({
        title: isId ? 'Gagal menghapus' : 'Delete failed',
        description:
          err instanceof Error
            ? err.message
            : isId
              ? 'Tidak dapat menghapus pengumuman.'
              : 'Could not delete announcement.',
        tone: 'error',
      });
    }
  };

  // --- Moderation ---
  const openModerationModal = (target: Profile, initialAction?: ModerationActionKind) => {
    const currentState = getEffectiveModerationState(target);
    const defaultAction: ModerationActionKind =
      initialAction ?? (currentState.status === 'active' ? 'warn' : 'restore');
    const firstTemplate = MODERATION_REASON_TEMPLATES[0];

    setModTarget(target);
    setModAction(defaultAction);
    setModReasonCode(firstTemplate.code);
    setModReasonText(
      defaultAction === 'restore'
        ? 'Account restored to active standing by administrator.'
        : firstTemplate.description
    );
    setModDuration('168');
    setModScopes(
      currentState.restrictedActions.length > 0
        ? currentState.restrictedActions
        : ['post_project', 'apply_role']
    );
  };

  const handleSelectReasonTemplate = (code: string) => {
    setModReasonCode(code);
    const tpl = MODERATION_REASON_TEMPLATES.find((item) => item.code === code);
    if (tpl && tpl.description) {
      setModReasonText(tpl.description);
    }
  };

  const toggleModScope = (scope: RestrictedAction) => {
    setModScopes((prev) =>
      prev.includes(scope) ? prev.filter((item) => item !== scope) : [...prev, scope]
    );
  };

  const handleSubmitModeration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modTarget) return;
    if (modAction !== 'restore' && !modReasonText.trim()) {
      notify({
        title: isId ? 'Alasan wajib diisi' : 'Reason required',
        description: isId
          ? 'Pilih templat alasan atau tulis alasan khusus.'
          : 'Select a template reason or write a custom reason.',
        tone: 'error',
      });
      return;
    }
    if (modAction === 'restrict' && modScopes.length === 0) {
      notify({
        title: isId ? 'Pilih minimal satu pembatasan' : 'Select at least one restriction',
        description: isId
          ? 'Pilih tindakan apa saja yang dibatasi pada akun ini.'
          : 'Choose which actions to restrict on this account.',
        tone: 'error',
      });
      return;
    }

    try {
      setModSubmitting(true);
      const durationObj = MODERATION_DURATION_OPTIONS.find((d) => d.value === modDuration);
      const data = await adminPost({
        action: 'moderate_user',
        profileId: modTarget.id,
        moderationAction: modAction,
        reasonCode: modAction === 'restore' ? 'restore' : modReasonCode,
        reasonText: modReasonText.trim(),
        durationHours:
          modAction === 'suspend' || modAction === 'restrict'
            ? (durationObj?.hours ?? null)
            : null,
        restrictedActions: modAction === 'restrict' ? modScopes : [],
      });

      if (data?.profile) {
        setProfiles((prev) =>
          prev.map((p) => (p.id === modTarget.id ? (data.profile as Profile) : p))
        );
      }
      if (data?.log) {
        setModerationLogs((prev) => [data.log as ModerationLogEntry, ...prev]);
      }

      const meta = MODERATION_ACTION_META[modAction];
      notify({
        title: isId ? `${meta.labelId} diterapkan` : `${meta.label} applied`,
        description: isId
          ? `${modTarget.full_name || modTarget.college_email} diperbarui.`
          : `${modTarget.full_name || modTarget.college_email} updated.`,
        tone: modAction === 'restore' ? 'success' : 'info',
      });
      setModTarget(null);
    } catch (err) {
      notify({
        title: isId ? 'Moderasi gagal' : 'Moderation failed',
        description:
          err instanceof Error
            ? err.message
            : isId
              ? 'Tidak dapat menerapkan tindakan moderasi.'
              : 'Could not apply moderation action.',
        tone: 'error',
      });
    } finally {
      setModSubmitting(false);
    }
  };

  const handleDeleteProject = async (project: ProjectWithRoles) => {
    const confirmed = window.confirm(
      isId
        ? `Hapus permanen "${project.title}" beserta seluruh peran dan lamarannya?`
        : `Permanently delete "${project.title}" and all its roles/applications?`
    );
    if (!confirmed) return;
    try {
      setDeletingProjectId(project.id);
      await adminPost({ action: 'delete_project', projectId: project.id });
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      notify({
        title: isId ? 'Proyek dihapus' : 'Project deleted',
        description: project.title,
        tone: 'success',
      });
    } catch (err) {
      notify({
        title: isId ? 'Gagal menghapus' : 'Delete failed',
        description:
          err instanceof Error
            ? err.message
            : isId
              ? 'Tidak dapat menghapus proyek.'
              : 'Could not delete project.',
        tone: 'error',
      });
    } finally {
      setDeletingProjectId(null);
    }
  };

  const handleQuickTierChange = async (targetProfile: Profile, nextTier: SubscriptionTier) => {
    try {
      await adminPost({
        action: 'update_profile',
        profileId: targetProfile.id,
        profileData: { subscription_tier: nextTier },
      });
      setProfiles((prev) =>
        prev.map((p) => (p.id === targetProfile.id ? { ...p, subscription_tier: nextTier } : p))
      );
      notify({
        title: isId ? 'Paket diperbarui' : 'Tier updated',
        description: isId
          ? `${targetProfile.full_name || targetProfile.college_email} kini ${translateTierLabel(nextTier, language)}.`
          : `${targetProfile.full_name || targetProfile.college_email} is now ${nextTier.toUpperCase()}.`,
        tone: 'success',
      });
    } catch (err) {
      notify({
        title: isId ? 'Gagal memperbarui paket' : 'Tier update failed',
        description:
          err instanceof Error
            ? err.message
            : isId
              ? 'Tidak dapat memperbarui paket.'
              : 'Could not update tier.',
        tone: 'error',
      });
    }
  };

  const openProfileEditor = (target: Profile) => {
    setEditingProfile(target);
    setProfileDraft({
      full_name: target.full_name || '',
      major: target.major || '',
      faculty: target.faculty || '',
      cohort_year: target.cohort_year || new Date().getFullYear(),
      bio: target.bio || '',
      portfolio_url: target.portfolio_url || '',
      skill_tags: target.skill_tags ?? [],
      subscription_tier: target.subscription_tier ?? 'free',
      is_available_for_workmates: target.is_available_for_workmates !== false,
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProfile || !profileDraft) return;
    try {
      setProfileSaving(true);
      const data = await adminPost({
        action: 'update_profile',
        profileId: editingProfile.id,
        profileData: profileDraft,
      });
      setProfiles((prev) =>
        prev.map((p) =>
          p.id === editingProfile.id ? ((data?.profile as Profile) ?? { ...p, ...profileDraft }) : p
        )
      );
      setEditingProfile(null);
      setProfileDraft(null);
      notify({ title: isId ? 'Profil diperbarui' : 'Profile updated', tone: 'success' });
    } catch (err) {
      notify({
        title: isId ? 'Gagal memperbarui' : 'Update failed',
        description:
          err instanceof Error
            ? err.message
            : isId
              ? 'Tidak dapat memperbarui profil.'
              : 'Could not update profile.',
        tone: 'error',
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const q = query.trim().toLowerCase();

  const externalPosters = useMemo(() => {
    const existingIds = new Set(projects.map((p) => p.id.toLowerCase()));
    const existingTitles = new Set(projects.map((p) => p.title.trim().toLowerCase()));
    return getActiveCuratedCompetitions().filter(
      (comp) =>
        !existingIds.has(comp.id.toLowerCase()) &&
        !existingIds.has(curatedIdToUuid(comp.id).toLowerCase()) &&
        !existingTitles.has(comp.title.trim().toLowerCase())
    );
  }, [projects]);

  const combinedProjects = useMemo(() => {
    const internalItems = projects.map((project) => ({
      project,
      source: 'internal' as const,
      hasPoster: isValidMediaUrl(project.poster_url),
    }));
    const externalItems = externalPosters.map((project) => ({
      project,
      source: 'external' as const,
      hasPoster: isValidMediaUrl(project.poster_url),
    }));
    return [...internalItems, ...externalItems];
  }, [externalPosters, projects]);

  const filteredProjects = useMemo(() => {
    return combinedProjects.filter(({ project, source }) => {
      if (projectSourceFilter !== 'all' && source !== projectSourceFilter) {
        return false;
      }
      if (!q) return true;
      return (
        project.title.toLowerCase().includes(q) ||
        project.category.toLowerCase().includes(q) ||
        (project.creator?.full_name || '').toLowerCase().includes(q) ||
        (project.official_label || '').toLowerCase().includes(q) ||
        source.includes(q)
      );
    });
  }, [combinedProjects, projectSourceFilter, q]);

  const filteredProfiles = useMemo(() => {
    if (!q) return profiles;
    return profiles.filter(
      (p) =>
        (p.full_name || '').toLowerCase().includes(q) ||
        (p.college_email || '').toLowerCase().includes(q) ||
        (p.major || '').toLowerCase().includes(q) ||
        (p.committee_name || '').toLowerCase().includes(q) ||
        (p.account_status || 'active').toLowerCase().includes(q)
    );
  }, [profiles, q]);

  const pendingCommitteesCount = useMemo(
    () => committeeRequests.filter((r) => r.status === 'pending').length,
    [committeeRequests]
  );

  const postAsOptions = useMemo(
    () =>
      profiles.map((p) => ({
        value: p.id,
        label: p.is_verified_committee && p.committee_name
          ? `${p.committee_name} (${p.full_name})`
          : p.id === user?.id
            ? `Admin · ${p.full_name || user.email}`
            : `${p.full_name || p.college_email || p.id.slice(0, 8)}`,
        hint: p.is_verified_committee
          ? isId
            ? 'Komite Terverifikasi'
            : 'Verified Committee'
          : p.college_email || undefined,
      })),
    [isId, profiles, user]
  );

  const stats = useMemo(() => {
    const internalCount = projects.length;
    const internalPostersCount = projects.filter((p) => isValidMediaUrl(p.poster_url)).length;
    const externalPostersCount = externalPosters.length;
    const totalPosters = internalPostersCount + externalPostersCount;
    const pinnedCount = projects.filter((p) => p.is_pinned).length;
    const officialCount =
      projects.filter((p) => p.is_official).length +
      externalPosters.filter((p) => p.is_official).length;
    const activeAnnouncements = announcements.filter((a) => a.is_active).length;
    return {
      totalProjects: internalCount + externalPostersCount,
      internalCount,
      internalPostersCount,
      externalPostersCount,
      totalPosters,
      pinnedCount,
      officialCount,
      totalUsers: profiles.length,
      pendingCommitteesCount,
      activeAnnouncements,
    };
  }, [announcements, externalPosters, pendingCommitteesCount, profiles.length, projects]);

  if (isAuthLoading) {
    return (
      <div className="flex-1 bg-[var(--bg-canvas)] min-h-screen px-4 py-12">
        <div className="container mx-auto max-w-6xl space-y-4">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-[var(--bg-elevated)]" />
          <div className="h-32 animate-pulse rounded-2xl bg-[var(--bg-surface)]" />
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <NotFound />;
  }

  return (
    <div className="flex-1 bg-[var(--bg-canvas)] min-h-screen pb-16 text-[var(--text-primary)]">
      <div className="container mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--sf-action)]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {isId ? 'Konsol Super-Admin' : 'Super-Admin Console'} · {user.email}
            </div>
            <h1 className="mt-1 text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {isId ? 'Administrasi Platform' : 'Platform Administration'}
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {isId
                ? 'Terbitkan postingan resmi & tersemat, setujui komite, siarkan pengumuman situs, dan moderasi akun.'
                : 'Publish official & pinned posts, approve committees, broadcast site announcements, and moderate accounts.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadAdminData()}
              disabled={isLoading}
              className="sf-btn-secondary h-9 px-3 text-xs cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              {isId ? 'Muat Ulang' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={() => {
                setOfficialPostAs(user.id);
                setOfficialModalOpen(true);
              }}
              className="sf-btn-primary h-9 px-4 text-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {isId ? 'Buat Post Resmi' : 'Post Official'}
            </button>
          </div>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">
              {isId ? 'Proyek & Poster' : 'Projects & Posters'}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {stats.totalProjects}
            </p>
            <p className="mt-0.5 text-xs tabular-nums text-[var(--text-secondary)]">
              {stats.internalCount} internal · {stats.externalPostersCount}{' '}
              {isId ? 'eksternal' : 'external'}
            </p>
            <p className="mt-0.5 text-[11px] tabular-nums text-[var(--text-muted)]">
              {stats.totalPosters} {isId ? 'poster' : stats.totalPosters === 1 ? 'poster' : 'posters'} (
              {stats.internalPostersCount} int · {stats.externalPostersCount}{' '}
              {isId ? 'eks' : 'ext'}) · {stats.pinnedCount} {isId ? 'disematkan' : 'pinned'} ·{' '}
              {stats.officialCount} {isId ? 'resmi' : 'official'}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">
              {isId ? 'Permintaan komite' : 'Committee requests'}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--sf-gold)]">
              {stats.pendingCommitteesCount}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {isId ? 'Menunggu tinjauan' : 'Pending review'}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">
              {isId ? 'Pengumuman aktif' : 'Live announcements'}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--sf-action)]">
              {stats.activeAnnouncements}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {isId ? 'Spanduk seluruh situs' : 'Site-wide banners'}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">{isId ? 'Akun' : 'Accounts'}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {stats.totalUsers}
            </p>
            <p className="mt-0.5 text-xs text-[var(--sf-emerald-soft)]">
              {isId ? 'Tagihan admin Rp 0' : 'Rp 0 admin billing'}
            </p>
          </div>
        </div>

        {/* Tabs & Search */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            <button
              type="button"
              onClick={() => setTab('projects')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                tab === 'projects'
                  ? 'bg-[var(--sf-action-bg)] text-[var(--sf-foreground)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              {isId ? `Proyek (${stats.totalProjects})` : `Projects (${stats.totalProjects})`}
            </button>
            <button
              type="button"
              onClick={() => setTab('users')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                tab === 'users'
                  ? 'bg-[var(--sf-action-bg)] text-[var(--sf-foreground)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              {isId ? `Pengguna (${profiles.length})` : `Users (${profiles.length})`}
            </button>
            <button
              type="button"
              onClick={() => setTab('committees')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                tab === 'committees'
                  ? 'bg-[var(--sf-action-bg)] text-[var(--sf-foreground)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <BadgeCheck className="h-3.5 w-3.5" />
              {isId ? 'Komite' : 'Committees'}
              {pendingCommitteesCount > 0 && (
                <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-[var(--sf-gold)]">
                  {pendingCommitteesCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab('announcements')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                tab === 'announcements'
                  ? 'bg-[var(--sf-action-bg)] text-[var(--sf-foreground)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Megaphone className="h-3.5 w-3.5" />
              {isId
                ? `Pengumuman (${announcements.length})`
                : `Announcements (${announcements.length})`}
            </button>
            <button
              type="button"
              onClick={() => setTab('moderation')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                tab === 'moderation'
                  ? 'bg-[var(--sf-action-bg)] text-[var(--sf-foreground)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              {isId ? `Log Moderasi (${moderationLogs.length})` : `Mod Log (${moderationLogs.length})`}
            </button>
          </div>

          {(tab === 'projects' || tab === 'users') && (
            <div className="relative w-full lg:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  tab === 'projects'
                    ? isId
                      ? 'Cari proyek...'
                      : 'Search projects...'
                    : isId
                      ? 'Cari pengguna atau status...'
                      : 'Search users or status...'
                }
                className="h-9 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-9 pr-3 text-xs"
              />
            </div>
          )}
        </div>

        {/* Tab Views */}
        {isLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-16 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              />
            ))}
          </div>
        ) : tab === 'projects' ? (
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)]/60 px-4 py-2.5">
              <div className="inline-flex flex-wrap items-center gap-1.5">
                {(
                  [
                    {
                      id: 'all',
                      label: isId
                        ? `Semua (${stats.totalProjects})`
                        : `All (${stats.totalProjects})`,
                    },
                    {
                      id: 'internal',
                      label: isId
                        ? `Internal (${stats.internalCount})`
                        : `Internal (${stats.internalCount})`,
                    },
                    {
                      id: 'external',
                      label: isId
                        ? `Poster Eksternal (${stats.externalPostersCount})`
                        : `External Posters (${stats.externalPostersCount})`,
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setProjectSourceFilter(opt.id)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                      projectSourceFilter === opt.id
                        ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/12 text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <span className="text-xs tabular-nums text-[var(--text-muted)]">
                {stats.totalPosters}{' '}
                {isId ? 'total poster' : stats.totalPosters === 1 ? 'total poster' : 'total posters'}
              </span>
            </div>
            {filteredProjects.length === 0 ? (
              <div className="p-10 text-center text-xs text-[var(--text-muted)]">
                {isId ? 'Tidak ada proyek yang cocok.' : 'No matching projects.'}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {filteredProjects.map(({ project, source, hasPoster }) => {
                  const boosted = isProjectBoosted(project);
                  const isExternal = source === 'external';
                  return (
                    <div
                      key={project.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/projects/${project.id}`}
                            className="truncate text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--sf-action)] hover:underline"
                          >
                            {project.title}
                          </Link>
                          <StatusBadge status={project.status} size="sm" />
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${
                              isExternal
                                ? 'border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                                : 'border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {isExternal
                              ? isId
                                ? 'Eksternal · Kurasi'
                                : 'External · Curated'
                              : isId
                                ? 'Internal · Platform'
                                : 'Internal · Platform'}
                          </span>
                          {hasPoster && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                              <FileImage className="h-2.5 w-2.5" aria-hidden="true" />
                              Poster
                            </span>
                          )}
                          {project.is_pinned && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-action)]/40 bg-[var(--sf-action-bg)]/12 px-2 py-0.5 text-xs font-semibold text-[var(--sf-action)]">
                              <Pin className="h-2.5 w-2.5" />
                              {isId ? 'Disematkan' : 'Pinned'}
                            </span>
                          )}
                          {project.is_official && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-2 py-0.5 text-xs font-semibold text-[var(--sf-emerald-soft)]">
                              <BadgeCheck className="h-2.5 w-2.5" />
                              {project.official_label || (isId ? 'Resmi' : 'Official')}
                            </span>
                          )}
                          {boosted && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/12 px-2 py-0.5 text-xs font-semibold text-[var(--sf-gold)]">
                              <Zap className="h-2.5 w-2.5" />
                              {isId ? 'Di-boost' : 'Boosted'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">
                          {isExternal
                            ? isId
                              ? 'Poster eksternal'
                              : 'External poster'
                            : hasPoster
                              ? isId
                                ? 'Proyek internal (dengan poster)'
                                : 'Internal project (with poster)'
                              : isId
                                ? 'Proyek internal'
                                : 'Internal project'}{' '}
                          · {translateCategory(project.category, language)} ·{' '}
                          {isExternal
                            ? isId
                              ? 'Penyelenggara:'
                              : 'Organizer:'
                            : isId
                              ? 'Ketua:'
                              : 'Lead:'}{' '}
                          {project.creator?.full_name || (isId ? 'Tidak diketahui' : 'Unknown')}
                          {!isExternal && (
                            <>
                              {' '}
                              · {project.roles.length}{' '}
                              {isId ? 'peran' : project.roles.length === 1 ? 'role' : 'roles'}
                            </>
                          )}
                        </p>
                      </div>

                      {isExternal ? (
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              await handleTogglePin(project);
                              void loadAdminData();
                            }}
                            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                              project.is_pinned
                                ? 'border-[var(--sf-action)]/50 bg-[var(--sf-action-bg)]/15 text-[var(--sf-action)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <Pin className="h-3.5 w-3.5" />
                            {project.is_pinned
                              ? isId
                                ? 'Lepas Semat'
                                : 'Unpin'
                              : isId
                                ? 'Sematkan'
                                : 'Pin'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await handleToggleOfficial(project);
                              void loadAdminData();
                            }}
                            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                              project.is_official
                                ? 'border-emerald-500/45 bg-emerald-500/15 text-[var(--sf-emerald-soft)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <BadgeCheck className="h-3.5 w-3.5" />
                            {project.is_official
                              ? isId
                                ? 'Resmi'
                                : 'Official'
                              : isId
                                ? 'Tandai Resmi'
                                : 'Mark Official'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingProject(project)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <Link
                            href={`/projects/${project.id}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            {isId ? 'Lihat' : 'View'}
                          </Link>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleTogglePin(project)}
                            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                              project.is_pinned
                                ? 'border-[var(--sf-action)]/50 bg-[var(--sf-action-bg)]/15 text-[var(--sf-action)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <Pin className="h-3.5 w-3.5" />
                            {project.is_pinned
                              ? isId
                                ? 'Lepas Semat'
                                : 'Unpin'
                              : isId
                                ? 'Sematkan'
                                : 'Pin'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleOfficial(project)}
                            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                              project.is_official
                                ? 'border-emerald-500/45 bg-emerald-500/15 text-[var(--sf-emerald-soft)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <BadgeCheck className="h-3.5 w-3.5" />
                            {project.is_official
                              ? isId
                                ? 'Resmi'
                                : 'Official'
                              : isId
                                ? 'Tandai Resmi'
                                : 'Mark Official'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setStyleTarget(project)}
                            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                              (project.card_theme && project.card_theme !== 'default') ||
                              (project.card_effects && project.card_effects.length > 0)
                                ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action-bg)]/12 text-[var(--sf-action)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <Palette className="h-3.5 w-3.5" />
                            {isId ? 'Gaya' : 'Style'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setBoostTarget(project)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 text-xs font-medium text-[var(--sf-gold)] transition-colors hover:bg-amber-500/20 cursor-pointer"
                          >
                            <Zap className="h-3.5 w-3.5" />
                            Boost
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingProject(project)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={deletingProjectId === project.id}
                            onClick={() => void handleDeleteProject(project)}
                            aria-label={isId ? `Hapus ${project.title}` : `Delete ${project.title}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 text-xs font-medium text-[var(--sf-maroon)] transition-colors hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : tab === 'users' ? (
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {filteredProfiles.length === 0 ? (
              <div className="p-10 text-center text-xs text-[var(--text-muted)]">
                {isId ? 'Tidak ada pengguna yang cocok.' : 'No matching users.'}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {filteredProfiles.map((person) => {
                  const isSelf = person.id === user.id;
                  const modState = getEffectiveModerationState(person);
                  return (
                    <div
                      key={person.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <ProfileAvatar
                          url={person.avatar_url}
                          name={person.full_name}
                          size={36}
                          className="rounded-lg"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/profile/${person.id}`}
                              className="truncate text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--sf-action)] hover:underline"
                            >
                              {person.full_name || (isId ? 'Pengguna Tanpa Nama' : 'Unnamed User')}
                            </Link>
                            <TierBadge tier={person.subscription_tier ?? 'free'} showFree />
                            {person.is_verified_committee && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-2 py-0.5 text-xs font-semibold text-[var(--sf-emerald-soft)]">
                                <BadgeCheck className="h-2.5 w-2.5" />
                                {person.committee_name || (isId ? 'Komite' : 'Committee')}
                              </span>
                            )}
                            <ModerationStatusPill profile={person} />
                          </div>
                          <p className="truncate text-xs text-[var(--text-muted)]">
                            {person.college_email || person.id.slice(0, 8)} ·{' '}
                            {person.university?.short_name || (isId ? 'Tanpa kampus' : 'No campus')} ·{' '}
                            {person.major || (isId ? 'Tanpa jurusan' : 'No major')}
                          </p>
                          {modState.status !== 'active' && modState.reason && (
                            <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                              {isId ? 'Catatan:' : 'Note:'} {modState.reason}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <div className="w-24">
                          <CustomSelect
                            size="sm"
                            searchable={false}
                            value={person.subscription_tier ?? 'free'}
                            onChange={(val) =>
                              void handleQuickTierChange(person, val as SubscriptionTier)
                            }
                            options={[
                              { value: 'free', label: translateTierLabel('free', language) },
                              { value: 'plus', label: translateTierLabel('plus', language) },
                              { value: 'pro', label: translateTierLabel('pro', language) },
                            ]}
                            ariaLabel={
                              isId
                                ? `Ubah paket untuk ${person.full_name}`
                                : `Change tier for ${person.full_name}`
                            }
                          />
                        </div>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => openModerationModal(person)}
                            className={`inline-flex h-9 items-center gap-1 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
                              modState.status === 'active'
                                ? 'border-amber-500/40 bg-amber-500/10 text-[var(--sf-gold)] hover:bg-amber-500/20'
                                : 'border-rose-500/40 bg-rose-500/12 text-[var(--sf-maroon)] hover:bg-rose-500/20'
                            }`}
                          >
                            <ShieldAlert className="h-3.5 w-3.5" />
                            {isId ? 'Moderasi' : 'Moderate'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openProfileEditor(person)}
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : tab === 'committees' ? (
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {committeeRequests.length === 0 ? (
              <div className="p-10 text-center text-xs text-[var(--text-muted)]">
                {isId
                  ? 'Belum ada permintaan penerimaan komite resmi. Komite dapat mengajukan dari halaman Pengaturan mereka.'
                  : 'No official committee admission requests yet. Committees can apply from their Settings page.'}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {committeeRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {req.committee_name}
                        </span>
                        <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                          {req.organization_type}
                        </span>
                        {req.status === 'pending' && (
                          <span className="rounded-full border border-amber-500/40 bg-amber-500/12 px-2 py-0.5 text-xs font-semibold text-[var(--sf-gold)]">
                            {isId ? 'Menunggu' : 'Pending'}
                          </span>
                        )}
                        {req.status === 'approved' && (
                          <span className="rounded-full border border-emerald-500/40 bg-emerald-500/12 px-2 py-0.5 text-xs font-semibold text-[var(--sf-emerald-soft)]">
                            {isId ? 'Disetujui' : 'Approved'}
                          </span>
                        )}
                        {req.status === 'declined' && (
                          <span className="rounded-full border border-rose-500/40 bg-rose-500/12 px-2 py-0.5 text-xs font-semibold text-[var(--sf-maroon)]">
                            {isId ? 'Ditolak' : 'Declined'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-muted)]">
                        {isId ? 'Diajukan oleh' : 'Requested by'}{' '}
                        {req.requester?.full_name || (isId ? 'Mahasiswa' : 'Student')} (
                        {req.requester?.college_email || req.user_id.slice(0, 8)}) ·{' '}
                        {new Date(req.created_at).toLocaleDateString(getLocaleTag(language))}
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {req.description}
                      </p>
                      {req.proof_url && (
                        <a
                          href={req.proof_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sf-action)] hover:underline"
                        >
                          {isId ? 'Verifikasi tautan bukti' : 'Verify proof link'}{' '}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {req.admin_reason && (
                        <p className="text-xs text-[var(--text-muted)]">
                          {isId ? 'Catatan tinjauan:' : 'Review note:'} {req.admin_reason}
                        </p>
                      )}
                    </div>

                    {req.status === 'pending' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={reviewingReqId === req.id}
                          onClick={() => void handleReviewCommittee(req, 'approved')}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-[var(--sf-foreground)] transition-colors hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {isId ? 'Setujui' : 'Approve'}
                        </button>
                        <button
                          type="button"
                          disabled={reviewingReqId === req.id}
                          onClick={() => {
                            setDeclineTarget(req);
                            setDeclineReason('');
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/12 px-3 text-xs font-semibold text-[var(--sf-maroon)] transition-colors hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {isId ? 'Tolak' : 'Decline'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : tab === 'announcements' ? (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateAnnouncement}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4"
            >
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {isId ? 'Publikasikan pengumuman seluruh situs' : 'Publish site-wide announcement'}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {isId
                    ? 'Tampil di bagian atas SkillForge. Pengumuman yang disematkan tetap terlihat dan tidak dapat ditutup.'
                    : 'Appears across the top of SkillForge. Pinned announcements stay visible and cannot be dismissed.'}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1 text-xs sm:col-span-2">
                  <span className="font-medium text-[var(--text-secondary)]">
                    {isId ? 'Judul Utama' : 'Headline'}
                  </span>
                  <input
                    type="text"
                    required
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder={
                      isId
                        ? 'mis. Hackathon Kampus Nasional 2026 Dibuka'
                        : 'e.g. National Campus Hackathon 2026 Open'
                    }
                    className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-[var(--text-secondary)]">
                    {isId ? 'Nada' : 'Tone'}
                  </span>
                  <CustomSelect
                    size="sm"
                    searchable={false}
                    value={annTone}
                    onChange={(val) => setAnnTone(val as AnnouncementTone)}
                    options={[
                      { value: 'info', label: isId ? 'Info (Biru)' : 'Info (Blue)' },
                      { value: 'success', label: isId ? 'Sukses (Hijau)' : 'Success (Green)' },
                      { value: 'warning', label: isId ? 'Peringatan (Kuning)' : 'Warning (Amber)' },
                      { value: 'urgent', label: isId ? 'Mendesak (Merah)' : 'Urgent (Red)' },
                    ]}
                    ariaLabel={isId ? 'Nada pengumuman' : 'Announcement tone'}
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {isId ? 'Pesan' : 'Message'}
                </span>
                <input
                  type="text"
                  required
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                  placeholder={
                    isId
                      ? 'Detail singkat pengumuman yang tampil di samping judul...'
                      : 'Short announcement details shown beside the headline...'
                  }
                  className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-[var(--text-secondary)]">
                    {isId ? 'Label tautan (opsional)' : 'Link label (optional)'}
                  </span>
                  <input
                    type="text"
                    value={annLinkLabel}
                    onChange={(e) => setAnnLinkLabel(e.target.value)}
                    placeholder={isId ? 'mis. Lihat detail' : 'e.g. View details'}
                    className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-[var(--text-secondary)]">
                    {isId ? 'URL atau rute tautan (opsional)' : 'Link URL or route (optional)'}
                  </span>
                  <input
                    type="text"
                    value={annLinkHref}
                    onChange={(e) => setAnnLinkHref(e.target.value)}
                    placeholder={isId ? '/opportunities atau https://...' : '/opportunities or https://...'}
                    className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={annPinned}
                    onChange={(e) => setAnnPinned(e.target.checked)}
                    className="h-4 w-4 accent-[var(--sf-action)]"
                  />
                  <span>
                    {isId
                      ? 'Sematkan pengumuman (tidak dapat ditutup pengunjung)'
                      : 'Pin announcement (cannot be dismissed by visitors)'}
                  </span>
                </label>
                <button
                  type="submit"
                  disabled={annCreating}
                  className="sf-btn-primary h-9 px-4 text-xs disabled:opacity-50 cursor-pointer"
                >
                  <Megaphone className="h-3.5 w-3.5" />
                  {annCreating
                    ? isId
                      ? 'Memublikasikan...'
                      : 'Publishing...'
                    : isId
                      ? 'Publikasikan pengumuman'
                      : 'Publish announcement'}
                </button>
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {announcements.length === 0 ? (
                <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                  {isId ? 'Belum ada pengumuman.' : 'No announcements yet.'}
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-subtle)]">
                  {announcements.map((ann) => (
                    <div
                      key={ann.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[var(--text-primary)]">
                            {ann.title}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                              ann.is_active
                                ? 'bg-emerald-500/15 text-[var(--sf-emerald-soft)]'
                                : 'bg-[var(--bg-inset)] text-[var(--text-muted)]'
                            }`}
                          >
                            {ann.is_active
                              ? isId
                                ? 'Aktif'
                                : 'Active'
                              : isId
                                ? 'Dijeda'
                                : 'Paused'}
                          </span>
                          {ann.is_pinned && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sf-action-bg)]/12 px-2 py-0.5 text-xs font-semibold text-[var(--sf-action)]">
                              <Pin className="h-2.5 w-2.5" />
                              {isId ? 'Disematkan' : 'Pinned'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-secondary)]">{ann.body}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            void handleToggleAnnouncement(ann, { is_pinned: !ann.is_pinned })
                          }
                          className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          {ann.is_pinned
                            ? isId
                              ? 'Lepas Semat'
                              : 'Unpin'
                            : isId
                              ? 'Sematkan'
                              : 'Pin'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleToggleAnnouncement(ann, { is_active: !ann.is_active })
                          }
                          className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          {ann.is_active
                            ? isId
                              ? 'Jeda'
                              : 'Pause'
                            : isId
                              ? 'Aktifkan'
                              : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteAnnouncement(ann)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/35 bg-rose-500/10 text-[var(--sf-maroon)] hover:bg-rose-500/20 cursor-pointer"
                          aria-label={isId ? 'Hapus pengumuman' : 'Delete announcement'}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {moderationLogs.length === 0 ? (
              <div className="p-10 text-center text-xs text-[var(--text-muted)]">
                {isId ? 'Belum ada tindakan moderasi yang tercatat.' : 'No moderation actions recorded yet.'}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {moderationLogs.map((entry) => {
                  const meta = MODERATION_ACTION_META[entry.action];
                  return (
                    <div
                      key={entry.id}
                      className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${meta.toneClass}`}
                          >
                            {isId ? meta.labelId : meta.label}
                          </span>
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            {entry.target_user?.full_name || entry.target_user_id.slice(0, 8)}
                          </span>
                          {entry.target_user?.college_email && (
                            <span className="text-xs text-[var(--text-muted)]">
                              ({entry.target_user.college_email})
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-secondary)]">{entry.reason_text}</p>
                        {entry.expires_at && (
                          <p className="text-xs text-[var(--text-muted)]">
                            {isId ? 'Kedaluwarsa:' : 'Expires:'}{' '}
                            {new Date(entry.expires_at).toLocaleString(getLocaleTag(language))}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                        {new Date(entry.created_at).toLocaleString(getLocaleTag(language))}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Post Official Project Modal */}
      {officialModalOpen && (
        <ModalPortal>
        <div
          className="fixed inset-0 z-[150] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm sm:p-6"
          data-lenis-prevent
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOfficialModalOpen(false);
          }}
        >
          <form
            onSubmit={handleCreateOfficialPost}
            className="my-auto w-full max-w-xl space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {isId ? 'Publikasikan postingan resmi' : 'Publish official post'}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {isId
                    ? 'Terbitkan sebagai Admin atau atas nama komite/pengguna terverifikasi mana pun dengan lencana Resmi & Semat.'
                    : 'Post as Admin or on behalf of any verified committee/user with Official & Pin badges.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOfficialModalOpen(false)}
                className="rounded-lg px-2 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {isId ? 'Tutup' : 'Close'}
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {isId ? 'Terbitkan sebagai (Penulis)' : 'Post as (Author)'}
                </span>
                <CustomSelect
                  size="sm"
                  searchable
                  value={officialPostAs}
                  onChange={(val) => {
                    setOfficialPostAs(val);
                    const picked = profiles.find((p) => p.id === val);
                    if (picked?.committee_name) {
                      setOfficialLabel(picked.committee_name);
                    } else if (val === user.id) {
                      setOfficialLabel('SkillForge Official');
                    }
                  }}
                  options={postAsOptions}
                  ariaLabel={isId ? 'Terbitkan sebagai penulis' : 'Post as author'}
                />
              </div>
              <div className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {isId ? 'Kategori' : 'Category'}
                </span>
                <CustomSelect
                  size="sm"
                  searchable={false}
                  value={officialCategory}
                  onChange={setOfficialCategory}
                  options={PROJECT_CATEGORIES.map((c) => ({
                    value: c,
                    label: translateCategory(c, language),
                  }))}
                  ariaLabel={isId ? 'Kategori proyek' : 'Project category'}
                />
              </div>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">
                {isId ? 'Judul Proyek / Acara' : 'Project / Event title'}
              </span>
              <input
                type="text"
                required
                value={officialTitle}
                onChange={(e) => setOfficialTitle(e.target.value)}
                placeholder={
                  isId
                    ? 'mis. Panitia Resmi Teknik Compfest 2026'
                    : 'e.g. Official Compfest 2026 Engineering Committee'
                }
                className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">
                {isId ? 'Deskripsi' : 'Description'}
              </span>
              <textarea
                rows={3}
                required
                value={officialDescription}
                onChange={(e) => setOfficialDescription(e.target.value)}
                placeholder={
                  isId
                    ? 'Jelaskan program resmi, lini masa, dan tujuannya...'
                    : 'Describe the official program, timeline, and goals...'
                }
                className="w-full rounded-xl border border-[var(--border-subtle)] p-3 text-xs"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {isId ? 'Peran terbuka awal' : 'Initial open role'}
                </span>
                <input
                  type="text"
                  value={officialRoleTitle}
                  onChange={(e) => setOfficialRoleTitle(e.target.value)}
                  placeholder={isId ? 'mis. Frontend Developer' : 'e.g. Frontend Developer'}
                  className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {isId ? 'Label lencana resmi' : 'Official badge label'}
                </span>
                <input
                  type="text"
                  disabled={!officialTagEnabled}
                  value={officialLabel}
                  onChange={(e) => setOfficialLabel(e.target.value)}
                  placeholder="SkillForge Official"
                  className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs disabled:opacity-50"
                />
              </label>
            </div>

            <div className="space-y-1 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">
                {isId ? 'Keahlian peran' : 'Role skills'}
              </span>
              <SkillCombobox
                value={officialRoleSkills}
                onChange={setOfficialRoleSkills}
                placeholder={isId ? 'Tambah keahlian yang dibutuhkan...' : 'Add required skills...'}
              />
            </div>

            {user?.id && (
              <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {isId ? 'Media & Poster (opsional)' : 'Media & Poster (optional)'}
                </span>
                <ProjectMediaUploader
                  userId={user.id}
                  bannerUrl={officialBannerUrl}
                  posterUrl={officialPosterUrl}
                  onChangeBannerUrl={setOfficialBannerUrl}
                  onChangePosterUrl={setOfficialPosterUrl}
                  onUploadingChange={setOfficialUploadingMedia}
                  disabled={officialSubmitting}
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={officialTagEnabled}
                  onChange={(e) => setOfficialTagEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[var(--sf-action)]"
                />
                <span>{isId ? 'Tampilkan lencana Resmi' : 'Show Official badge'}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={officialPinned}
                  onChange={(e) => setOfficialPinned(e.target.checked)}
                  className="h-4 w-4 accent-[var(--sf-action)]"
                />
                <span>{isId ? 'Sematkan di atas papan' : 'Pin to top of boards'}</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                onClick={() => setOfficialModalOpen(false)}
                className="sf-btn-secondary h-9 px-4 text-xs"
              >
                {isId ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={officialSubmitting || officialUploadingMedia}
                className="sf-btn-primary h-9 px-4 text-xs disabled:opacity-50 cursor-pointer"
              >
                {officialSubmitting
                  ? isId
                    ? 'Memublikasikan...'
                    : 'Publishing...'
                  : isId
                    ? 'Publikasikan postingan resmi'
                    : 'Publish official post'}
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}

      {/* Committee Decline Reason Modal */}
      {declineTarget && (
        <ModalPortal>
        <div
          className="fixed inset-0 z-[150] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm sm:p-6"
          data-lenis-prevent
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeclineTarget(null);
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleReviewCommittee(declineTarget, 'declined', declineReason);
            }}
            className="my-auto w-full max-w-md space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl"
          >
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                {isId ? 'Tolak permintaan komite' : 'Decline committee request'}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {declineTarget.committee_name} ·{' '}
                {isId
                  ? 'Berikan alasan jelas yang akan ditampilkan kepada pemohon.'
                  : 'Provide a clear reason shown to the requester.'}
              </p>
            </div>
            <textarea
              rows={3}
              required
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder={
                isId
                  ? 'mis. Harap lampirkan tautan ke Instagram resmi kampus, situs web, atau dokumen SK.'
                  : 'e.g. Please attach a link to your official campus Instagram, website, or SK document.'
              }
              className="w-full rounded-xl border border-[var(--border-subtle)] p-3 text-xs"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeclineTarget(null)}
                className="sf-btn-secondary h-9 px-3.5 text-xs"
              >
                {isId ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={reviewingReqId === declineTarget.id}
                className="inline-flex h-9 items-center gap-1 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-[var(--sf-foreground)] hover:bg-rose-500 disabled:opacity-50 cursor-pointer"
              >
                {isId ? 'Tolak permintaan' : 'Decline request'}
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}

      <ProjectEditorModal
        isOpen={Boolean(editingProject)}
        project={editingProject}
        onClose={() => setEditingProject(null)}
        onSaved={() => void loadAdminData()}
      />

      <BoostProjectModal
        isOpen={Boolean(boostTarget)}
        project={boostTarget}
        onClose={() => setBoostTarget(null)}
        onBoosted={() => void loadAdminData()}
      />

      <CardStyleModal
        isOpen={Boolean(styleTarget)}
        project={styleTarget}
        onClose={() => setStyleTarget(null)}
        onApplied={(projectId, nextTheme, nextEffects) => {
          setProjects((prev) =>
            prev.map((item) =>
              item.id === projectId
                ? { ...item, card_theme: nextTheme, card_effects: nextEffects }
                : item
            )
          );
        }}
      />

      {/* Admin Moderation Modal */}
      {modTarget && (
        <ModalPortal>
        <div
          className="fixed inset-0 z-[150] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm sm:p-6"
          data-lenis-prevent
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModTarget(null);
          }}
        >
          <form
            onSubmit={handleSubmitModeration}
            className="my-auto w-full max-w-xl space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {isId ? 'Moderasi akun' : 'Moderate account'}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {modTarget.full_name || (isId ? 'Pengguna Tanpa Nama' : 'Unnamed User')} ·{' '}
                  {modTarget.college_email || modTarget.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModTarget(null)}
                className="rounded-lg px-2 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {isId ? 'Tutup' : 'Close'}
              </button>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {isId ? 'Tindakan' : 'Action'}
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {(['warn', 'restrict', 'suspend', 'ban', 'restore'] as ModerationActionKind[]).map(
                  (kind) => {
                    const meta = MODERATION_ACTION_META[kind];
                    const selected = modAction === kind;
                    return (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => {
                          setModAction(kind);
                          if (kind === 'restore') {
                            setModReasonText(
                              'Account restored to active standing by administrator.'
                            );
                          } else if (
                            modReasonText ===
                            'Account restored to active standing by administrator.'
                          ) {
                            const tpl = MODERATION_REASON_TEMPLATES.find(
                              (t) => t.code === modReasonCode
                            );
                            setModReasonText(tpl?.description ?? '');
                          }
                        }}
                        className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          selected
                            ? meta.toneClass
                            : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {isId ? meta.labelId : meta.label}
                      </button>
                    );
                  }
                )}
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                {isId
                  ? MODERATION_ACTION_META[modAction].descriptionId
                  : MODERATION_ACTION_META[modAction].description}
              </p>
            </div>

            {modAction !== 'restore' && (
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {isId ? 'Templat alasan' : 'Template reason'}
                </span>
                <CustomSelect
                  size="sm"
                  searchable={false}
                  value={modReasonCode}
                  onChange={handleSelectReasonTemplate}
                  options={MODERATION_REASON_TEMPLATES.map((tpl) => ({
                    value: tpl.code,
                    label: isId ? (REASON_TEMPLATE_LABELS_ID[tpl.code] ?? tpl.label) : tpl.label,
                    hint: tpl.legalRef,
                  }))}
                  ariaLabel={isId ? 'Templat alasan moderasi' : 'Moderation reason template'}
                />
              </div>
            )}

            {(modAction === 'suspend' || modAction === 'restrict') && (
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {isId ? 'Durasi' : 'Duration'}
                </span>
                <CustomSelect
                  size="sm"
                  searchable={false}
                  value={modDuration}
                  onChange={setModDuration}
                  options={MODERATION_DURATION_OPTIONS.map((d) => ({
                    value: d.value,
                    label: isId ? (DURATION_LABELS_ID[d.value] ?? d.label) : d.label,
                  }))}
                  ariaLabel={isId ? 'Durasi moderasi' : 'Moderation duration'}
                />
              </div>
            )}

            {modAction === 'restrict' && (
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {isId ? 'Tindakan yang dibatasi' : 'Restricted actions'}
                </span>
                <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
                  {RESTRICTED_ACTION_OPTIONS.map((opt) => (
                    <label
                      key={opt.value}
                      className="flex items-start gap-2.5 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={modScopes.includes(opt.value)}
                        onChange={() => toggleModScope(opt.value)}
                        className="mt-0.5 h-4 w-4 accent-[var(--sf-action)]"
                      />
                      <span>
                        <strong className="block font-medium text-[var(--text-primary)]">
                          {isId ? RESTRICTED_ACTION_ID[opt.value].label : opt.label}
                        </strong>
                        <span className="text-xs text-[var(--text-muted)]">
                          {isId ? RESTRICTED_ACTION_ID[opt.value].hint : opt.hint}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <label className="block space-y-1.5 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">
                {isId
                  ? 'Pesan yang ditampilkan ke pengguna & dicatat di log audit'
                  : 'Message shown to user & logged in audit trail'}
              </span>
              <textarea
                rows={3}
                required={modAction !== 'restore'}
                value={modReasonText}
                onChange={(e) => setModReasonText(e.target.value)}
                placeholder={
                  isId ? 'Jelaskan alasan kebijakan atau hukum...' : 'Explain the policy or legal reason...'
                }
                className="w-full rounded-xl border border-[var(--border-subtle)] p-3 text-xs"
              />
            </label>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                onClick={() => setModTarget(null)}
                className="sf-btn-secondary h-9 px-4 text-xs"
              >
                {isId ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={modSubmitting}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-[var(--sf-foreground)] transition-opacity disabled:opacity-50 cursor-pointer ${
                  modAction === 'ban' || modAction === 'suspend'
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : modAction === 'restore'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : 'bg-[var(--sf-action-bg)] hover:opacity-95'
                }`}
              >
                {modAction === 'restore' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5" />
                )}
                {modSubmitting
                  ? isId
                    ? 'Menerapkan...'
                    : 'Applying...'
                  : isId
                    ? `Terapkan ${MODERATION_ACTION_META[modAction].labelId}`
                    : `Apply ${MODERATION_ACTION_META[modAction].label}`}
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}

      {/* Admin Profile Editor Modal */}
      {editingProfile && profileDraft && (
        <ModalPortal>
        <div
          className="fixed inset-0 z-[150] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm sm:p-6"
          data-lenis-prevent
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setEditingProfile(null);
              setProfileDraft(null);
            }
          }}
        >
          <form
            onSubmit={handleSaveProfile}
            className="my-auto w-full max-w-xl space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {isId ? 'Edit profil pengguna' : 'Edit user profile'}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {editingProfile.college_email || editingProfile.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingProfile(null);
                  setProfileDraft(null);
                }}
                className="rounded-lg px-2 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {isId ? 'Tutup' : 'Close'}
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {isId ? 'Nama lengkap' : 'Full name'}
                </span>
                <input
                  type="text"
                  required
                  value={profileDraft.full_name}
                  onChange={(e) => setProfileDraft({ ...profileDraft, full_name: e.target.value })}
                  className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {isId ? 'Jurusan' : 'Major'}
                </span>
                <input
                  type="text"
                  value={profileDraft.major}
                  onChange={(e) => setProfileDraft({ ...profileDraft, major: e.target.value })}
                  className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {isId ? 'Fakultas' : 'Faculty'}
                </span>
                <input
                  type="text"
                  value={profileDraft.faculty}
                  onChange={(e) => setProfileDraft({ ...profileDraft, faculty: e.target.value })}
                  className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {isId ? 'Paket' : 'Tier'}
                </span>
                <CustomSelect
                  size="sm"
                  searchable={false}
                  value={profileDraft.subscription_tier}
                  onChange={(val) =>
                    setProfileDraft({ ...profileDraft, subscription_tier: val as SubscriptionTier })
                  }
                  options={[
                    { value: 'free', label: translateTierLabel('free', language) },
                    { value: 'plus', label: translateTierLabel('plus', language) },
                    { value: 'pro', label: translateTierLabel('pro', language) },
                  ]}
                  ariaLabel={isId ? 'Paket langganan' : 'Subscription tier'}
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">Bio</span>
              <textarea
                rows={3}
                value={profileDraft.bio}
                onChange={(e) => setProfileDraft({ ...profileDraft, bio: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] p-3 text-xs"
              />
            </label>

            <div className="space-y-1 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">
                {isId ? 'Keahlian' : 'Skills'}
              </span>
              <SkillCombobox
                value={profileDraft.skill_tags}
                onChange={(skills) => setProfileDraft({ ...profileDraft, skill_tags: skills })}
                placeholder={isId ? 'Edit keahlian pengguna...' : 'Edit user skills...'}
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                onClick={() => {
                  setEditingProfile(null);
                  setProfileDraft(null);
                }}
                className="sf-btn-secondary h-9 px-4 text-xs"
              >
                {isId ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={profileSaving}
                className="sf-btn-primary h-9 px-4 text-xs disabled:opacity-50"
              >
                {profileSaving
                  ? isId
                    ? 'Menyimpan...'
                    : 'Saving...'
                  : isId
                    ? 'Simpan perubahan'
                    : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}
    </div>
  );
}
