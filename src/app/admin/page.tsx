'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Ban,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Lock,
  Pencil,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { isProjectBoosted } from '@/lib/subscription';
import {
  getEffectiveModerationState,
  MODERATION_DURATION_OPTIONS,
  MODERATION_REASON_TEMPLATES,
  RESTRICTED_ACTION_OPTIONS,
} from '@/lib/moderation';
import type {
  ModerationLogEntry,
  Profile,
  ProjectWithRoles,
  RestrictedAction,
  SubscriptionTier,
} from '@/types/database';
import { useToast } from '@/components/ui/ToastProvider';
import { ProjectEditorModal } from '@/components/ProjectEditorModal';
import { BoostProjectModal } from '@/components/BoostProjectModal';
import { TierBadge } from '@/components/subscription/TierBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ProfileAvatar } from '@/components/profile/ProfileMedia';
import { SkillCombobox } from '@/components/ui/SkillCombobox';
import { CustomSelect } from '@/components/ui/CustomSelect';

type ModerationActionKind = 'warn' | 'restrict' | 'suspend' | 'ban' | 'restore';

const MODERATION_ACTION_META: Record<
  ModerationActionKind,
  { label: string; toneClass: string; description: string }
> = {
  warn: {
    label: 'Warn',
    toneClass: 'border-amber-500/40 bg-amber-500/12 text-[var(--sf-gold)]',
    description: 'Sends a formal warning banner and increments warning count.',
  },
  restrict: {
    label: 'Restrict',
    toneClass: 'border-orange-500/40 bg-orange-500/12 text-orange-400',
    description: 'Disables selected capabilities (posting, applying, messaging) for a set duration.',
  },
  suspend: {
    label: 'Suspend',
    toneClass: 'border-rose-500/40 bg-rose-500/12 text-rose-400',
    description: 'Temporarily locks the account out of SkillForge until the timer expires.',
  },
  ban: {
    label: 'Ban',
    toneClass: 'border-rose-600/60 bg-rose-600/20 text-rose-300',
    description: 'Permanently bans the account at both the profile and Supabase Auth layers.',
  },
  restore: {
    label: 'Restore / Unban',
    toneClass: 'border-emerald-500/40 bg-emerald-500/12 text-[var(--sf-emerald-soft)]',
    description: 'Clears active restrictions, suspensions, or bans and restores full access.',
  },
};

function ModerationStatusPill({ profile }: { profile: Profile }) {
  const state = getEffectiveModerationState(profile);
  if (state.status === 'active') return null;

  if (state.status === 'banned') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/50 bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-400">
        <Ban className="h-2.5 w-2.5" />
        Banned
      </span>
    );
  }
  if (state.status === 'suspended') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
        <ShieldAlert className="h-2.5 w-2.5" />
        Suspended
        {state.until ? ` · until ${new Date(state.until).toLocaleDateString()}` : ''}
      </span>
    );
  }
  if (state.status === 'restricted') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/40 bg-orange-500/10 px-2 py-0.5 text-[10px] font-semibold text-orange-400">
        <ShieldAlert className="h-2.5 w-2.5" />
        Restricted ({state.restrictedActions.length})
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-[var(--sf-gold)]">
      <AlertTriangle className="h-2.5 w-2.5" />
      Warned{state.warningCount > 0 ? ` (${state.warningCount})` : ''}
    </span>
  );
}

export default function AdminDashboardPage() {
  const { user, isAdmin, isLoading: isAuthLoading } = useAuth();
  const { notify } = useToast();

  const [tab, setTab] = useState<'projects' | 'users' | 'moderation'>('projects');
  const [projects, setProjects] = useState<ProjectWithRoles[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [moderationLogs, setModerationLogs] = useState<ModerationLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [query, setQuery] = useState('');

  const [editingProject, setEditingProject] = useState<ProjectWithRoles | null>(null);
  const [boostTarget, setBoostTarget] = useState<ProjectWithRoles | null>(null);
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);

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

  const getToken = async (): Promise<string> => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) {
      throw new Error('Admin session expired. Please sign in again.');
    }
    return session.access_token;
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
        throw new Error(data?.error || 'Could not load admin data.');
      }
      setProjects((data?.projects || []) as ProjectWithRoles[]);
      setProfiles((data?.profiles || []) as Profile[]);
      setModerationLogs((data?.moderationLogs || []) as ModerationLogEntry[]);
    } catch (err) {
      notify({
        title: 'Could not load admin panel',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, notify, user]);

  useEffect(() => {
    if (!isAuthLoading) {
      void loadAdminData();
    }
  }, [isAuthLoading, loadAdminData]);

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
        title: 'Reason required',
        description: 'Select a template reason or write a custom reason.',
        tone: 'error',
      });
      return;
    }
    if (modAction === 'restrict' && modScopes.length === 0) {
      notify({
        title: 'Select at least one restriction',
        description: 'Choose which actions to restrict on this account.',
        tone: 'error',
      });
      return;
    }

    try {
      setModSubmitting(true);
      const token = await getToken();
      const durationObj = MODERATION_DURATION_OPTIONS.find((d) => d.value === modDuration);
      const res = await fetch('/api/admin/manage', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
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
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || 'Moderation action failed.');

      if (data?.profile) {
        setProfiles((prev) =>
          prev.map((p) => (p.id === modTarget.id ? (data.profile as Profile) : p))
        );
      }
      if (data?.log) {
        setModerationLogs((prev) => [data.log as ModerationLogEntry, ...prev]);
      }

      notify({
        title: `${MODERATION_ACTION_META[modAction].label} applied`,
        description: `${modTarget.full_name || modTarget.college_email} updated.`,
        tone: modAction === 'restore' ? 'success' : 'info',
      });
      setModTarget(null);
    } catch (err) {
      notify({
        title: 'Moderation failed',
        description: err instanceof Error ? err.message : 'Could not apply moderation action.',
        tone: 'error',
      });
    } finally {
      setModSubmitting(false);
    }
  };

  const handleDeleteProject = async (project: ProjectWithRoles) => {
    const confirmed = window.confirm(
      `Permanently delete "${project.title}" and all its roles/applications?`
    );
    if (!confirmed) return;
    try {
      setDeletingProjectId(project.id);
      const token = await getToken();
      const res = await fetch('/api/admin/manage', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'delete_project', projectId: project.id }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || 'Delete failed.');
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      notify({ title: 'Project deleted', description: project.title, tone: 'success' });
    } catch (err) {
      notify({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Could not delete project.',
        tone: 'error',
      });
    } finally {
      setDeletingProjectId(null);
    }
  };

  const handleQuickTierChange = async (targetProfile: Profile, nextTier: SubscriptionTier) => {
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/manage', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'update_profile',
          profileId: targetProfile.id,
          profileData: { subscription_tier: nextTier },
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || 'Tier update failed.');
      setProfiles((prev) =>
        prev.map((p) => (p.id === targetProfile.id ? { ...p, subscription_tier: nextTier } : p))
      );
      notify({
        title: 'Tier updated',
        description: `${targetProfile.full_name || targetProfile.college_email} is now ${nextTier.toUpperCase()}.`,
        tone: 'success',
      });
    } catch (err) {
      notify({
        title: 'Tier update failed',
        description: err instanceof Error ? err.message : 'Could not update tier.',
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
      const token = await getToken();
      const res = await fetch('/api/admin/manage', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'update_profile',
          profileId: editingProfile.id,
          profileData: profileDraft,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || 'Could not save profile.');
      setProfiles((prev) =>
        prev.map((p) =>
          p.id === editingProfile.id ? ((data?.profile as Profile) ?? { ...p, ...profileDraft }) : p
        )
      );
      setEditingProfile(null);
      setProfileDraft(null);
      notify({ title: 'Profile updated', tone: 'success' });
    } catch (err) {
      notify({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Could not update profile.',
        tone: 'error',
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const q = query.trim().toLowerCase();

  const filteredProjects = useMemo(() => {
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.creator?.full_name || '').toLowerCase().includes(q) ||
        (p.university?.short_name || '').toLowerCase().includes(q)
    );
  }, [projects, q]);

  const filteredProfiles = useMemo(() => {
    if (!q) return profiles;
    return profiles.filter(
      (p) =>
        (p.full_name || '').toLowerCase().includes(q) ||
        (p.college_email || '').toLowerCase().includes(q) ||
        (p.major || '').toLowerCase().includes(q) ||
        (p.university?.short_name || '').toLowerCase().includes(q) ||
        (p.account_status || 'active').toLowerCase().includes(q)
    );
  }, [profiles, q]);

  const stats = useMemo(() => {
    const openProjects = projects.filter((p) => p.status === 'Open').length;
    const boostedProjects = projects.filter((p) => isProjectBoosted(p)).length;
    const moderatedUsers = profiles.filter(
      (p) => getEffectiveModerationState(p).status !== 'active'
    ).length;
    return {
      totalProjects: projects.length,
      openProjects,
      boostedProjects,
      totalUsers: profiles.length,
      moderatedUsers,
    };
  }, [profiles, projects]);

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
    return (
      <div className="flex-1 bg-[var(--bg-canvas)] min-h-screen px-4 py-20">
        <div className="container mx-auto max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center space-y-4">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-action)]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-medium text-[var(--text-primary)]">Admin access required</h1>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            This console is restricted to the SkillForge super-admin account (
            <code className="font-mono text-[var(--text-primary)]">na.bonafena@gmail.com</code>).
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <Link href="/login" className="sf-btn-primary h-9 px-4 text-xs">
              Sign in
            </Link>
            <Link href="/dashboard" className="sf-btn-secondary h-9 px-4 text-xs">
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-[var(--bg-canvas)] min-h-screen pb-16 text-[var(--text-primary)]">
      <div className="container mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--sf-action)]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Super-Admin Console · {user.email}
            </div>
            <h1 className="mt-1 text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Platform Administration
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Manage all projects and accounts, issue warnings, restrictions, timed suspensions, or bans, and activate Rp 0 boosts.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadAdminData()}
              disabled={isLoading}
              className="sf-btn-secondary h-9 px-3 text-xs cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <Link href="/projects/create" className="sf-btn-primary h-9 px-4 text-xs">
              New project
            </Link>
          </div>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">Total projects</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {stats.totalProjects}
            </p>
            <p className="mt-0.5 text-[11px] tabular-nums text-[var(--text-secondary)]">
              {stats.openProjects} open
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">Active boosts</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--sf-gold)]">
              {stats.boostedProjects}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">Rp 0 for admin</p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">Total accounts</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {stats.totalUsers}
            </p>
            <p className="mt-0.5 text-[11px] tabular-nums text-[var(--text-secondary)]">
              {stats.moderatedUsers} moderated
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">Admin billing</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--sf-emerald-soft)]">
              Rp 0
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">All features unlocked</p>
          </div>
        </div>

        {/* Tabs & Search */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            <button
              type="button"
              onClick={() => setTab('projects')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                tab === 'projects'
                  ? 'bg-[var(--sf-action)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              Projects ({projects.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('users')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                tab === 'users'
                  ? 'bg-[var(--sf-action)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Users ({profiles.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('moderation')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                tab === 'moderation'
                  ? 'bg-[var(--sf-action)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Moderation Log ({moderationLogs.length})
            </button>
          </div>

          {tab !== 'moderation' && (
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  tab === 'projects'
                    ? 'Search projects or creators...'
                    : 'Search users, emails, or status...'
                }
                className="h-9 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-9 pr-3 text-xs"
              />
            </div>
          )}
        </div>

        {/* Content */}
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
            {filteredProjects.length === 0 ? (
              <div className="p-10 text-center text-xs text-[var(--text-muted)]">
                No matching projects.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {filteredProjects.map((project) => {
                  const boosted = isProjectBoosted(project);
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
                          {boosted && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/12 px-2 py-0.5 text-[10px] font-semibold text-[var(--sf-gold)]">
                              <Zap className="h-2.5 w-2.5" />
                              Boosted
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">
                          {project.category} · Lead: {project.creator?.full_name || 'Unknown'} ·{' '}
                          {project.roles.length} {project.roles.length === 1 ? 'role' : 'roles'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setBoostTarget(project)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 text-xs font-medium text-[var(--sf-gold)] transition-colors hover:bg-amber-500/20 cursor-pointer"
                        >
                          <Zap className="h-3.5 w-3.5" />
                          {boosted ? 'Extend (Rp 0)' : 'Boost (Rp 0)'}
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
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 text-xs font-medium text-rose-400 transition-colors hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                        <Link
                          href={`/projects/${project.id}`}
                          aria-label={`Open ${project.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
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
                No matching users.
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
                              {person.full_name || 'Unnamed User'}
                            </Link>
                            <TierBadge tier={person.subscription_tier ?? 'free'} showFree />
                            <ModerationStatusPill profile={person} />
                          </div>
                          <p className="truncate text-xs text-[var(--text-muted)]">
                            {person.college_email || person.id.slice(0, 8)} ·{' '}
                            {person.university?.short_name || 'No campus'} ·{' '}
                            {person.major || 'No major'}
                          </p>
                          {modState.status !== 'active' && modState.reason && (
                            <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                              Note: {modState.reason}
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
                              { value: 'free', label: 'Free' },
                              { value: 'plus', label: 'Plus' },
                              { value: 'pro', label: 'Pro' },
                            ]}
                            ariaLabel={`Change tier for ${person.full_name}`}
                          />
                        </div>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => openModerationModal(person)}
                            className={`inline-flex h-9 items-center gap-1 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
                              modState.status === 'active'
                                ? 'border-amber-500/40 bg-amber-500/10 text-[var(--sf-gold)] hover:bg-amber-500/20'
                                : 'border-rose-500/40 bg-rose-500/12 text-rose-400 hover:bg-rose-500/20'
                            }`}
                          >
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Moderate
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
                        <Link
                          href={`/profile/${person.id}`}
                          aria-label={`Open ${person.full_name} profile`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {moderationLogs.length === 0 ? (
              <div className="p-10 text-center text-xs text-[var(--text-muted)]">
                No moderation actions recorded yet.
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
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.toneClass}`}
                          >
                            {meta.label}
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
                          <p className="text-[11px] text-[var(--text-muted)]">
                            Expires: {new Date(entry.expires_at).toLocaleString()}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                        {new Date(entry.created_at).toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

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

      {/* Admin Moderation Modal */}
      {modTarget && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModTarget(null);
          }}
        >
          <form
            onSubmit={handleSubmitModeration}
            className="w-full max-w-xl space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Moderate account
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {modTarget.full_name || 'Unnamed User'} · {modTarget.college_email || modTarget.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModTarget(null)}
                className="rounded-lg px-2 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Close
              </button>
            </div>

            {/* Action Picker */}
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Action</span>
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
                        {meta.label}
                      </button>
                    );
                  }
                )}
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                {MODERATION_ACTION_META[modAction].description}
              </p>
            </div>

            {/* Template Reason */}
            {modAction !== 'restore' && (
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Template reason
                </span>
                <CustomSelect
                  size="sm"
                  searchable={false}
                  value={modReasonCode}
                  onChange={handleSelectReasonTemplate}
                  options={MODERATION_REASON_TEMPLATES.map((tpl) => ({
                    value: tpl.code,
                    label: tpl.label,
                    hint: tpl.legalRef,
                  }))}
                  ariaLabel="Moderation reason template"
                />
              </div>
            )}

            {/* Duration for Suspend / Restrict */}
            {(modAction === 'suspend' || modAction === 'restrict') && (
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Duration</span>
                <CustomSelect
                  size="sm"
                  searchable={false}
                  value={modDuration}
                  onChange={setModDuration}
                  options={MODERATION_DURATION_OPTIONS.map((d) => ({
                    value: d.value,
                    label: d.label,
                  }))}
                  ariaLabel="Moderation duration"
                />
              </div>
            )}

            {/* Restricted Scopes */}
            {modAction === 'restrict' && (
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Restricted actions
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
                          {opt.label}
                        </strong>
                        <span className="text-[11px] text-[var(--text-muted)]">{opt.hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Editable Reason Message */}
            <label className="block space-y-1.5 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">
                Message shown to user &amp; logged in audit trail
              </span>
              <textarea
                rows={3}
                required={modAction !== 'restore'}
                value={modReasonText}
                onChange={(e) => setModReasonText(e.target.value)}
                placeholder="Explain the policy or legal reason..."
                className="w-full rounded-xl border border-[var(--border-subtle)] p-3 text-xs"
              />
            </label>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                onClick={() => setModTarget(null)}
                className="sf-btn-secondary h-9 px-4 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={modSubmitting}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white transition-opacity disabled:opacity-50 cursor-pointer ${
                  modAction === 'ban' || modAction === 'suspend'
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : modAction === 'restore'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : 'bg-[var(--sf-action)] hover:opacity-95'
                }`}
              >
                {modAction === 'restore' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5" />
                )}
                {modSubmitting
                  ? 'Applying...'
                  : `Apply ${MODERATION_ACTION_META[modAction].label}`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Profile Editor Modal */}
      {editingProfile && profileDraft && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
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
            className="w-full max-w-xl space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Edit user profile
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
                Close
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">Full name</span>
                <input
                  type="text"
                  required
                  value={profileDraft.full_name}
                  onChange={(e) => setProfileDraft({ ...profileDraft, full_name: e.target.value })}
                  className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">Major</span>
                <input
                  type="text"
                  value={profileDraft.major}
                  onChange={(e) => setProfileDraft({ ...profileDraft, major: e.target.value })}
                  className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">Faculty</span>
                <input
                  type="text"
                  value={profileDraft.faculty}
                  onChange={(e) => setProfileDraft({ ...profileDraft, faculty: e.target.value })}
                  className="h-9 w-full rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">Tier</span>
                <CustomSelect
                  size="sm"
                  searchable={false}
                  value={profileDraft.subscription_tier}
                  onChange={(val) =>
                    setProfileDraft({ ...profileDraft, subscription_tier: val as SubscriptionTier })
                  }
                  options={[
                    { value: 'free', label: 'Free' },
                    { value: 'plus', label: 'Plus' },
                    { value: 'pro', label: 'Pro' },
                  ]}
                  ariaLabel="Subscription tier"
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
              <span className="font-medium text-[var(--text-secondary)]">Skills</span>
              <SkillCombobox
                value={profileDraft.skill_tags}
                onChange={(skills) => setProfileDraft({ ...profileDraft, skill_tags: skills })}
                placeholder="Edit user skills..."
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
                Cancel
              </button>
              <button
                type="submit"
                disabled={profileSaving}
                className="sf-btn-primary h-9 px-4 text-xs disabled:opacity-50"
              >
                {profileSaving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
