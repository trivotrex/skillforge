'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, ImagePlus, Loader2, Plus, Trash2, Users, X } from 'lucide-react';
import type { Profile, ProjectCategory, ProjectStatus, ProjectWithRoles, RoleNeeded, RoleStatus } from '@/types/database';
import { dataService, supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { translateCategory } from '@/lib/i18n';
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
  const { language, isId } = useLanguage();
  const { notify } = useToast();

  const statusOptions = useMemo<SelectOption[]>(
    () => [
      { value: 'Open', label: isId ? 'Terbuka' : 'Open' },
      { value: 'Closed', label: isId ? 'Ditutup' : 'Closed' },
    ],
    [isId]
  );

  const roleStatusOptions = useMemo<SelectOption[]>(
    () => [
      { value: 'Open', label: isId ? 'Terbuka' : 'Open' },
      { value: 'Filled', label: isId ? 'Terisi' : 'Filled' },
    ],
    [isId]
  );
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
      label: translateCategory(item, language),
    }));
    const extras: SelectOption[] = [];
    const seen = new Set(PROJECT_CATEGORIES.map((item) => item.toLowerCase()));
    for (const candidate of [project?.category, category]) {
      const trimmed = candidate?.trim();
      if (trimmed && !seen.has(trimmed.toLowerCase())) {
        seen.add(trimmed.toLowerCase());
        extras.push({ value: trimmed, label: translateCategory(trimmed, language) });
      }
    }
    return [...extras, ...base];
  }, [category, language, project?.category]);

  const transferOptions = useMemo<SelectOption[]>(
    () =>
      candidates.map((candidate) => ({
        value: candidate.id,
        label: `${candidate.full_name} · ${candidate.major || (isId ? 'Mahasiswa' : 'Student')}`,
      })),
    [candidates, isId]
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
      notify({ title: isId ? 'Banner proyek diperbarui' : 'Project banner updated', tone: 'success' });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : isId
            ? 'Gagal mengunggah banner proyek.'
            : 'Could not upload project banner.';
      setError(message);
      notify({
        title: isId ? 'Gagal mengunggah banner' : 'Banner upload failed',
        description: message,
        tone: 'error',
      });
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
      notify({
        title: isId ? 'Unggahan banner diblokir' : 'Banner upload blocked',
        description: prepared.error,
        tone: 'error',
      });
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
      setError(isId ? 'Tunggu unggahan banner selesai terlebih dahulu.' : 'Please wait for the banner upload to finish.');
      return;
    }
    if (!title.trim() || !description.trim()) {
      setError(isId ? 'Judul dan deskripsi proyek wajib diisi.' : 'Project title and description are required.');
      return;
    }
    const emptyRole = roles.find((role) => !role.role_title.trim());
    if (emptyRole) {
      setError(isId ? 'Setiap peran memerlukan judul, atau hapus baris yang kosong.' : 'Every role needs a title, or remove the empty row.');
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

      notify({ title: isId ? 'Proyek diperbarui' : 'Project updated', tone: 'success' });
      onSaved();
      onClose();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : isId
            ? 'Gagal menyimpan proyek ini.'
            : 'Could not save this project.';
      setError(message);
      notify({
        title: isId ? 'Gagal memperbarui proyek' : 'Could not update project',
        description: message,
        tone: 'error',
      });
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
          throw new Error(isId ? 'Sesi admin berakhir. Silakan masuk kembali.' : 'Admin session expired. Please sign in again.');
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
        if (!res.ok) throw new Error(data?.error || (isId ? 'Transfer admin gagal.' : 'Admin transfer failed.'));
      } else {
        await dataService.transferProjectOwnership(project.id, transferTarget);
      }
      notify({ title: isId ? 'Kepemilikan dipindahkan' : 'Ownership transferred', tone: 'success' });
      onSaved();
      onClose();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : isId
            ? 'Gagal memindahkan kepemilikan.'
            : 'Could not transfer ownership.';
      setError(message);
      notify({
        title: isId ? 'Transfer gagal' : 'Transfer failed',
        description: message,
        tone: 'error',
      });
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
            <h2 className="text-lg font-bold tracking-tight text-sf-foreground">
              {isId ? 'Edit proyek' : 'Edit project'}
            </h2>
            <p className="mt-0.5 text-[11px] text-sf-muted">
              {isId
                ? 'Perbarui detail, peran, kuota, dan kepemilikan.'
                : 'Update details, roles, slots, and ownership.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sf-border bg-sf-inset text-sf-muted transition-colors hover:text-sf-foreground"
            aria-label={isId ? 'Tutup editor proyek' : 'Close project editor'}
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
            <h3 className="text-xs font-medium text-sf-muted">
              {isId ? 'Banner proyek' : 'Project banner'}
            </h3>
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
                    <span className="text-[11px] font-medium">
                      {isId ? 'Tanpa banner' : 'No banner'}
                    </span>
                  </div>
                )}
                {isUploadingBanner && (
                  <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-sf-canvas/80 text-xs font-medium text-sf-foreground backdrop-blur-sm">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    {isId ? 'Mengunggah...' : 'Uploading...'}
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
                    {isUploadingBanner
                      ? isId
                        ? 'Mengunggah...'
                        : 'Uploading...'
                      : isId
                        ? 'Unggah banner'
                        : 'Upload banner'}
                  </button>
                  {bannerUrl && !isUploadingBanner && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={handleRemoveBanner}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-surface px-3 text-xs font-medium text-sf-muted transition-colors hover:text-rose-400 disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {isId ? 'Hapus banner' : 'Remove banner'}
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-sf-muted">
                  {isId ? 'JPG, PNG, WebP, atau GIF (maks 5MB).' : 'JPG, PNG, WebP, or GIF (max 5MB).'}
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-medium text-sf-muted">
              {isId ? 'Detail proyek' : 'Project details'}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[11px] font-semibold text-sf-muted">
                  {isId ? 'Judul' : 'Title'}
                </span>
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className="h-10 w-full rounded-xl border border-sf-border bg-sf-inset px-3 text-sm text-sf-foreground focus:border-sf-action focus:outline-none"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[11px] font-semibold text-sf-muted">
                  {isId ? 'Deskripsi' : 'Description'}
                </span>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className="w-full resize-none rounded-xl border border-sf-border bg-sf-inset p-3 text-sm text-sf-foreground focus:border-sf-action focus:outline-none"
                />
              </label>
              <div className="space-y-1">
                <span className="block text-[11px] font-semibold text-sf-muted">
                  {isId ? 'Kategori' : 'Category'}
                </span>
                <SearchableSelect
                  value={category}
                  onChange={(val) => setCategory(val as ProjectCategory)}
                  options={categoryOptions}
                  allowCustom={true}
                  customOptionLabel={
                    isId ? 'Lainnya (masukkan kategori kustom)...' : 'Other (enter custom category)...'
                  }
                  variant="inset"
                  size="md"
                  className="w-full"
                  placeholder={isId ? 'Pilih kategori...' : 'Select category...'}
                  searchPlaceholder={
                    isId ? 'Cari kategori atau ketik kustom...' : 'Search categories or type custom...'
                  }
                  ariaLabel={isId ? 'Kategori proyek' : 'Project category'}
                />
              </div>
              <div className="space-y-1">
                <span className="block text-[11px] font-semibold text-sf-muted">Status</span>
                <CustomSelect
                  value={status}
                  onChange={(val) => setStatus(val as ProjectStatus)}
                  options={statusOptions}
                  searchable={false}
                  variant="inset"
                  size="md"
                  className="w-full"
                  ariaLabel={isId ? 'Status proyek' : 'Project status'}
                />
              </div>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-sf-muted">
                  {isId ? 'Batas lamaran' : 'Apply by'}
                </span>
                <input
                  type="date"
                  value={deadline}
                  onChange={(event) => setDeadline(event.target.value)}
                  className="h-10 w-full rounded-xl border border-sf-border bg-sf-inset px-3 text-sm text-sf-foreground focus:border-sf-action focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-sf-muted">
                  {isId ? 'Komitmen waktu' : 'Commitment'}
                </span>
                <input
                  value={commitment}
                  onChange={(event) => setCommitment(event.target.value)}
                  placeholder={isId ? 'mis. 8–10 jam/minggu' : 'e.g. 8–10 hrs/week'}
                  className="h-10 w-full rounded-xl border border-sf-border bg-sf-inset px-3 text-sm text-sf-foreground placeholder:text-sf-quiet focus:border-sf-action focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-sf-muted">
                  {isId ? 'Ukuran tim' : 'Team size'}
                </span>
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
                  {isId ? 'Buka proyek ini untuk kampus lain' : 'Open this project to other campuses'}
                </span>
              </label>
            </div>
          </section>

          {isAdmin && (
            <section className="space-y-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.05] p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[var(--sf-emerald-soft)]">
                  {isId ? 'Kontrol Admin · Post Resmi & Sematkan' : 'Admin Controls · Official Post & Pin'}
                </h3>
                <span className="text-[10px] font-medium text-[var(--text-muted)]">
                  {isId ? 'Khusus Admin' : 'Admin only'}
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
                    {isId ? 'Aktifkan lencana Post Resmi' : 'Enable Official Post badge'}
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
                    {isId ? 'Sematkan di atas daftar Peluang' : 'Pin to top of Opportunities'}
                  </span>
                </label>
                {isOfficial && (
                  <label className="space-y-1 sm:col-span-2">
                    <span className="text-[11px] font-semibold text-sf-muted">
                      {isId ? 'Label Lencana Resmi' : 'Official Badge Label'}
                    </span>
                    <input
                      value={officialLabel}
                      onChange={(event) => setOfficialLabel(event.target.value)}
                      placeholder={isId ? 'mis. Resmi, SkillForge Core, BEM UI' : 'e.g. Official, SkillForge Core, BEM UI'}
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
                {isId ? `Peran & kuota (${roles.length})` : `Roles & slots (${roles.length})`}
              </h3>
              <button type="button" onClick={addRole} className="sf-btn-secondary h-9 text-xs">
                <Plus className="h-3.5 w-3.5" />
                {isId ? 'Tambah peran' : 'Add role'}
              </button>
            </div>

            {roles.length === 0 && (
              <p className="rounded-xl border border-dashed border-sf-border p-4 text-center text-xs text-sf-muted">
                {isId
                  ? 'Belum ada peran. Tambahkan posisi pertama untuk terus merekrut.'
                  : 'No roles yet. Add the first position to keep recruiting.'}
              </p>
            )}

            {roles.map((role) => (
              <div key={role.id} className="rounded-2xl border border-sf-border bg-sf-inset/60 p-3">
                <div className="grid gap-2 sm:grid-cols-[1fr_100px_110px_36px]">
                  <input
                    value={role.role_title}
                    onChange={(event) => updateRole(role.id, { role_title: event.target.value })}
                    placeholder={isId ? 'Judul peran' : 'Role title'}
                    className="h-9 rounded-xl border border-sf-border bg-sf-surface px-3 text-xs text-sf-foreground placeholder:text-sf-quiet focus:border-sf-action focus:outline-none"
                  />
                  <label className="relative">
                    <span className="sr-only">{isId ? 'Kuota terbuka' : 'Open slots'}</span>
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
                      {isId ? 'kuota' : 'slots'}
                    </span>
                  </label>
                  <CustomSelect
                    value={role.status}
                    onChange={(val) => updateRole(role.id, { status: val as RoleStatus })}
                    options={roleStatusOptions}
                    searchable={false}
                    variant="surface"
                    size="sm"
                    className="w-full"
                    ariaLabel={isId ? `Status untuk ${role.role_title || 'peran'}` : `Status for ${role.role_title || 'role'}`}
                  />
                  <button
                    type="button"
                    onClick={() => removeRole(role)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sf-border bg-sf-surface text-sf-muted transition-colors hover:border-rose-500/40 hover:text-rose-400"
                    aria-label={isId ? `Hapus ${role.role_title || 'peran'}` : `Delete ${role.role_title || 'role'}`}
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
                    placeholder={isId ? 'Tambah skill yang dibutuhkan...' : 'Add required skills...'}
                    className="sm:col-span-4"
                    ariaLabel={
                      isId
                        ? `Skill yang dibutuhkan untuk ${role.role_title || 'peran'}`
                        : `Required skills for ${role.role_title || 'role'}`
                    }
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
                  {isId ? 'Pindahkan kepemilikan' : 'Transfer ownership'}
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-sf-muted">
                  {isId
                    ? 'Pemilik baru mendapat akses edit penuh. Kamu akan menjadi anggota biasa.'
                    : 'The new owner gets full editing access. You will become a regular member.'}
                </p>
              </div>
            </div>

            {candidates.length === 0 ? (
              <p className="text-[11px] text-sf-muted">
                {isId
                  ? 'Belum ada rekan tim. Pilih atau terima pelamar terlebih dahulu.'
                  : 'No teammates available yet. Shortlist or accept an applicant first.'}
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
                  placeholder={isId ? 'Pilih rekan tim' : 'Choose a teammate'}
                  searchPlaceholder={isId ? 'Cari rekan tim...' : 'Search teammates...'}
                  ariaLabel={isId ? 'Pilih rekan tim untuk pemindahan kepemilikan' : 'Choose a teammate for ownership transfer'}
                />
                {confirmTransfer ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmTransfer(false)}
                      className="h-9 rounded-xl border border-sf-border bg-sf-inset px-3 text-xs font-semibold text-sf-muted"
                    >
                      {isId ? 'Batal' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={handleTransfer}
                      disabled={isTransferring}
                      className="h-9 rounded-xl bg-amber-500 px-3 text-xs font-bold disabled:opacity-60"
                    >
                      {isTransferring
                        ? isId
                          ? 'Memindahkan...'
                          : 'Transferring...'
                        : isId
                          ? 'Konfirmasi pemindahan'
                          : 'Confirm transfer'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!transferTarget}
                    onClick={() => setConfirmTransfer(true)}
                    className="h-9 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 text-xs font-bold text-amber-300 disabled:opacity-40"
                  >
                    {isId ? 'Pindahkan' : 'Transfer'}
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
            {isId ? 'Batal' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="sf-button-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold disabled:opacity-60"
          >
            <Check className="h-3.5 w-3.5" />
            {isSaving ? (isId ? 'Menyimpan...' : 'Saving...') : isId ? 'Simpan proyek' : 'Save project'}
          </button>
        </div>
      </div>
    </div>
    {bannerCropSrc && (
      <ImageCropper
        src={bannerCropSrc}
        aspect={MEDIA_SPECS['project-banner'].aspect}
        title={isId ? 'Potong banner proyek' : 'Crop project banner'}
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
