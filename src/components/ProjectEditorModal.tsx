'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, ImagePlus, Loader2, Plus, Trash2, Users, X } from 'lucide-react';
import type { Profile, ProjectCategory, ProjectStatus, ProjectWithRoles, RoleNeeded, RoleStatus } from '@/types/database';
import { dataService, supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { MEDIA_SPECS, prepareImageForCrop, uploadProjectBanner } from '@/lib/mediaUpload';
import { ImageCropper } from '@/components/profile/ImageCropper';
import { CardStylePicker } from '@/components/CardStylePicker';
import {
  normalizeCardEffects,
  normalizeCardTheme,
  type CardEffectId,
  type CardThemeId,
} from '@/lib/cardThemes';
import { PROJECT_CATEGORIES } from '@/lib/taxonomy';
import { useToast } from '@/components/ui/ToastProvider';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { CustomSelect, SearchableSelect, type SelectOption } from '@/components/ui/CustomSelect';
import { SkillCombobox } from '@/components/ui/SkillCombobox';

const STATUS_OPTIONS: SelectOption[] = [
  { value: 'Open', label: 'Open' },
  { value: 'Closed', label: 'Closed' },
];

const ROLE_STATUS_OPTIONS: SelectOption[] = [
  { value: 'Open', label: 'Open' },
  { value: 'Filled', label: 'Filled' },
];

type EditableRole = RoleNeeded & { skillsText: string; isNew?: boolean };

interface ProjectEditorModalProps {
  isOpen: boolean;
  project: ProjectWithRoles | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ProjectEditorModal({
  isOpen,
  project,
  onClose,
  onSaved,
}: ProjectEditorModalProps) {
  const { user, isAdmin } = useAuth();
  const { notify } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('Student Project');
  const [status, setStatus] = useState<ProjectStatus>('Open');
  const [deadline, setDeadline] = useState('');
  const [commitment, setCommitment] = useState('');
  const [teamSize, setTeamSize] = useState(4);
  const [crossCampus, setCrossCampus] = useState(false);
  const [isOfficial, setIsOfficial] = useState(false);
  const [officialLabel, setOfficialLabel] = useState('Official');
  const [isPinned, setIsPinned] = useState(false);
  const [cardTheme, setCardTheme] = useState<CardThemeId>('default');
  const [cardEffects, setCardEffects] = useState<CardEffectId[]>([]);
  const [bannerUrl, setBannerUrl] = useState('');
  const [bannerCropSrc, setBannerCropSrc] = useState<string | null>(null);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const [roles, setRoles] = useState<EditableRole[]>([]);
  const [deletedRoleIds, setDeletedRoleIds] = useState<string[]>([]);
  const [candidates, setCandidates] = useState<Profile[]>([]);
  const [transferTarget, setTransferTarget] = useState('');
  const [confirmTransfer, setConfirmTransfer] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTransferring, setIsTransferring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !project) return;
    setTitle(project.title);
    setDescription(project.description);
    setCategory(project.category);
    setStatus(project.status);
    setDeadline(project.application_deadline ? project.application_deadline.slice(0, 10) : '');
    setCommitment(project.time_commitment ?? '');
    setTeamSize(project.team_size ?? 4);
    setCrossCampus(Boolean(project.is_cross_campus));
    setIsOfficial(Boolean(project.is_official));
    setOfficialLabel(project.official_label || 'Official');
    setIsPinned(Boolean(project.is_pinned));
    setCardTheme(normalizeCardTheme(project.card_theme));
    setCardEffects(normalizeCardEffects(project.card_effects));
    const initialBanner =
      [project.banner_url, project.cover_seed].find(
        (candidate) => typeof candidate === 'string' && /^https?:\/\//i.test(candidate.trim())
      ) ?? '';
    setBannerUrl(initialBanner);
    setIsUploadingBanner(false);
    setRoles(
      project.roles.map((role) => ({
        ...role,
        skillsText: role.required_skills.join(', '),
      }))
    );
    setDeletedRoleIds([]);
    setTransferTarget('');
    setConfirmTransfer(false);
    setError(null);
  }, [isOpen, project]);

  useEffect(() => {
    if (!isOpen || !project) return;
    let active = true;

    dataService
      .getApplicationsForCreator(project.creator_id)
      .then(async (applications) => {
        const team = applications.filter(
          (application) =>
            application.project?.id === project.id &&
            application.applicant &&
            (application.status === 'Accepted' || application.status === 'Shortlisted')
        );
        const unique = new Map<string, Profile>();
        team.forEach((application) => {
          if (application.applicant) unique.set(application.applicant.id, application.applicant);
        });

        if (unique.size > 0) {
          if (active) setCandidates(Array.from(unique.values()));
          return;
        }

        const profiles = await dataService.getTalentProfiles({
          universityId: project.university_id,
        });
        if (active) {
          setCandidates(
            profiles.filter((profile) => profile.id !== project.creator_id).slice(0, 24)
          );
        }
      })
      .catch(() => {
        if (active) setCandidates([]);
      });

    return () => {
      active = false;
    };
  }, [isOpen, project]);

  const categoryOptions = useMemo<SelectOption[]>(() => {
    const base: SelectOption[] = PROJECT_CATEGORIES.map((item) => ({
      value: item,
      label: item,
    }));
    const extras: SelectOption[] = [];
    const seen = new Set(PROJECT_CATEGORIES.map((item) => item.toLowerCase()));
    for (const candidate of [project?.category, category]) {
      const trimmed = candidate?.trim();
      if (trimmed && !seen.has(trimmed.toLowerCase())) {
        seen.add(trimmed.toLowerCase());
        extras.push({ value: trimmed, label: trimmed });
      }
    }
    return [...extras, ...base];
  }, [category, project?.category]);

  const transferOptions = useMemo<SelectOption[]>(
    () =>
      candidates.map((candidate) => ({
        value: candidate.id,
        label: `${candidate.full_name} · ${candidate.major || 'Student'}`,
      })),
    [candidates]
  );

  if (!isOpen || !project) return null;

  const updateRole = (roleId: string, patch: Partial<EditableRole>) => {
    setRoles((current) =>
      current.map((role) => (role.id === roleId ? { ...role, ...patch } : role))
    );
  };

  const addRole = () => {
    setRoles((current) => [
      ...current,
      {
        id: `new-${Date.now()}`,
        project_id: project.id,
        role_title: '',
        required_skills: [],
        skillsText: '',
        status: 'Open' as RoleStatus,
        open_slots: 1,
        created_at: new Date().toISOString(),
        isNew: true,
      },
    ]);
  };

  const removeRole = (role: EditableRole) => {
    if (!role.isNew) setDeletedRoleIds((current) => [...current, role.id]);
    setRoles((current) => current.filter((item) => item.id !== role.id));
  };

  const uploadCroppedBanner = async (fileOrDataUrl: File | string) => {
    if (!project) return;
    setError(null);
    setIsUploadingBanner(true);
    try {
      const publicUrl = await uploadProjectBanner(project.creator_id, fileOrDataUrl, project.id);
      setBannerUrl(publicUrl);
      notify({ title: 'Project banner updated', tone: 'success' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not upload project banner.';
      setError(message);
      notify({ title: 'Banner upload failed', description: message, tone: 'error' });
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const handleBannerUpload = async (file?: File) => {
    if (!file || !project) return;
    setError(null);
    setIsUploadingBanner(true);
    const prepared = await prepareImageForCrop(file, 'project-banner');
    setIsUploadingBanner(false);

    if (!prepared.ok) {
      setError(prepared.error);
      notify({ title: 'Banner upload blocked', description: prepared.error, tone: 'error' });
      return;
    }

    if (prepared.mode === 'gif') {
      await uploadCroppedBanner(prepared.file);
      return;
    }

    setBannerCropSrc(prepared.dataUrl);
  };

  const handleRemoveBanner = () => {
    setBannerUrl('');
  };

  const handleSave = async () => {
    if (isUploadingBanner) {
      setError('Please wait for the banner upload to finish.');
      return;
    }
    if (!title.trim() || !description.trim()) {
      setError('Project title and description are required.');
      return;
    }
    const emptyRole = roles.find((role) => !role.role_title.trim());
    if (emptyRole) {
      setError('Every role needs a title, or remove the empty row.');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      const isAdminEditingOther = Boolean(isAdmin && user?.id !== project.creator_id);

      if (isAdminEditingOther) {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token) {
          throw new Error('Admin session expired. Please sign in again.');
        }

        const res = await fetch('/api/admin/manage', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            action: 'update_project',
            projectId: project.id,
            projectData: {
              title: title.trim(),
              description: description.trim(),
              category,
              status,
              application_deadline: deadline ? new Date(deadline).toISOString() : null,
              time_commitment: commitment.trim(),
              team_size: Math.max(1, Number(teamSize) || 1),
              is_cross_campus: crossCampus,
              banner_url: bannerUrl || null,
              cover_seed: bannerUrl || null,
              ...(isAdmin
                ? {
                    is_official: isOfficial,
                    official_label: isOfficial ? officialLabel.trim() || 'Official' : null,
                    is_pinned: isPinned,
                    card_theme: cardTheme,
                    card_effects: cardEffects,
                  }
                : {}),
            },
            deletedRoleIds,
            roles: roles.map((role) => ({
              id: role.id,
              isNew: role.isNew,
              role_title: role.role_title.trim(),
              required_skills: role.required_skills,
              status: role.status,
            })),
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.error || 'Admin update failed.');
        }
      } else {
        for (const roleId of deletedRoleIds) {
          await dataService.deleteRole(roleId);
        }

        for (const role of roles) {
          const payload = {
            role_title: role.role_title.trim(),
            required_skills: role.required_skills,
            status: role.status,
            open_slots: Math.max(1, Number(role.open_slots) || 1),
          };
          if (role.isNew) {
            await dataService.addRole(project.id, payload);
          } else {
            await dataService.updateRole(role.id, payload);
          }
        }

        await dataService.updateProject(project.id, {
          title: title.trim(),
          description: description.trim(),
          category,
          application_deadline: deadline ? new Date(deadline).toISOString() : null,
          time_commitment: commitment.trim(),
          team_size: Math.max(1, Number(teamSize) || 1),
          is_cross_campus: crossCampus,
          banner_url: bannerUrl || null,
          cover_seed: bannerUrl || null,
          ...(isAdmin
            ? {
                is_official: isOfficial,
                official_label: isOfficial ? officialLabel.trim() || 'Official' : null,
                is_pinned: isPinned,
                card_theme: cardTheme,
                card_effects: cardEffects,
              }
            : cardTheme === 'default' && cardEffects.length === 0
              ? { card_theme: 'default', card_effects: [] }
              : {}),
        });

        if (status !== project.status) {
          await dataService.updateProjectStatus(project.id, status);
        }
      }

      notify({ title: 'Project updated', tone: 'success' });
      onSaved();
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save this project.';
      setError(message);
      notify({ title: 'Could not update project', description: message, tone: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTransfer = async () => {
    if (!transferTarget) return;
    try {
      setIsTransferring(true);
      setError(null);
      if (isAdmin && user?.id !== project.creator_id) {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token) {
          throw new Error('Admin session expired. Please sign in again.');
        }
        const res = await fetch('/api/admin/manage', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            action: 'transfer_project',
            projectId: project.id,
            newOwnerId: transferTarget,
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.error || 'Admin transfer failed.');
      } else {
        await dataService.transferProjectOwnership(project.id, transferTarget);
      }
      notify({ title: 'Ownership transferred', tone: 'success' });
      onSaved();
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not transfer ownership.';
      setError(message);
      notify({ title: 'Transfer failed', description: message, tone: 'error' });
    } finally {
      setIsTransferring(false);
    }
  };

  return (
    <ModalPortal>
    <div
      className="fixed inset-0 z-[150] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-md sm:p-6"
      data-lenis-prevent
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-sf-border bg-sf-surface shadow-2xl">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-sf-border px-5 py-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-sf-foreground">Edit project</h2>
            <p className="mt-0.5 text-[11px] text-sf-muted">
              Update details, roles, slots, and ownership.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sf-border bg-sf-inset text-sf-muted transition-colors hover:text-sf-foreground"
            aria-label="Close project editor"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <section className="space-y-3">
            <h3 className="text-xs font-medium text-sf-muted">Project banner</h3>
            <div className="flex flex-col gap-3 rounded-2xl border border-sf-border bg-sf-inset p-3.5 sm:flex-row sm:items-center">
              <div className="relative aspect-[16/5] w-full shrink-0 overflow-hidden rounded-xl border border-sf-border bg-sf-surface sm:w-56">
                {bannerUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={bannerUrl}
                    alt={`${title || project.title} banner`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-1 text-sf-muted">
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    <span className="text-[11px] font-medium">No banner</span>
                  </div>
                )}
                {isUploadingBanner && (
                  <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-sf-canvas/80 text-xs font-medium text-sf-foreground backdrop-blur-sm">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Uploading...
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <input
                  ref={bannerInputRef}
                  type="file"
                  disabled={isUploadingBanner || isSaving}
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="sr-only"
                  onChange={(event) => {
                    void handleBannerUpload(event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isUploadingBanner || isSaving}
                    onClick={() => bannerInputRef.current?.click()}
                    className="sf-btn-secondary h-9 rounded-xl text-xs disabled:opacity-60"
                  >
                    {isUploadingBanner ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isUploadingBanner ? 'Uploading...' : 'Upload banner'}
                  </button>
                  {bannerUrl && !isUploadingBanner && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={handleRemoveBanner}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-surface px-3 text-xs font-medium text-sf-muted transition-colors hover:text-rose-400 disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove banner
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-sf-muted">
                  JPG, PNG, WebP, or GIF (max 5MB).
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-medium text-sf-muted">Project details</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[11px] font-semibold text-sf-muted">Title</span>
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className="h-10 w-full rounded-xl border border-sf-border bg-sf-inset px-3 text-sm text-sf-foreground focus:border-sf-action focus:outline-none"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[11px] font-semibold text-sf-muted">Description</span>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className="w-full resize-none rounded-xl border border-sf-border bg-sf-inset p-3 text-sm text-sf-foreground focus:border-sf-action focus:outline-none"
                />
              </label>
              <div className="space-y-1">
                <span className="block text-[11px] font-semibold text-sf-muted">Category</span>
                <SearchableSelect
                  value={category}
                  onChange={(val) => setCategory(val as ProjectCategory)}
                  options={categoryOptions}
                  allowCustom={true}
                  customOptionLabel="Other (enter custom category)..."
                  variant="inset"
                  size="md"
                  className="w-full"
                  placeholder="Select category..."
                  searchPlaceholder="Search categories or type custom..."
                  ariaLabel="Project category"
                />
              </div>
              <div className="space-y-1">
                <span className="block text-[11px] font-semibold text-sf-muted">Status</span>
                <CustomSelect
                  value={status}
                  onChange={(val) => setStatus(val as ProjectStatus)}
                  options={STATUS_OPTIONS}
                  searchable={false}
                  variant="inset"
                  size="md"
                  className="w-full"
                  ariaLabel="Project status"
                />
              </div>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-sf-muted">Apply by</span>
                <input
                  type="date"
                  value={deadline}
                  onChange={(event) => setDeadline(event.target.value)}
                  className="h-10 w-full rounded-xl border border-sf-border bg-sf-inset px-3 text-sm text-sf-foreground focus:border-sf-action focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-sf-muted">Commitment</span>
                <input
                  value={commitment}
                  onChange={(event) => setCommitment(event.target.value)}
                  placeholder="e.g. 8–10 hrs/week"
                  className="h-10 w-full rounded-xl border border-sf-border bg-sf-inset px-3 text-sm text-sf-foreground placeholder:text-sf-quiet focus:border-sf-action focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-sf-muted">Team size</span>
                <input
                  type="number"
                  min={1}
                  value={teamSize}
                  onChange={(event) => setTeamSize(Number(event.target.value))}
                  className="h-10 w-full rounded-xl border border-sf-border bg-sf-inset px-3 text-sm text-sf-foreground focus:border-sf-action focus:outline-none"
                />
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-sf-border bg-sf-inset px-3 py-2 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={crossCampus}
                  onChange={(event) => setCrossCampus(event.target.checked)}
                  className="h-4 w-4 accent-[var(--sf-action)]"
                />
                <span className="text-xs font-medium text-sf-foreground">
                  Open this project to other campuses
                </span>
              </label>
            </div>
          </section>

          {isAdmin && (
            <section className="space-y-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.05] p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[var(--sf-emerald-soft)]">
                  Admin Controls · Official Post &amp; Pin
                </h3>
                <span className="text-[10px] font-medium text-[var(--text-muted)]">
                  Admin only
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex items-center gap-2 rounded-xl border border-sf-border bg-sf-surface px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={isOfficial}
                    onChange={(event) => setIsOfficial(event.target.checked)}
                    className="h-4 w-4 accent-[var(--sf-action)]"
                  />
                  <span className="text-xs font-medium text-sf-foreground">
                    Enable Official Post badge
                  </span>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-sf-border bg-sf-surface px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(event) => setIsPinned(event.target.checked)}
                    className="h-4 w-4 accent-[var(--sf-action)]"
                  />
                  <span className="text-xs font-medium text-sf-foreground">
                    Pin to top of Opportunities
                  </span>
                </label>
                {isOfficial && (
                  <label className="space-y-1 sm:col-span-2">
                    <span className="text-[11px] font-semibold text-sf-muted">
                      Official Badge Label
                    </span>
                    <input
                      value={officialLabel}
                      onChange={(event) => setOfficialLabel(event.target.value)}
                      placeholder="e.g. Official, SkillForge Core, BEM UI"
                      className="h-9 w-full rounded-xl border border-sf-border bg-sf-surface px-3 text-xs text-sf-foreground focus:border-sf-action focus:outline-none"
                    />
                  </label>
                )}
              </div>
            </section>
          )}

          <section className="space-y-3 rounded-2xl border border-sf-border bg-sf-inset/40 p-4">
            <CardStylePicker
              theme={cardTheme}
              effects={cardEffects}
              onChangeTheme={setCardTheme}
              onChangeEffects={setCardEffects}
              isAdmin={isAdmin}
              previewTitle={title || project.title}
              previewCategory={category}
              previewOfficial={isOfficial}
              previewOfficialLabel={officialLabel}
              compact
            />
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-medium text-sf-muted">
                Roles &amp; slots ({roles.length})
              </h3>
              <button type="button" onClick={addRole} className="sf-btn-secondary h-9 text-xs">
                <Plus className="h-3.5 w-3.5" />
                Add role
              </button>
            </div>

            {roles.length === 0 && (
              <p className="rounded-xl border border-dashed border-sf-border p-4 text-center text-xs text-sf-muted">
                No roles yet. Add the first position to keep recruiting.
              </p>
            )}

            {roles.map((role) => (
              <div key={role.id} className="rounded-2xl border border-sf-border bg-sf-inset/60 p-3">
                <div className="grid gap-2 sm:grid-cols-[1fr_100px_110px_36px]">
                  <input
                    value={role.role_title}
                    onChange={(event) => updateRole(role.id, { role_title: event.target.value })}
                    placeholder="Role title"
                    className="h-9 rounded-xl border border-sf-border bg-sf-surface px-3 text-xs text-sf-foreground placeholder:text-sf-quiet focus:border-sf-action focus:outline-none"
                  />
                  <label className="relative">
                    <span className="sr-only">Open slots</span>
                    <input
                      type="number"
                      min={1}
                      value={role.open_slots ?? 1}
                      onChange={(event) =>
                        updateRole(role.id, { open_slots: Number(event.target.value) })
                      }
                      className="h-9 w-full rounded-xl border border-sf-border bg-sf-surface px-2 text-xs text-sf-foreground focus:border-sf-action focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-medium text-sf-quiet">
                      slots
                    </span>
                  </label>
                  <CustomSelect
                    value={role.status}
                    onChange={(val) => updateRole(role.id, { status: val as RoleStatus })}
                    options={ROLE_STATUS_OPTIONS}
                    searchable={false}
                    variant="surface"
                    size="sm"
                    className="w-full"
                    ariaLabel={`Status for ${role.role_title || 'role'}`}
                  />
                  <button
                    type="button"
                    onClick={() => removeRole(role)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sf-border bg-sf-surface text-sf-muted transition-colors hover:border-rose-500/40 hover:text-rose-400"
                    aria-label={`Delete ${role.role_title || 'role'}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <SkillCombobox
                    value={role.required_skills}
                    onChange={(next) =>
                      updateRole(role.id, {
                        required_skills: next,
                        skillsText: next.join(', '),
                      })
                    }
                    placeholder="Add required skills..."
                    className="sm:col-span-4"
                    ariaLabel={`Required skills for ${role.role_title || 'role'}`}
                  />
                </div>
              </div>
            ))}
          </section>

          <section className="space-y-3 rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] p-4">
            <div className="flex items-start gap-2">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <h3 className="text-xs font-medium text-[var(--sf-gold)]">
                  Transfer ownership
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-sf-muted">
                  The new owner gets full editing access. You will become a regular member.
                </p>
              </div>
            </div>

            {candidates.length === 0 ? (
              <p className="text-[11px] text-sf-muted">
                No teammates available yet. Shortlist or accept an applicant first.
              </p>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <SearchableSelect
                  value={transferTarget}
                  onChange={(val) => {
                    setTransferTarget(val);
                    setConfirmTransfer(false);
                  }}
                  options={transferOptions}
                  variant="surface"
                  size="sm"
                  className="min-w-0 flex-1"
                  placeholder="Choose a teammate"
                  searchPlaceholder="Search teammates..."
                  ariaLabel="Choose a teammate for ownership transfer"
                />
                {confirmTransfer ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmTransfer(false)}
                      className="h-9 rounded-xl border border-sf-border bg-sf-inset px-3 text-xs font-semibold text-sf-muted"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleTransfer}
                      disabled={isTransferring}
                      className="h-9 rounded-xl bg-amber-500 px-3 text-xs font-bold disabled:opacity-60"
                    >
                      {isTransferring ? 'Transferring...' : 'Confirm transfer'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!transferTarget}
                    onClick={() => setConfirmTransfer(true)}
                    className="h-9 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 text-xs font-bold text-amber-300 disabled:opacity-40"
                  >
                    Transfer
                  </button>
                )}
              </div>
            )}
          </section>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-sf-border bg-sf-surface px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-sf-border bg-sf-inset px-4 text-xs font-semibold text-sf-muted transition-colors hover:text-sf-foreground"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="sf-button-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold disabled:opacity-60"
          >
            <Check className="h-3.5 w-3.5" />
            {isSaving ? 'Saving...' : 'Save project'}
          </button>
        </div>
      </div>
    </div>
    {bannerCropSrc && (
      <ImageCropper
        src={bannerCropSrc}
        aspect={MEDIA_SPECS['project-banner'].aspect}
        title="Crop project banner"
        outputWidth={MEDIA_SPECS['project-banner'].outputWidth}
        minWidth={MEDIA_SPECS['project-banner'].minWidth}
        minHeight={MEDIA_SPECS['project-banner'].minHeight}
        onCancel={() => setBannerCropSrc(null)}
        onSave={(croppedDataUrl) => {
          setBannerCropSrc(null);
          void uploadCroppedBanner(croppedDataUrl);
        }}
      />
    )}
    </ModalPortal>
  );
}
