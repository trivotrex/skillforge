'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Plus, Trash2, Users, X } from 'lucide-react';
import type { ApplicationRequirementKey, Profile, ProjectCategory, ProjectStatus, ProjectWithRoles, RoleNeeded, RoleStatus } from '@/types/database';
import {
  APPLICATION_REQUIREMENT_KEYS,
  APPLICATION_REQUIREMENT_META,
  normalizeApplicantRequirements,
} from '@/lib/profileRequirements';
import { dataService, supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { translateCategory } from '@/lib/i18n';
import { ProjectMediaUploader } from '@/components/ProjectMediaUploader';
import { CardStylePicker } from '@/components/CardStylePicker';
import {
  normalizeCardEffects,
  normalizeCardTheme,
  type CardEffectId,
  type CardThemeId,
} from '@/lib/cardThemes';
import { PROJECT_CATEGORIES } from '@/lib/taxonomy';
import {
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_TITLE_MAX_LENGTH,
  validateProjectTextLimits,
} from '@/lib/projectLimits';
import { toDeadlineEndOfDayIso } from '@/lib/projectDeadline';
import { isValidMediaUrl } from '@/lib/mediaUpload';
import { sanitizeExternalUrl } from '@/lib/posterQr';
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
  const [customCategory, setCustomCategory] = useState('');
  const customCategoryInputRef = useRef<HTMLInputElement | null>(null);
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
  const [posterUrl, setPosterUrl] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [requiredApplicantFields, setRequiredApplicantFields] = useState<
    ApplicationRequirementKey[]
  >([]);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [roles, setRoles] = useState<EditableRole[]>([]);
  const [deletedRoleIds, setDeletedRoleIds] = useState<string[]>([]);
  const [candidates, setCandidates] = useState<Profile[]>([]);
  const [transferTarget, setTransferTarget] = useState('');
  const [confirmTransfer, setConfirmTransfer] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTransferring, setIsTransferring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isOtherCategory = category.trim().toLowerCase() === 'other';
  const resolvedCategory: ProjectCategory = isOtherCategory
    ? customCategory.trim() || 'Other'
    : category;

  useEffect(() => {
    if (!isOpen || !project) return;
    setTitle(project.title);
    setDescription(project.description);
    const knownCategory = PROJECT_CATEGORIES.some(
      (item) => item.toLowerCase() === (project.category || '').trim().toLowerCase()
    );
    if (knownCategory) {
      setCategory(project.category);
      setCustomCategory('');
    } else if (project.category?.trim()) {
      setCategory('Other');
      setCustomCategory(project.category.trim());
    } else {
      setCategory('Web App');
      setCustomCategory('');
    }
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
      [project.banner_url, project.cover_seed].find((candidate) => isValidMediaUrl(candidate)) ??
      '';
    const initialPoster = isValidMediaUrl(project.poster_url) ? project.poster_url.trim() : '';
    setBannerUrl(initialBanner);
    setPosterUrl(initialPoster);
    setCtaLabel(project.cta_label ?? '');
    setCtaUrl(project.cta_url ?? '');
    setRequiredApplicantFields(
      normalizeApplicantRequirements(project.required_applicant_fields)
    );
    setIsUploadingMedia(false);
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
    if (isOtherCategory && isOpen) {
      requestAnimationFrame(() => customCategoryInputRef.current?.focus());
    }
  }, [isOtherCategory, isOpen]);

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

  const categoryOptions = useMemo<SelectOption[]>(
    () =>
      PROJECT_CATEGORIES.map((item) => ({
        value: item,
        label: translateCategory(item, language),
      })),
    [language]
  );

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
        id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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

  const handleSave = async () => {
    if (isUploadingMedia) {
      setError(
        isId
          ? 'Tunggu unggahan media selesai terlebih dahulu.'
          : 'Please wait for the media upload to finish.'
      );
      return;
    }
    if (!title.trim() || !description.trim()) {
      setError(
        isId
          ? 'Judul dan deskripsi proyek wajib diisi.'
          : 'Project title and description are required.'
      );
      return;
    }
    const lengthError = validateProjectTextLimits(title, description, isId);
    if (lengthError) {
      setError(lengthError);
      return;
    }
    const emptyRole = roles.find((role) => !role.role_title.trim());
    if (emptyRole) {
      setError(
        isId
          ? 'Setiap peran memerlukan judul, atau hapus baris yang kosong.'
          : 'Every role needs a title, or remove the empty row.'
      );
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
              category: resolvedCategory,
              status,
              application_deadline: toDeadlineEndOfDayIso(deadline),
              time_commitment: commitment.trim(),
              team_size: Math.max(1, Number(teamSize) || 1),
              is_cross_campus: crossCampus,
              banner_url: bannerUrl || null,
              poster_url: posterUrl || null,
              cta_label: ctaUrl.trim() ? ctaLabel.trim() || (isId ? 'Daftar Sekarang' : 'Register Now') : null,
              cta_url: ctaUrl.trim() ? sanitizeExternalUrl(ctaUrl) : null,
              required_applicant_fields: requiredApplicantFields,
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
          category: resolvedCategory,
          application_deadline: toDeadlineEndOfDayIso(deadline),
          time_commitment: commitment.trim(),
          team_size: Math.max(1, Number(teamSize) || 1),
          is_cross_campus: crossCampus,
          banner_url: bannerUrl || null,
          poster_url: posterUrl || null,
          cta_label: ctaUrl.trim() ? ctaLabel.trim() || (isId ? 'Daftar Sekarang' : 'Register Now') : null,
          cta_url: ctaUrl.trim() ? sanitizeExternalUrl(ctaUrl) : null,
          required_applicant_fields: requiredApplicantFields,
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
            action: 'transfer_project',
            projectId: project.id,
            newOwnerId: transferTarget,
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok)
          throw new Error(data?.error || (isId ? 'Transfer admin gagal.' : 'Admin transfer failed.'));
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
        className="fixed inset-0 z-[150] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm sm:p-6"
        data-lenis-prevent
        role="presentation"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div className="my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-[var(--sf-border-strong)] bg-[var(--sf-surface)] shadow-2xl">
          {/* Header */}
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--sf-border)] px-5 py-4">
            <div>
              <h2 className="text-lg font-medium tracking-tight text-[var(--sf-foreground)]">
                {isId ? 'Edit proyek' : 'Edit project'}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--sf-text-muted)]">
                {isId
                  ? 'Perbarui detail, media poster, peran, kuota, dan kepemilikan.'
                  : 'Update details, poster media, roles, slots, and ownership.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] text-[var(--sf-text-muted)] transition-colors hover:text-[var(--sf-foreground)] cursor-pointer"
              aria-label={isId ? 'Tutup editor proyek' : 'Close project editor'}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Flat Hairline-Separated Body */}
          <div className="min-h-0 flex-1 divide-y divide-[var(--sf-border)] overflow-y-auto px-5">
            {error && (
              <div className="py-4">
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-[var(--sf-maroon)]/40 bg-[var(--sf-maroon)]/10 px-3 py-2.5 text-xs font-medium text-[var(--sf-maroon)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              </div>
            )}

            {/* 1. Media & Poster */}
            <section className="space-y-3 py-5">
              <h3 className="text-xs font-semibold text-[var(--sf-foreground)]">
                {isId ? 'Media & Poster' : 'Media & Poster'}
              </h3>
              <ProjectMediaUploader
                userId={user?.id || project.creator_id}
                projectId={project.id}
                bannerUrl={bannerUrl}
                posterUrl={posterUrl}
                onChangeBannerUrl={setBannerUrl}
                onChangePosterUrl={setPosterUrl}
                onUploadingChange={setIsUploadingMedia}
                disabled={isSaving}
                onError={setError}
              />
            </section>

            {/* 2. Project Details */}
            <section className="space-y-3 py-5">
              <h3 className="text-xs font-semibold text-[var(--sf-foreground)]">
                {isId ? 'Detail proyek' : 'Project details'}
              </h3>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <label className="space-y-1.5 sm:col-span-2">
                  <span className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--sf-text-muted)]">
                    <span>{isId ? 'Judul' : 'Title'}</span>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        title.length > PROJECT_TITLE_MAX_LENGTH
                          ? 'font-medium text-[var(--sf-maroon)]'
                          : title.length === PROJECT_TITLE_MAX_LENGTH
                            ? 'text-[var(--sf-maroon)]'
                            : 'text-[var(--sf-text-quiet)]'
                      }`}
                    >
                      {title.length}/{PROJECT_TITLE_MAX_LENGTH}
                    </span>
                  </span>
                  <input
                    maxLength={PROJECT_TITLE_MAX_LENGTH}
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    className="h-10 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-3 text-sm text-[var(--sf-foreground)] focus:border-[var(--sf-action)] focus:outline-none"
                  />
                </label>

                <label className="space-y-1.5 sm:col-span-2">
                  <span className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--sf-text-muted)]">
                    <span>{isId ? 'Deskripsi' : 'Description'}</span>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        description.length > PROJECT_DESCRIPTION_MAX_LENGTH
                          ? 'font-medium text-[var(--sf-maroon)]'
                          : description.length === PROJECT_DESCRIPTION_MAX_LENGTH
                            ? 'text-[var(--sf-maroon)]'
                            : 'text-[var(--sf-text-quiet)]'
                      }`}
                    >
                      {description.length}/{PROJECT_DESCRIPTION_MAX_LENGTH}
                    </span>
                  </span>
                  <textarea
                    rows={4}
                    maxLength={PROJECT_DESCRIPTION_MAX_LENGTH}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    className="w-full resize-y rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] p-3 text-sm text-[var(--sf-foreground)] focus:border-[var(--sf-action)] focus:outline-none"
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[var(--sf-text-muted)]">
                    {isId ? 'Kategori' : 'Category'}
                  </span>
                  <SearchableSelect
                    value={category}
                    onChange={(val) => {
                      setCategory(val as ProjectCategory);
                      if (val.trim().toLowerCase() !== 'other') {
                        setCustomCategory('');
                      }
                    }}
                    options={categoryOptions}
                    allowCustom={true}
                    otherInlineMode={true}
                    customOptionLabel={
                      isId ? 'Lainnya (tulis kategori kustom)' : 'Other (enter custom category)'
                    }
                    variant="inset"
                    size="md"
                    className="w-full"
                    placeholder={isId ? 'Pilih kategori' : 'Select category'}
                    searchPlaceholder={
                      isId ? 'Cari kategori atau ketik kustom' : 'Search categories or type custom'
                    }
                    ariaLabel={isId ? 'Kategori proyek' : 'Project category'}
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[var(--sf-text-muted)]">
                    Status
                  </span>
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

                {isOtherCategory && (
                  <label className="space-y-1.5 sm:col-span-2">
                    <span className="text-xs font-medium text-[var(--sf-text-muted)]">
                      {isId ? 'Kategori kustom' : 'Custom category'}
                    </span>
                    <input
                      ref={customCategoryInputRef}
                      type="text"
                      value={customCategory}
                      onChange={(event) => setCustomCategory(event.target.value)}
                      placeholder={
                        isId
                          ? 'mis., Kepanitiaan Fakultas, Riset Bioteknologi'
                          : 'e.g., Faculty Committee, Biotech Research'
                      }
                      className="h-10 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-3 text-sm text-[var(--sf-foreground)] placeholder:text-[var(--sf-text-quiet)] focus:border-[var(--sf-action)] focus:outline-none"
                    />
                  </label>
                )}

                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-[var(--sf-text-muted)]">
                    {isId ? 'Batas lamaran' : 'Apply by'}
                  </span>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(event) => setDeadline(event.target.value)}
                    className="h-10 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-3 text-sm text-[var(--sf-foreground)] focus:border-[var(--sf-action)] focus:outline-none"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-[var(--sf-text-muted)]">
                    {isId ? 'Komitmen waktu' : 'Commitment'}
                  </span>
                  <input
                    value={commitment}
                    onChange={(event) => setCommitment(event.target.value)}
                    placeholder={isId ? 'mis. 8–10 jam/minggu' : 'e.g. 8–10 hrs/week'}
                    className="h-10 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-3 text-sm text-[var(--sf-foreground)] placeholder:text-[var(--sf-text-quiet)] focus:border-[var(--sf-action)] focus:outline-none"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-[var(--sf-text-muted)]">
                    {isId ? 'Ukuran tim' : 'Team size'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={teamSize}
                    onChange={(event) => setTeamSize(Number(event.target.value))}
                    className="h-10 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-3 text-sm tabular-nums text-[var(--sf-foreground)] focus:border-[var(--sf-action)] focus:outline-none"
                  />
                </label>

                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--sf-foreground)]">
                    <input
                      type="checkbox"
                      checked={crossCampus}
                      onChange={(event) => setCrossCampus(event.target.checked)}
                      className="h-4 w-4 rounded accent-[var(--sf-action)]"
                    />
                    <span>
                      {isId ? 'Buka untuk kampus lain' : 'Open to other campuses'}
                    </span>
                  </label>
                </div>

                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-[var(--sf-text-muted)]">
                    {isId ? 'Teks tombol kustom (Opsional)' : 'Custom button text (Optional)'}
                  </span>
                  <input
                    type="text"
                    maxLength={40}
                    value={ctaLabel}
                    onChange={(event) => setCtaLabel(event.target.value)}
                    placeholder={isId ? 'Daftar Sekarang' : 'Register Now'}
                    className="h-10 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-3 text-sm text-[var(--sf-foreground)] placeholder:text-[var(--sf-text-quiet)] focus:border-[var(--sf-action)] focus:outline-none"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-[var(--sf-text-muted)]">
                    {isId ? 'Tautan tombol kustom (https://...)' : 'Custom button link (https://...)'}
                  </span>
                  <input
                    type="url"
                    value={ctaUrl}
                    onChange={(event) => setCtaUrl(event.target.value)}
                    placeholder="https://forms.gle/..."
                    className="h-10 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-3 text-sm text-[var(--sf-foreground)] placeholder:text-[var(--sf-text-quiet)] focus:border-[var(--sf-action)] focus:outline-none"
                  />
                </label>

                <div className="space-y-2 sm:col-span-2 pt-1">
                  <div>
                    <span className="text-xs font-medium text-[var(--sf-text-muted)]">
                      {isId ? 'Persyaratan Pelamar' : 'Applicant Requirements'}
                    </span>
                    <p className="mt-0.5 text-xs text-[var(--sf-text-quiet)]">
                      {isId
                        ? 'Nomor telepon / WhatsApp selalu wajib. Pilih tautan tambahan yang harus dilampirkan pelamar.'
                        : 'Phone / WhatsApp is always required. Select additional links applicants must include.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--sf-emerald)]/35 bg-[var(--sf-emerald)]/10 px-2.5 py-1 text-xs font-medium text-[var(--sf-emerald-soft)]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      {isId ? 'Telepon / WhatsApp (Wajib)' : 'Phone / WhatsApp (Required)'}
                    </span>
                    {APPLICATION_REQUIREMENT_KEYS.map((key) => {
                      const meta = APPLICATION_REQUIREMENT_META[key];
                      const active = requiredApplicantFields.includes(key);
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setRequiredApplicantFields((prev) =>
                              prev.includes(key)
                                ? prev.filter((item) => item !== key)
                                : [...prev, key]
                            )
                          }
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                            active
                              ? 'border-[var(--sf-action)] bg-[var(--sf-action-subtle)] text-[var(--sf-action)]'
                              : 'border-[var(--sf-border)] bg-[var(--sf-field-bg)] text-[var(--sf-text-muted)] hover:border-[var(--sf-border-strong)] hover:text-[var(--sf-foreground)]'
                          }`}
                        >
                          {active ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{isId ? meta.shortLabelId : meta.shortLabelEn}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Admin Controls (flat) */}
            {isAdmin && (
              <section className="space-y-3 py-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[var(--sf-emerald-soft)]">
                    {isId ? 'Post Resmi & Sematkan' : 'Official Post & Pin'}
                  </h3>
                </div>
                <div className="flex flex-wrap gap-6">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--sf-foreground)]">
                    <input
                      type="checkbox"
                      checked={isOfficial}
                      onChange={(event) => setIsOfficial(event.target.checked)}
                      className="h-4 w-4 rounded accent-[var(--sf-action)]"
                    />
                    <span>{isId ? 'Aktifkan lencana Post Resmi' : 'Enable Official Post badge'}</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--sf-foreground)]">
                    <input
                      type="checkbox"
                      checked={isPinned}
                      onChange={(event) => setIsPinned(event.target.checked)}
                      className="h-4 w-4 rounded accent-[var(--sf-action)]"
                    />
                    <span>{isId ? 'Sematkan di atas Peluang' : 'Pin to top of Opportunities'}</span>
                  </label>
                </div>
                {isOfficial && (
                  <label className="block max-w-sm space-y-1.5 pt-1">
                    <span className="text-xs font-medium text-[var(--sf-text-muted)]">
                      {isId ? 'Label Lencana Resmi' : 'Official Badge Label'}
                    </span>
                    <input
                      value={officialLabel}
                      onChange={(event) => setOfficialLabel(event.target.value)}
                      placeholder={
                        isId ? 'mis. Resmi, SkillForge Core, BEM UI' : 'e.g. Official, SkillForge Core, BEM UI'
                      }
                      className="h-9 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-3 text-xs text-[var(--sf-foreground)] focus:border-[var(--sf-action)] focus:outline-none"
                    />
                  </label>
                )}
              </section>
            )}

            {/* 4. Card Theme & FX (flat) */}
            <section className="py-5">
              <CardStylePicker
                theme={cardTheme}
                effects={cardEffects}
                onChangeTheme={setCardTheme}
                onChangeEffects={setCardEffects}
                isAdmin={isAdmin}
                previewTitle={title || project.title}
                previewCategory={resolvedCategory}
                previewOfficial={isOfficial}
                previewOfficialLabel={officialLabel}
                compact
              />
            </section>

            {/* 5. Roles & Slots (flat hairline-divided rows) */}
            <section className="space-y-3 py-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[var(--sf-foreground)]">
                  {isId ? `Peran & kuota (${roles.length})` : `Roles & slots (${roles.length})`}
                </h3>
                <button
                  type="button"
                  onClick={addRole}
                  className="sf-btn-secondary h-8 rounded-md px-3 text-xs cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId ? 'Tambah peran' : 'Add role'}
                </button>
              </div>

              {roles.length === 0 ? (
                <p className="rounded-md border border-dashed border-[var(--sf-border-strong)] p-4 text-center text-xs text-[var(--sf-text-muted)]">
                  {isId
                    ? 'Belum ada peran. Tambahkan posisi pertama untuk terus merekrut.'
                    : 'No roles yet. Add the first position to keep recruiting.'}
                </p>
              ) : (
                <div className="divide-y divide-[var(--sf-border)] border-t border-[var(--sf-border)]">
                  {roles.map((role) => (
                    <div key={role.id} className="py-3.5">
                      <div className="grid gap-2 sm:grid-cols-[1fr_96px_110px_36px]">
                        <input
                          value={role.role_title}
                          onChange={(event) => updateRole(role.id, { role_title: event.target.value })}
                          placeholder={isId ? 'Judul peran' : 'Role title'}
                          className="h-9 rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-3 text-xs text-[var(--sf-foreground)] placeholder:text-[var(--sf-text-quiet)] focus:border-[var(--sf-action)] focus:outline-none"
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
                            className="h-9 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-2 text-xs tabular-nums text-[var(--sf-foreground)] focus:border-[var(--sf-action)] focus:outline-none"
                          />
                          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--sf-text-quiet)]">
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
                          ariaLabel={
                            isId
                              ? `Status untuk ${role.role_title || 'peran'}`
                              : `Status for ${role.role_title || 'role'}`
                          }
                        />
                        <button
                          type="button"
                          onClick={() => removeRole(role)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] text-[var(--sf-text-muted)] transition-colors hover:border-[var(--sf-maroon)]/45 hover:text-[var(--sf-maroon)] cursor-pointer"
                          aria-label={
                            isId
                              ? `Hapus ${role.role_title || 'peran'}`
                              : `Delete ${role.role_title || 'role'}`
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <SkillCombobox
                          value={role.required_skills}
                          onChange={(next) =>
                            updateRole(role.id, {
                              required_skills: next,
                              skillsText: next.join(', '),
                            })
                          }
                          placeholder={
                            isId ? 'Tambah skill yang dibutuhkan' : 'Add required skills'
                          }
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
                </div>
              )}
            </section>

            {/* 6. Transfer Ownership (flat) */}
            <section className="space-y-3 py-5">
              <div className="flex items-start gap-2">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sf-gold)]" aria-hidden="true" />
                <div>
                  <h3 className="text-xs font-semibold text-[var(--sf-gold)]">
                    {isId ? 'Pindahkan kepemilikan' : 'Transfer ownership'}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--sf-text-muted)]">
                    {isId
                      ? 'Pemilik baru mendapat akses edit penuh. Kamu akan menjadi anggota biasa.'
                      : 'The new owner gets full editing access. You will become a regular member.'}
                  </p>
                </div>
              </div>

              {candidates.length === 0 ? (
                <p className="text-xs text-[var(--sf-text-muted)]">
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
                    ariaLabel={
                      isId
                        ? 'Pilih rekan tim untuk pemindahan kepemilikan'
                        : 'Choose a teammate for ownership transfer'
                    }
                  />
                  {confirmTransfer ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmTransfer(false)}
                        className="sf-btn-secondary h-9 rounded-md px-3 text-xs cursor-pointer"
                      >
                        {isId ? 'Batal' : 'Cancel'}
                      </button>
                      <button
                        type="button"
                        onClick={handleTransfer}
                        disabled={isTransferring}
                        className="h-9 rounded-md bg-amber-500 px-3 text-xs font-semibold text-[#1b1208] cursor-pointer disabled:opacity-60"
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
                      className="h-9 rounded-md border border-[var(--sf-gold)]/45 bg-[var(--sf-gold)]/12 px-3 text-xs font-semibold text-[var(--sf-gold)] transition-colors hover:bg-[var(--sf-gold)]/20 cursor-pointer disabled:opacity-40"
                    >
                      {isId ? 'Pindahkan' : 'Transfer'}
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* Footer */}
          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--sf-border)] bg-[var(--sf-surface)] px-5 py-3">
            <button
              type="button"
              onClick={onClose}
              className="sf-btn-secondary h-9 rounded-md px-4 text-xs cursor-pointer"
            >
              {isId ? 'Batal' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || isUploadingMedia}
              className="sf-btn-primary h-9 rounded-md px-4 text-xs cursor-pointer disabled:opacity-60"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {isSaving ? (isId ? 'Menyimpan...' : 'Saving...') : isId ? 'Simpan proyek' : 'Save project'}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
