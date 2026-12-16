'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedPricingItem, translateCategory } from '@/lib/i18n';
import { isActionRestricted } from '@/lib/moderation';
import { dataService } from '@/lib/supabaseClient';
import { ProjectMediaUploader } from '@/components/ProjectMediaUploader';
import { sanitizeExternalUrl } from '@/lib/posterQr';
import { CardStylePicker } from '@/components/CardStylePicker';
import { CardStyleModal } from '@/components/CardStyleModal';
import { CardStyleWrapper } from '@/components/CardStyleWrapper';
import { PosterLightboxModal } from '@/components/ui/PosterLightboxModal';
import {
  calculateCardStylePriceIdr,
  type CardEffectId,
  type CardThemeId,
} from '@/lib/cardThemes';
import { ApplicationRequirementKey, ProjectCategory, ProjectWithRoles } from '@/types/database';
import {
  APPLICATION_REQUIREMENT_KEYS,
  APPLICATION_REQUIREMENT_META,
} from '@/lib/profileRequirements';
import { PROJECT_CATEGORIES } from '@/lib/taxonomy';
import {
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_TITLE_MAX_LENGTH,
  validateProjectTextLimits,
} from '@/lib/projectLimits';
import { isProjectBoosted } from '@/lib/subscription';
import { cacheProject } from '@/lib/projectCache';
import { BoostProjectModal } from '@/components/BoostProjectModal';
import { AuthTeaserGate } from '@/components/ui/AuthTeaserGate';
import { CampusStamp } from '@/components/ui/CampusStamp';
import { CategoryPill } from '@/components/ui/CategoryPill';
import { useToast } from '@/components/ui/ToastProvider';
import { useSubscription } from '@/hooks/useSubscription';
import { SearchableSelect, type SelectOption } from '@/components/ui/CustomSelect';
import { SkillCombobox } from '@/components/ui/SkillCombobox';
import {
  ArrowRight,
  Plus,
  Trash2,
  ChevronLeft,
  SlidersHorizontal,
  AlertCircle,
  CheckCircle2,
  FileImage,
  Globe2,
  Maximize2,
  Zap,
  Lock,
} from 'lucide-react';

interface RoleFormState {
  id: string;
  role_title: string;
  required_skills: string[];
}

let roleIdCounter = 1;
function createRoleId(): string {
  roleIdCounter += 1;
  return `draft-role-${Date.now()}-${roleIdCounter}`;
}

export default function CreateProjectPage() {
  const { user, profile, isAdmin, isLoading, needsOnboarding } = useAuth();
  const { language, isId } = useLanguage();
  const { notify } = useToast();
  const { tier, isPro, isPlusOrHigher, usageLimits, openUpgradeModal } = useSubscription();

  const categoryOptions = useMemo<SelectOption[]>(
    () =>
      PROJECT_CATEGORIES.map((cat) => ({
        value: cat,
        label: translateCategory(cat, language),
      })),
    [language]
  );

  const [activeOwnedProjects, setActiveOwnedProjects] = useState(0);
  const [publishedProject, setPublishedProject] = useState<ProjectWithRoles | null>(null);
  const [isBoostModalOpen, setIsBoostModalOpen] = useState(false);
  const [isStyleModalOpen, setIsStyleModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('Hackathon');
  const [customCategory, setCustomCategory] = useState('');
  const customCategoryInputRef = useRef<HTMLInputElement | null>(null);
  const [isCrossCampus, setIsCrossCampus] = useState(false);
  const [isOfficial, setIsOfficial] = useState(false);
  const [officialLabel, setOfficialLabel] = useState('Official');
  const [isPinned, setIsPinned] = useState(false);
  const [cardTheme, setCardTheme] = useState<CardThemeId>('default');
  const [cardEffects, setCardEffects] = useState<CardEffectId[]>([]);

  const [roles, setRoles] = useState<RoleFormState[]>(() => [
    {
      id: 'draft-role-initial-1',
      role_title: '',
      required_skills: ['Next.js', 'TypeScript'],
    },
  ]);
  const [posterOnlyMode, setPosterOnlyMode] = useState(false);
  const [requiredApplicantFields, setRequiredApplicantFields] = useState<
    ApplicationRequirementKey[]
  >([]);

  const toggleApplicantRequirement = (key: ApplicationRequirementKey) => {
    setRequiredApplicantFields((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bannerUrl, setBannerUrl] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [enableCustomCta, setEnableCustomCta] = useState(false);
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [isPreviewPosterOpen, setIsPreviewPosterOpen] = useState(false);

  const isOtherCategory = category.trim().toLowerCase() === 'other';
  const resolvedCategory: ProjectCategory = isOtherCategory
    ? customCategory.trim() || 'Other'
    : category;

  // Creator limit meter: active projects owned by this student.
  useEffect(() => {
    if (!user) return;
    let active = true;
    dataService
      .getProjects()
      .then((projects) => {
        if (!active) return;
        setActiveOwnedProjects(
          projects.filter((project) => project.creator_id === user.id && project.status === 'Open').length
        );
      })
      .catch(() => {
        // The publish guard still applies if this count cannot be loaded.
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (isOtherCategory) {
      requestAnimationFrame(() => customCategoryInputRef.current?.focus());
    }
  }, [isOtherCategory]);

  // Role management functions (stable IDs)
  const addRole = () => {
    if (roles.length >= usageLimits.rolesPerProject) {
      openUpgradeModal({
        feature: isId ? 'Peran tak terbatas per proyek' : 'Unlimited roles per project',
        title: isId ? 'Tambahkan semua peran yang timmu butuhkan' : 'Add every role your team needs',
        description: isId
          ? `Penjelajah Kampus membatasi ${usageLimits.rolesPerProject} peran per proyek. Plus (Rp 15.000/bulan) membuka batas ini dan memungkinkan hingga 5 proyek aktif.`
          : `Campus Explorer allows ${usageLimits.rolesPerProject} roles per project. Plus (Rp 15.000/bulan) removes the cap and lets you post up to 5 active projects.`,
        recommendedTier: 'plus',
      });
      return;
    }
    setRoles((current) => [
      ...current,
      {
        id: createRoleId(),
        role_title: '',
        required_skills: [],
      },
    ]);
  };

  const removeRole = (roleId: string) => {
    setRoles((current) => {
      if (current.length <= 1) return current;
      return current.filter((role) => role.id !== roleId);
    });
  };

  const updateRoleTitle = (roleId: string, newTitle: string) => {
    setRoles((current) =>
      current.map((role) => (role.id === roleId ? { ...role, role_title: newTitle } : role))
    );
  };

  const updateRoleSkills = (roleId: string, nextSkills: string[]) => {
    setRoles((current) =>
      current.map((role) => (role.id === roleId ? { ...role, required_skills: nextSkills } : role))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError(
        isId
          ? 'Kamu harus masuk terlebih dahulu untuk membuat proyek.'
          : 'You must be logged in to create a project.'
      );
      return;
    }

    if (!isAdmin) {
      const check = isActionRestricted(profile, 'post_project');
      if (check.restricted) {
        const msg =
          check.message ||
          (isId
            ? 'Pembuatan proyek saat ini dibatasi pada akunmu.'
            : 'Creating projects is currently restricted on your account.');
        setError(msg);
        notify({ title: isId ? 'Aksi dibatasi' : 'Action restricted', description: msg, tone: 'error' });
        return;
      }
    }

    if (!title.trim() || !description.trim()) {
      setError(
        isId
          ? 'Harap isi judul dan deskripsi proyek.'
          : 'Please provide both a project title and description.'
      );
      return;
    }

    const lengthError = validateProjectTextLimits(title, description, isId);
    if (lengthError) {
      setError(lengthError);
      return;
    }

    let liveOwnedProjects = activeOwnedProjects;
    try {
      const projects = await dataService.getProjects();
      liveOwnedProjects = projects.filter(
        (project) => project.creator_id === user.id && project.status === 'Open'
      ).length;
      setActiveOwnedProjects(liveOwnedProjects);
    } catch {
      // Fall back to the loaded count if the refresh fails.
    }

    if (liveOwnedProjects >= usageLimits.activeProjects) {
      openUpgradeModal({
        feature: isId ? 'Lebih banyak proyek aktif' : 'More active projects',
        title: isPlusOrHigher
          ? isId
            ? 'Terus berkarya dengan proyek Pro tanpa batas'
            : 'Keep shipping with unlimited Pro projects'
          : isId
            ? 'Pasang lebih dari satu proyek aktif dengan Plus'
            : 'Post more than one active project with Plus',
        description: isPlusOrHigher
          ? isId
            ? 'Pro (Rp 25.000/bulan) menghapus batas 5 proyek dan menyorot setiap postinganmu di Peran Unggulan.'
            : 'Pro (Rp 25.000/bulan) removes the 5-project ceiling and keeps every post highlighted in Featured Roles.'
          : isId
            ? 'Penjelajah Kampus membatasi 1 proyek aktif. Plus (Rp 15.000/bulan) menaikkannya menjadi 5 proyek dengan peran tanpa batas.'
            : 'Campus Explorer allows 1 active project. Plus (Rp 15.000/bulan) raises that to 5 projects with unlimited roles.',
        recommendedTier: isPlusOrHigher ? 'pro' : 'plus',
      });
      return;
    }

    if (posterOnlyMode) {
      if (!posterUrl.trim() || !/^https?:\/\//i.test(posterUrl.trim())) {
        setError(
          isId
            ? 'Mode khusus poster memerlukan gambar poster. Unggah poster di bagian 02 Media & Poster.'
            : 'Poster-only mode requires a poster image. Upload a poster in section 02 Media & Poster.'
        );
        return;
      }
    } else {
      if (roles.length > usageLimits.rolesPerProject) {
        openUpgradeModal({
          feature: isId ? 'Peran tak terbatas per proyek' : 'Unlimited roles per project',
          title: isId ? 'Tambahkan semua peran yang timmu butuhkan' : 'Add every role your team needs',
          description: isId
            ? `Penjelajah Kampus membatasi ${usageLimits.rolesPerProject} peran per proyek. Plus (Rp 15.000/bulan) membuka batas ini.`
            : `Campus Explorer allows ${usageLimits.rolesPerProject} roles per project. Plus (Rp 15.000/bulan) removes the cap.`,
          recommendedTier: 'plus',
        });
        return;
      }

      for (let i = 0; i < roles.length; i++) {
        if (!roles[i].role_title.trim()) {
          setError(
            isId
              ? `Harap isi nama peran untuk Posisi #${i + 1}`
              : `Please specify a role title for Role #${i + 1}`
          );
          return;
        }
        if (roles[i].required_skills.length === 0) {
          setError(
            isId
              ? `Harap tentukan minimal satu skill wajib untuk Posisi #${i + 1}`
              : `Please specify at least one required skill for Role #${i + 1}`
          );
          return;
        }
      }
    }

    if (isUploadingMedia) {
      setError(
        isId
          ? 'Harap tunggu unggahan media selesai.'
          : 'Please wait for your media upload to finish.'
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const styleCostIdr = calculateCardStylePriceIdr(cardTheme, cardEffects, { isAdmin });
      const applyStyleOnCreate = isAdmin || styleCostIdr === 0;
      const safeBannerUrl = /^https?:\/\//i.test(bannerUrl) ? bannerUrl : undefined;
      const safePosterUrl = /^https?:\/\//i.test(posterUrl) ? posterUrl : undefined;

      let safeCtaUrl: string | undefined;
      let safeCtaLabel: string | undefined;
      if (enableCustomCta && ctaUrl.trim()) {
        const parsedCta = sanitizeExternalUrl(ctaUrl);
        if (!parsedCta) {
          setIsSubmitting(false);
          setError(
            isId
              ? 'Masukkan tautan tombol yang valid (diawali https:// atau http://).'
              : 'Please enter a valid button link starting with https:// or http://.'
          );
          return;
        }
        safeCtaUrl = parsedCta;
        safeCtaLabel = ctaLabel.trim() || (isId ? 'Daftar Sekarang' : 'Register Now');
      }

      const createdProject = await dataService.createProject(
        {
          creator_id: user.id,
          university_id: profile?.university_id,
          title: title.trim(),
          description: description.trim(),
          category: resolvedCategory,
          status: 'Open',
          is_cross_campus: isCrossCampus,
          banner_url: safeBannerUrl,
          poster_url: safePosterUrl,
          cta_label: safeCtaLabel ?? null,
          cta_url: safeCtaUrl ?? null,
          cover_seed: safeBannerUrl,
          owner_tier: tier,
          is_pro_highlighted: isPro,
          required_applicant_fields: posterOnlyMode ? [] : requiredApplicantFields,
          ...(isAdmin
            ? {
                is_official: isOfficial,
                official_label: isOfficial ? officialLabel.trim() || 'Official' : null,
                is_pinned: isPinned,
              }
            : {}),
          ...(applyStyleOnCreate
            ? {
                card_theme: cardTheme,
                card_effects: cardEffects,
              }
            : { card_theme: 'default', card_effects: [] }),
        },
        posterOnlyMode
          ? []
          : roles.map((r) => ({
              role_title: r.role_title.trim(),
              required_skills: r.required_skills,
            }))
      );

      const enrichedCreated: ProjectWithRoles = {
        ...createdProject,
        banner_url: createdProject.banner_url ?? safeBannerUrl,
        poster_url: createdProject.poster_url ?? safePosterUrl,
        cta_label: createdProject.cta_label ?? safeCtaLabel ?? null,
        cta_url: createdProject.cta_url ?? safeCtaUrl ?? null,
        cover_seed: createdProject.cover_seed ?? safeBannerUrl,
        owner_tier: tier,
        is_pro_highlighted: isPro,
        required_applicant_fields: posterOnlyMode ? [] : requiredApplicantFields,
        is_official: isAdmin ? isOfficial : createdProject.is_official,
        official_label:
          isAdmin && isOfficial ? officialLabel.trim() || 'Official' : createdProject.official_label,
        is_pinned: isAdmin ? isPinned : createdProject.is_pinned,
        card_theme: applyStyleOnCreate ? cardTheme : 'default',
        card_effects: applyStyleOnCreate ? cardEffects : [],
        creator: profile ?? undefined,
        university: profile?.university,
      };
      cacheProject(enrichedCreated);
      if (!applyStyleOnCreate && styleCostIdr > 0) {
        setIsStyleModalOpen(true);
      }

      const missingBanner = Boolean(
        safeBannerUrl && !createdProject.banner_url && !createdProject.cover_seed
      );
      const missingPoster = Boolean(safePosterUrl && !createdProject.poster_url);

      if (missingPoster) {
        notify({
          title: isId ? 'Proyek diterbitkan tanpa poster tersimpan' : 'Project published without saved poster',
          description: isId
            ? 'Jalankan supabase/migrations/20261210_project_poster_url.sql untuk menyimpan poster di database, lalu edit proyek.'
            : 'Run supabase/migrations/20261210_project_poster_url.sql to persist poster_url in Supabase, then edit the project.',
          tone: 'info',
          duration: 7000,
        });
      } else if (missingBanner) {
        notify({
          title: isId ? 'Proyek diterbitkan tanpa spanduk' : 'Project published without its banner',
          description: isId
            ? 'Jalankan supabase/migration_project_cover.sql untuk mengaktifkan unggahan spanduk, lalu edit proyek.'
            : 'Run supabase/migration_project_cover.sql to enable banner uploads, then edit the project.',
          tone: 'info',
          duration: 7000,
        });
      } else {
        notify({
          title: isId ? 'Proyek diterbitkan' : 'Project published',
          description: isId
            ? `${title.trim()} sekarang tayang di papan peluang.`
            : `${title.trim()} is now live on the opportunities board.`,
          tone: 'success',
        });
      }

      setPublishedProject(enrichedCreated);
    } catch (err: any) {
      const errMsg =
        err?.message ||
        err?.details ||
        (typeof err === 'string'
          ? err
          : isId
            ? 'Gagal membuat postingan proyek.'
            : 'Failed to create project post.');
      setError(errMsg);
      notify({
        title: isId ? 'Gagal menerbitkan proyek' : 'Could not publish project',
        description: errMsg,
        tone: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto min-h-screen max-w-5xl bg-[var(--bg-canvas)] px-4 py-12 text-[var(--text-primary)] sm:px-6">
        <div className="space-y-6 animate-pulse">
          <div className="h-5 w-36 rounded bg-[var(--bg-elevated)]" />
          <div className="h-9 w-72 rounded bg-[var(--bg-elevated)]" />
          <div className="h-px w-full bg-[var(--border-subtle)]" />
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="space-y-4">
              <div className="h-11 w-full rounded-md bg-[var(--bg-surface)]" />
              <div className="h-32 w-full rounded-md bg-[var(--bg-surface)]" />
              <div className="h-44 w-full rounded-md bg-[var(--bg-surface)]" />
            </div>
            <div className="h-64 rounded-lg bg-[var(--bg-surface)]" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthTeaserGate
        title={isId ? 'Terbitkan proyek dalam hitungan menit' : 'Publish a project in minutes'}
        subtitle={
          isId
            ? 'Buka pengumuman rekrutmen terverifikasi, tentukan peran yang dibutuhkan, dan biarkan pencocokan menampilkan talenta kampus yang tepat.'
            : 'Open a verified recruitment post, define the roles you need, and let matching surface the right campus builders.'
        }
        preview="post-project"
        signInHref="/login?mode=signin"
        benefits={
          isId
            ? [
                {
                  icon: Plus,
                  title: 'Terbitkan proyek dalam 2 menit',
                  body: 'Judul, deskripsi, poster, peran, dan skill wajib — langsung tayang seketika.',
                },
                {
                  icon: SlidersHorizontal,
                  title: 'Pencocokan otomatis talenta terverifikasi',
                  body: 'Pelamar melihat skor kecocokan skill nyata sebelum mengirim pitch.',
                },
                {
                  icon: CheckCircle2,
                  title: 'Filter berdasar kecocokan skill',
                  body: 'Pilih kandidat yang keahliannya benar-benar sesuai peran.',
                },
              ]
            : [
                {
                  icon: Plus,
                  title: 'Publish a project in 2 minutes',
                  body: 'Title, description, poster, roles, and required skills — live immediately.',
                },
                {
                  icon: SlidersHorizontal,
                  title: 'Auto-match verified builders',
                  body: 'Applicants see a real skill-overlap score before they pitch.',
                },
                {
                  icon: CheckCircle2,
                  title: 'Filter by skill overlap',
                  body: 'Shortlist candidates whose skills actually match the role.',
                },
              ]
        }
      />
    );
  }

  if (publishedProject) {
    const boostCatalog = getLocalizedPricingItem('projectBoost', language);
    const alreadyBoosted = isProjectBoosted(publishedProject);

    return (
      <div className="container mx-auto min-h-screen max-w-3xl bg-[var(--bg-canvas)] px-4 py-10 text-[var(--text-primary)] sm:px-6">
        <div className="space-y-6 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface)] p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[var(--sf-emerald)]/35 bg-[var(--sf-emerald)]/12 text-[var(--sf-emerald-soft)]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-2xl font-medium tracking-tight text-[var(--sf-foreground)]">
                {isId ? 'Proyek diterbitkan' : 'Project published'}
              </h1>
              <p className="mt-1 text-sm text-[var(--sf-text-muted)]">
                <strong className="font-semibold text-[var(--sf-foreground)]">
                  {publishedProject.title}
                </strong>{' '}
                {isId
                  ? 'sekarang tayang di SkillForge dan siap menerima lamaran kampus.'
                  : 'is now live on SkillForge and accepting campus applications.'}
              </p>
            </div>
          </div>

          {(publishedProject.banner_url || publishedProject.poster_url) && (
            <div className="flex flex-wrap items-start gap-4 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] p-4">
              {publishedProject.banner_url && (
                <div className="aspect-[16/5] w-full max-w-sm overflow-hidden rounded-md border border-[var(--sf-border-strong)] bg-[var(--sf-surface)]">
                  <Image
                    src={publishedProject.banner_url}
                    alt={`${publishedProject.title} banner`}
                    width={640}
                    height={200}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              {publishedProject.poster_url && (
                <div className="flex h-36 w-28 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[var(--sf-border-strong)] bg-[var(--sf-surface)] p-1">
                  <Image
                    src={publishedProject.poster_url}
                    alt={`${publishedProject.title} poster`}
                    width={112}
                    height={144}
                    className="h-full w-full rounded object-contain"
                  />
                </div>
              )}
            </div>
          )}

          {/* Flat Hairline-Separated Boost Offer (preserves BAYAR GG QRIS flow) */}
          <div className="border-t border-[var(--sf-border)] pt-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded border border-[var(--sf-gold)]/40 bg-[var(--sf-gold)]/12 px-2 py-0.5 text-xs font-semibold text-[var(--sf-gold)]">
                    <Zap className="h-3 w-3" aria-hidden="true" />
                    {alreadyBoosted
                      ? isId
                        ? 'Di-boost · Aktif 7 hari'
                        : 'Boosted · 7 days active'
                      : boostCatalog.promoLabel}
                  </span>
                  {!alreadyBoosted && (
                    <span className="rounded border border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--sf-text-muted)]">
                      {boostCatalog.discountBadge}
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-[var(--sf-foreground)]">
                  {alreadyBoosted
                    ? isId
                      ? 'Proyekmu disematkan di bagian teratas Jelajahi & Peluang'
                      : 'Your project is pinned at the top of Explore & Opportunities'
                    : isId
                      ? 'Sematkan proyek ini di paling atas selama 7 hari (opsional)'
                      : 'Pin this project to the top for 7 days (optional)'}
                </p>
                <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
                  <span className="text-sm text-[var(--sf-text-quiet)] line-through">
                    {boostCatalog.originalPriceLabel}
                  </span>
                  <span className="text-lg font-semibold text-[var(--sf-foreground)]">
                    {boostCatalog.priceLabel}
                  </span>
                  <span className="text-xs text-[var(--sf-text-muted)]">
                    {boostCatalog.periodLabel} · QRIS
                  </span>
                </div>
              </div>

              {!alreadyBoosted && (
                <button
                  type="button"
                  onClick={() => setIsBoostModalOpen(true)}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-md border border-[var(--sf-gold)]/45 bg-[var(--sf-gold)]/12 px-4 text-xs font-semibold text-[var(--sf-gold)] transition-colors hover:bg-[var(--sf-gold)]/20 active:scale-[0.98] cursor-pointer"
                >
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId
                    ? `Boost Proyek · ${boostCatalog.priceLabel}`
                    : `Boost Project · ${boostCatalog.priceLabel}`}
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sf-border)] pt-5">
            <Link
              href="/dashboard"
              className="sf-btn-secondary h-10 rounded-md px-4 text-xs"
            >
              {isId ? 'Kembali ke Dasbor' : 'Back to Dashboard'}
            </Link>
            <Link
              href={`/projects/${publishedProject.id}`}
              className="sf-btn-primary h-10 rounded-md px-5 text-xs"
            >
              {isId ? 'Lihat Proyek' : 'View Project'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <BoostProjectModal
          isOpen={isBoostModalOpen}
          project={publishedProject}
          onClose={() => setIsBoostModalOpen(false)}
          onBoosted={(boostedUntil) => {
            const nextExpiry =
              boostedUntil ?? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
            setPublishedProject((prev) => {
              if (!prev) return prev;
              const updated: ProjectWithRoles = {
                ...prev,
                is_boosted: true,
                boosted_until: nextExpiry,
                boost_count: (prev.boost_count ?? 0) + 1,
              };
              cacheProject(updated);
              return updated;
            });
          }}
        />
        <CardStyleModal
          isOpen={isStyleModalOpen}
          project={publishedProject}
          onClose={() => setIsStyleModalOpen(false)}
          onApplied={(_, nextTheme, nextEffects) => {
            setPublishedProject((prev) => {
              if (!prev) return prev;
              const updated: ProjectWithRoles = {
                ...prev,
                card_theme: nextTheme,
                card_effects: nextEffects,
              };
              cacheProject(updated);
              return updated;
            });
          }}
        />
      </div>
    );
  }

  const campusCode = profile?.university?.short_name;
  const filledRoles = roles.filter((r) => r.role_title.trim().length > 0);
  const hasBasics = title.trim().length > 0 && description.trim().length > 0;
  const hasRolesReady = posterOnlyMode
    ? Boolean(posterUrl.trim())
    : roles.length > 0 &&
      roles.every((r) => r.role_title.trim().length > 0 && r.required_skills.length > 0);
  const hasMedia = Boolean(bannerUrl || posterUrl);
  const isReadyToPublish = hasBasics && hasRolesReady && !isUploadingMedia;

  return (
    <div className="min-h-screen bg-[var(--sf-canvas)] text-[var(--sf-foreground)]">
      <div className="container mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Top Breadcrumb */}
        <div className="mb-4">
          <Link
            href="/opportunities"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--sf-text-muted)] transition-colors hover:text-[var(--sf-action)]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {isId ? 'Kembali ke Papan Proyek' : 'Back to Projects Board'}
          </Link>
        </div>

        {/* Framed Editorial Publisher Masthead */}
        <header className="mb-8 rounded-xl border border-[var(--sf-border-strong)] border-t-2 border-t-[var(--sf-action)] bg-[var(--sf-surface)] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs font-medium text-[var(--sf-action)]">
                {isId ? 'Penerbit Rekrutmen Kampus' : 'Campus Recruitment Publisher'}
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--sf-foreground)] sm:text-3xl">
                {isId ? 'Buat postingan proyek' : 'Post a project'}
              </h1>
            </div>

            <div className="flex shrink-0 items-center divide-x divide-[var(--sf-border)] rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] text-xs tabular-nums">
              <div className="px-3.5 py-2">
                <span className="block text-xs text-[var(--sf-text-muted)]">
                  {isId ? 'Proyek aktif' : 'Active posts'}
                </span>
                <span className="font-mono text-sm font-semibold text-[var(--sf-foreground)]">
                  {activeOwnedProjects}/{usageLimits.activeProjects === Infinity ? '∞' : usageLimits.activeProjects}
                </span>
              </div>
              <div className="px-3.5 py-2">
                <span className="block text-xs text-[var(--sf-text-muted)]">
                  {isId ? 'Peran' : 'Roles'}
                </span>
                <span className="font-mono text-sm font-semibold text-[var(--sf-foreground)]">
                  {posterOnlyMode
                    ? isId
                      ? 'Khusus poster'
                      : 'Poster only'
                    : `${roles.length}/${usageLimits.rolesPerProject === Infinity ? '∞' : usageLimits.rolesPerProject}`}
                </span>
              </div>
              <div className="px-3.5 py-2">
                <span className="block text-xs text-[var(--sf-text-muted)]">
                  {isId ? 'Media' : 'Media'}
                </span>
                <span className="font-mono text-sm font-semibold text-[var(--sf-foreground)]">
                  {bannerUrl && posterUrl
                    ? '2/2'
                    : hasMedia
                      ? '1/2'
                      : '0/2'}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Inline Alerts (Flat, Semantic Contrast) */}
        {needsOnboarding && (
          <div className="mb-6 flex flex-col justify-between gap-3 rounded-lg border border-[var(--sf-gold)]/40 bg-[var(--sf-gold)]/10 px-4 py-3 text-xs text-[var(--sf-foreground)] sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-[var(--sf-gold)]" aria-hidden="true" />
              <span>
                {isId
                  ? 'Lengkapi profilmu terlebih dahulu agar pelamar dapat melihat jurusan dan latar belakangmu.'
                  : 'Complete your profile first so applicants can see your major and background.'}
              </span>
            </div>
            <Link
              href="/onboarding"
              className="sf-btn-secondary h-8 shrink-0 rounded-md px-3 text-xs"
            >
              {isId ? 'Lengkapi Profil' : 'Complete profile'}
            </Link>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-center gap-2 rounded-lg border border-[var(--sf-maroon)]/40 bg-[var(--sf-maroon)]/10 px-4 py-3 text-xs font-medium text-[var(--sf-maroon)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Two-Column Editorial Layout: Structured Raised Composer Left, Live Print-Proof Card Right */}
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 01. Basics */}
            <section className="space-y-5 rounded-xl border border-[var(--sf-border-strong)] bg-[var(--sf-surface)] p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3 border-b border-[var(--sf-border)] pb-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-6 min-w-7 items-center justify-center rounded bg-[var(--sf-action-subtle)] px-1.5 font-mono text-xs font-semibold tabular-nums text-[var(--sf-action)]">
                    01
                  </span>
                  <h2 className="text-base font-semibold text-[var(--sf-foreground)]">
                    {isId ? 'Detail dasar' : 'Basics'}
                  </h2>
                </div>
                <span
                  className={`shrink-0 rounded px-2 py-0.5 font-mono text-xs font-medium ${
                    hasBasics
                      ? 'bg-[var(--sf-emerald)]/12 text-[var(--sf-emerald-soft)]'
                      : 'bg-[var(--sf-surface-subtle)] text-[var(--sf-text-muted)]'
                  }`}
                >
                  {hasBasics
                    ? isId
                      ? 'Lengkap'
                      : 'Ready'
                    : isId
                      ? 'Wajib'
                      : 'Required'}
                </span>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="project-title"
                      className="block text-xs font-medium text-[var(--sf-text-muted)]"
                    >
                      {isId ? 'Judul Proyek / Rekrutmen' : 'Project / Recruitment Title'}{' '}
                      <span className="text-[var(--sf-maroon)]">*</span>
                    </label>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        title.length >= PROJECT_TITLE_MAX_LENGTH
                          ? 'font-medium text-[var(--sf-maroon)]'
                          : 'text-[var(--sf-text-quiet)]'
                      }`}
                    >
                      {title.length}/{PROJECT_TITLE_MAX_LENGTH}
                    </span>
                  </div>
                  <input
                    id="project-title"
                    type="text"
                    required
                    maxLength={PROJECT_TITLE_MAX_LENGTH}
                    placeholder={
                      isId
                        ? 'mis., Oprec Panitia Compfest atau Tim Hackathon FinTech Nasional'
                        : 'e.g., Campus Autonomous Drone System or Committee Oprec'
                    }
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="h-10 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-3 text-sm font-medium text-[var(--sf-foreground)] placeholder:text-[var(--sf-text-quiet)] focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/20"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="project-category"
                    className="block text-xs font-medium text-[var(--sf-text-muted)]"
                  >
                    {isId ? 'Kategori' : 'Category'}{' '}
                    <span className="text-[var(--sf-maroon)]">*</span>
                  </label>
                  <SearchableSelect
                    id="project-category"
                    value={category}
                    onChange={(nextCat) => {
                      setCategory(nextCat);
                      if (nextCat.trim().toLowerCase() !== 'other') {
                        setCustomCategory('');
                      }
                      if (nextCat === 'Hackathon' || nextCat === 'Hackathon Team') {
                        setIsCrossCampus(true);
                      }
                    }}
                    options={categoryOptions}
                    allowCustom={true}
                    otherInlineMode={true}
                    customOptionLabel={
                      isId ? 'Lainnya (tulis kategori sendiri)' : 'Other (type custom category)'
                    }
                    variant="surface"
                    size="md"
                    className="w-full"
                    placeholder={isId ? 'Pilih kategori proyek' : 'Select a project category'}
                    searchPlaceholder={
                      isId ? 'Cari kategori atau ketik kustom' : 'Search categories or type custom'
                    }
                    ariaLabel={isId ? 'Kategori proyek' : 'Project category'}
                  />

                  {isOtherCategory && (
                    <div className="pt-1">
                      <label
                        htmlFor="project-custom-category"
                        className="mb-1.5 block text-xs font-medium text-[var(--sf-text-muted)]"
                      >
                        {isId ? 'Tulis kategori kustom' : 'Specify custom category'}
                      </label>
                      <input
                        ref={customCategoryInputRef}
                        id="project-custom-category"
                        type="text"
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        placeholder={
                          isId
                            ? 'mis., Kepanitiaan Fakultas, Riset Bioteknologi, Podcast Kampus'
                            : 'e.g., Faculty Committee, Biotech Research, Campus Podcast'
                        }
                        className="h-10 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-3 text-sm text-[var(--sf-foreground)] placeholder:text-[var(--sf-text-quiet)] focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/20"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="project-description"
                      className="block text-xs font-medium text-[var(--sf-text-muted)]"
                    >
                      {isId ? 'Deskripsi & Tujuan Proyek' : 'Project Description & Goals'}{' '}
                      <span className="text-[var(--sf-maroon)]">*</span>
                    </label>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        description.length >= PROJECT_DESCRIPTION_MAX_LENGTH
                          ? 'font-medium text-[var(--sf-maroon)]'
                          : 'text-[var(--sf-text-quiet)]'
                      }`}
                    >
                      {description.length}/{PROJECT_DESCRIPTION_MAX_LENGTH}
                    </span>
                  </div>
                  <textarea
                    id="project-description"
                    rows={5}
                    required
                    maxLength={PROJECT_DESCRIPTION_MAX_LENGTH}
                    placeholder={
                      isId
                        ? 'Jelaskan proyek, tujuan, perkiraan linimasa, dan ritme pertemuan...'
                        : 'Describe your project, objectives, expected timeline, and meeting cadence...'
                    }
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full resize-y rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] p-3 text-sm leading-relaxed text-[var(--sf-foreground)] placeholder:text-[var(--sf-text-quiet)] focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/20"
                  />
                </div>
              </div>
            </section>

            {/* 02. Media & Poster */}
            <section id="media-poster-section" className="space-y-5 rounded-xl border border-[var(--sf-border-strong)] bg-[var(--sf-surface)] p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3 border-b border-[var(--sf-border)] pb-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-6 min-w-7 items-center justify-center rounded bg-[var(--sf-action-subtle)] px-1.5 font-mono text-xs font-semibold tabular-nums text-[var(--sf-action)]">
                    02
                  </span>
                  <h2 className="text-base font-semibold text-[var(--sf-foreground)]">
                    {isId ? 'Media & Poster' : 'Media & Poster'}
                  </h2>
                </div>
                <span
                  className={`shrink-0 rounded px-2 py-0.5 font-mono text-xs font-medium ${
                    posterUrl
                      ? 'bg-[var(--sf-emerald)]/12 text-[var(--sf-emerald-soft)]'
                      : posterOnlyMode
                        ? 'bg-[var(--sf-action-subtle)] text-[var(--sf-action)]'
                        : hasMedia
                          ? 'bg-[var(--sf-emerald)]/12 text-[var(--sf-emerald-soft)]'
                          : 'bg-[var(--sf-surface-subtle)] text-[var(--sf-text-muted)]'
                  }`}
                >
                  {posterUrl
                    ? isId
                      ? 'Poster siap'
                      : 'Poster ready'
                    : posterOnlyMode
                      ? isId
                        ? 'Poster wajib'
                        : 'Poster required'
                      : hasMedia
                        ? isId
                          ? 'Terlampir'
                          : 'Attached'
                        : isId
                          ? 'Opsional'
                          : 'Optional'}
                </span>
              </div>

              <ProjectMediaUploader
                userId={user.id}
                bannerUrl={bannerUrl}
                posterUrl={posterUrl}
                onChangeBannerUrl={setBannerUrl}
                onChangePosterUrl={setPosterUrl}
                onUploadingChange={setIsUploadingMedia}
                disabled={isSubmitting}
                onError={setError}
              />

              {/* Optional Custom Action Button (Label + Link with site confirmation popup) */}
              <div className="space-y-3 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[var(--sf-foreground)]">
                      {isId
                        ? 'Tombol tautan kustom (Opsional)'
                        : 'Custom action button (Optional)'}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--sf-text-muted)]">
                      {isId
                        ? 'Tambahkan tombol dengan teks & tautan sendiri (mis. Daftar Sekarang, Guidebook, Discord). Pengunjung akan diminta konfirmasi situs sebelum membuka.'
                        : 'Add a button with your own label & link (e.g. Register Now, Guidebook, Discord). Visitors will see a site confirmation popup before opening.'}
                    </p>
                  </div>
                  <label className="relative inline-flex shrink-0 cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={enableCustomCta}
                      onChange={(event) => {
                        setEnableCustomCta(event.target.checked);
                        setError(null);
                      }}
                      aria-label={
                        isId ? 'Aktifkan tombol tautan kustom' : 'Enable custom action button'
                      }
                      className="peer sr-only"
                    />
                    <span className="relative h-6 w-11 rounded-full border border-[var(--sf-border-strong)] bg-[var(--sf-raised)] transition-colors peer-checked:border-[var(--sf-action)] peer-checked:bg-[var(--sf-action-bg)] after:absolute after:left-[2px] after:top-[2px] after:h-[18px] after:w-[18px] after:rounded-full after:bg-[var(--sf-surface)] after:shadow-xs after:transition-transform after:content-[''] peer-checked:after:translate-x-5" />
                  </label>
                </div>

                {enableCustomCta && (
                  <div className="grid gap-3 pt-1 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label
                        htmlFor="project-cta-label"
                        className="block text-xs font-medium text-[var(--sf-text-muted)]"
                      >
                        {isId ? 'Teks tombol' : 'Button text'}
                      </label>
                      <input
                        id="project-cta-label"
                        type="text"
                        maxLength={40}
                        value={ctaLabel}
                        onChange={(e) => setCtaLabel(e.target.value)}
                        placeholder={isId ? 'Daftar Sekarang' : 'Register Now'}
                        className="h-9 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-3 text-xs text-[var(--sf-foreground)] placeholder:text-[var(--sf-text-quiet)] focus:border-[var(--sf-action)] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="project-cta-url"
                        className="block text-xs font-medium text-[var(--sf-text-muted)]"
                      >
                        {isId ? 'Tautan tujuan (https://...)' : 'Destination link (https://...)'}
                      </label>
                      <input
                        id="project-cta-url"
                        type="url"
                        value={ctaUrl}
                        onChange={(e) => setCtaUrl(e.target.value)}
                        placeholder="https://forms.gle/..."
                        className="h-9 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-3 text-xs text-[var(--sf-foreground)] placeholder:text-[var(--sf-text-quiet)] focus:border-[var(--sf-action)] focus:outline-none"
                      />
                    </div>
                    {ctaUrl.trim() && (
                      <div className="sm:col-span-2 flex items-center justify-between gap-2 rounded border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-2 text-xs">
                        <span className="text-[var(--sf-text-muted)]">
                          {isId ? 'Pratinjau tombol:' : 'Button preview:'}
                        </span>
                        <span className="sf-btn-primary pointer-events-none inline-flex h-7 items-center gap-1 px-3 text-xs font-semibold">
                          {ctaLabel.trim() || (isId ? 'Daftar Sekarang' : 'Register Now')}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* 03. Open Roles */}
            <section className="space-y-5 rounded-xl border border-[var(--sf-border-strong)] bg-[var(--sf-surface)] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--sf-border)] pb-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-6 min-w-7 items-center justify-center rounded bg-[var(--sf-action-subtle)] px-1.5 font-mono text-xs font-semibold tabular-nums text-[var(--sf-action)]">
                    03
                  </span>
                  <h2 className="text-base font-semibold text-[var(--sf-foreground)]">
                    {posterOnlyMode
                      ? isId
                        ? 'Peran terbuka (nonaktif)'
                        : 'Open roles (disabled)'
                      : isId
                        ? `Peran terbuka (${roles.length})`
                        : `Open roles (${roles.length})`}
                  </h2>
                </div>
                {!posterOnlyMode && (
                  <button
                    type="button"
                    onClick={addRole}
                    className="sf-btn-secondary h-9 rounded-md px-3 text-xs cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {isId ? 'Tambah peran' : 'Add role'}
                  </button>
                )}
              </div>

              {/* Poster-Only Mode Toggle */}
              <div className="flex items-center justify-between gap-4 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] px-4 py-3">
                <span className="flex items-center gap-2 text-xs font-semibold text-[var(--sf-foreground)]">
                  <FileImage className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
                  {isId
                    ? 'Mode khusus poster (nonaktifkan peran terbuka)'
                    : 'Poster-only mode (disable open roles)'}
                </span>
                <label className="relative mt-0.5 inline-flex shrink-0 cursor-pointer items-center">
                  <input
                    type="checkbox"
                    checked={posterOnlyMode}
                    onChange={(event) => {
                      const next = event.target.checked;
                      setPosterOnlyMode(next);
                      setError(null);
                    }}
                    aria-label={
                      isId
                        ? 'Aktifkan mode khusus poster'
                        : 'Enable poster-only mode'
                    }
                    className="peer sr-only"
                  />
                  <span className="relative h-6 w-11 rounded-full border border-[var(--sf-border-strong)] bg-[var(--sf-raised)] transition-colors peer-checked:border-[var(--sf-action)] peer-checked:bg-[var(--sf-action-bg)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--sf-action)] after:absolute after:left-[2px] after:top-[2px] after:h-[18px] after:w-[18px] after:rounded-full after:bg-[var(--sf-surface)] after:shadow-xs after:transition-transform after:content-[''] peer-checked:after:translate-x-5" />
                </label>
              </div>

              {posterOnlyMode ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-[var(--sf-border-strong)] px-4 py-3 text-xs">
                  <p className="font-medium text-[var(--sf-foreground)]">
                    {posterUrl
                      ? isId
                        ? 'Poster terlampir · siap terbit'
                        : 'Poster attached · ready'
                      : isId
                        ? 'Unggah poster di bagian 02'
                        : 'Upload a poster in section 02'}
                  </p>
                  {!posterUrl && (
                    <a
                      href="#media-poster-section"
                      className="sf-btn-secondary h-8 rounded-md px-3 text-xs"
                    >
                      {isId ? 'Buka bagian 02' : 'Go to section 02'}
                    </a>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {roles.map((role, idx) => (
                    <div
                      key={role.id}
                      className="space-y-3 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold tabular-nums text-[var(--sf-foreground)]">
                          {isId ? `Posisi ${idx + 1}` : `Role ${idx + 1}`}
                        </span>
                        {roles.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeRole(role.id)}
                            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[var(--sf-text-muted)] transition-colors hover:text-[var(--sf-maroon)] cursor-pointer"
                            title={isId ? 'Hapus peran' : 'Remove role'}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{isId ? 'Hapus' : 'Remove'}</span>
                          </button>
                        )}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5 sm:col-span-2">
                          <label
                            htmlFor={`role-title-${role.id}`}
                            className="block text-xs font-medium text-[var(--sf-text-muted)]"
                          >
                            {isId ? 'Nama Peran / Posisi' : 'Role / Position Title'}{' '}
                            <span className="text-[var(--sf-maroon)]">*</span>
                          </label>
                          <input
                            id={`role-title-${role.id}`}
                            type="text"
                            required
                            placeholder={
                              isId
                                ? 'mis., Lead Frontend Developer, Desainer UI/UX, Koordinator Sponsor'
                                : 'e.g., Lead Frontend Developer, UI/UX Product Designer, Head of Sponsorship'
                            }
                            value={role.role_title}
                            onChange={(e) => updateRoleTitle(role.id, e.target.value)}
                            className="h-10 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-3 text-sm text-[var(--sf-foreground)] placeholder:text-[var(--sf-text-quiet)] focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/20"
                          />
                        </div>

                        <div className="space-y-1.5 sm:col-span-2">
                          <label className="block text-xs font-medium text-[var(--sf-text-muted)]">
                            {isId ? 'Skill Wajib' : 'Required Skills'}{' '}
                            <span className="text-[var(--sf-maroon)]">*</span>
                          </label>
                          <SkillCombobox
                            value={role.required_skills}
                            onChange={(nextSkills) => updateRoleSkills(role.id, nextSkills)}
                            placeholder={
                              isId
                                ? 'Cari skill atau ketik skill kustom + Enter'
                                : 'Search skills or type custom skill + Enter'
                            }
                            ariaLabel={
                              isId
                                ? `Skill wajib untuk posisi ${idx + 1}`
                                : `Required skills for position ${idx + 1}`
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Applicant Requirements */}
                  <div className="space-y-3 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-semibold text-[var(--sf-foreground)]">
                          {isId ? 'Persyaratan Pelamar' : 'Applicant Requirements'}
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--sf-text-muted)]">
                          {isId
                            ? 'Nomor telepon / WhatsApp selalu wajib saat melamar. Pilih dokumen atau tautan tambahan yang dibutuhkan proyek ini.'
                            : 'Phone / WhatsApp number is always required when applying. Choose any additional links or documents this project requires.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--sf-emerald)]/35 bg-[var(--sf-emerald)]/10 px-2.5 py-1.5 text-xs font-medium text-[var(--sf-emerald-soft)]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {isId ? 'Nomor Telepon / WhatsApp (Selalu wajib)' : 'Phone / WhatsApp (Always required)'}
                      </span>

                      {APPLICATION_REQUIREMENT_KEYS.map((key) => {
                        const meta = APPLICATION_REQUIREMENT_META[key];
                        const active = requiredApplicantFields.includes(key);
                        return (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleApplicantRequirement(key)}
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                              active
                                ? 'border-[var(--sf-action)] bg-[var(--sf-action-subtle)] text-[var(--sf-action)]'
                                : 'border-[var(--sf-border)] bg-[var(--sf-surface)] text-[var(--sf-text-muted)] hover:border-[var(--sf-border-strong)] hover:text-[var(--sf-foreground)]'
                            }`}
                          >
                            {active ? (
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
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
              )}
            </section>

            {/* 04. Scope, Visibility & Card Style */}
            <section className="space-y-6 rounded-xl border border-[var(--sf-border-strong)] bg-[var(--sf-surface)] p-5 sm:p-6">
              <div className="flex items-center gap-3 border-b border-[var(--sf-border)] pb-4">
                <span className="inline-flex h-6 min-w-7 items-center justify-center rounded bg-[var(--sf-action-subtle)] px-1.5 font-mono text-xs font-semibold tabular-nums text-[var(--sf-action)]">
                  04
                </span>
                <h2 className="text-base font-semibold text-[var(--sf-foreground)]">
                  {isId ? 'Cakupan & tampilan' : 'Scope & visibility'}
                </h2>
              </div>

              {/* Cross-Campus Scope Row */}
              <div className="flex items-start justify-between gap-4 border-y border-[var(--sf-border)] py-4">
                <div className="space-y-1">
                  <span className="flex items-center gap-1.5 text-sm font-medium text-[var(--sf-foreground)]">
                    <Globe2 className="h-4 w-4 text-[var(--sf-text-muted)]" aria-hidden="true" />
                    {isId ? 'Cakupan Antar-Universitas / Lintas Kampus' : 'Inter-University / Cross-Campus Scope'}
                  </span>
                  <p className="text-xs leading-relaxed text-[var(--sf-text-muted)]">
                    {isId
                      ? 'Izinkan mahasiswa dari universitas lain menemukan dan melamar (direkomendasikan untuk lomba & kompetisi nasional).'
                      : 'Allow students from other universities to discover and apply (recommended for national hackathons & competitions).'}
                  </p>
                </div>
                <label className="relative mt-0.5 inline-flex shrink-0 cursor-pointer items-center">
                  <input
                    type="checkbox"
                    checked={isCrossCampus}
                    onChange={(e) => setIsCrossCampus(e.target.checked)}
                    aria-label={isId ? 'Aktifkan cakupan lintas kampus' : 'Enable cross-campus scope'}
                    className="peer sr-only"
                  />
                  <span className="relative h-6 w-11 rounded-full border border-[var(--sf-border-strong)] bg-[var(--sf-raised)] transition-colors peer-checked:border-[var(--sf-action)] peer-checked:bg-[var(--sf-action-bg)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--sf-action)] after:absolute after:left-[2px] after:top-[2px] after:h-[18px] after:w-[18px] after:rounded-full after:bg-[var(--sf-surface)] after:shadow-xs after:transition-transform after:content-[''] peer-checked:after:translate-x-5" />
                </label>
              </div>

              {/* Pro Boost Notice Row (flat, zero glow) */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--sf-border)] pb-5">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--sf-gold)]/35 bg-[var(--sf-gold)]/10 text-[var(--sf-gold)]">
                    {isPro ? <Zap className="h-4 w-4" aria-hidden="true" /> : <Lock className="h-4 w-4" aria-hidden="true" />}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-[var(--sf-foreground)]">
                      {isPro
                        ? isId
                          ? 'Boost Pro aktif'
                          : 'Pro boost active'
                        : isId
                          ? 'Sorot dengan Pro (Rp 25.000/bulan)'
                          : 'Highlight with Pro (Rp 25.000/bulan)'}
                    </p>
                    <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-[var(--sf-text-muted)]">
                      {isId
                        ? 'Sematkan proyek ini ke Peran Unggulan, tampilkan bingkai emas Pro, dan dapatkan prioritas di atas postingan standar.'
                        : 'Pin this project to Featured Roles, add the gold Pro accent, and rank above standard listings.'}
                    </p>
                    {!isPro && (
                      <p className="mt-1.5 text-xs tabular-nums text-[var(--sf-text-quiet)]">
                        {isId
                          ? `Paket gratis: ${activeOwnedProjects}/${usageLimits.activeProjects} proyek aktif · maks ${usageLimits.rolesPerProject} peran per postingan.`
                          : `Free plan: ${activeOwnedProjects}/${usageLimits.activeProjects} active projects · max ${usageLimits.rolesPerProject} roles per post.`}
                      </p>
                    )}
                  </div>
                </div>
                {!isPro ? (
                  <button
                    type="button"
                    onClick={() =>
                      openUpgradeModal({
                        feature: isId ? 'Proyek Pro Tersorot' : 'Highlighted Pro project',
                        title: isId ? 'Sematkan proyek ini di bagian atas kampus' : 'Pin this project to the top of campus',
                        description: isId
                          ? 'Pro (Rp 25.000/bulan) menyorot postinganmu, memasukkannya ke Peran Unggulan, dan menempatkannya di atas proyek standar.'
                          : 'Pro (Rp 25.000/bulan) highlights your post, injects it into Featured Roles, and places it above standard projects.',
                        recommendedTier: 'pro',
                      })
                    }
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-[var(--sf-gold)]/45 bg-[var(--sf-gold)]/12 px-3 text-xs font-semibold text-[var(--sf-gold)] transition-colors hover:bg-[var(--sf-gold)]/20 cursor-pointer"
                  >
                    <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                    {isId ? 'Boost dengan Pro' : 'Boost with Pro'}
                  </button>
                ) : (
                  <span className="rounded border border-[var(--sf-gold)]/40 bg-[var(--sf-gold)]/12 px-2 py-0.5 text-xs font-medium text-[var(--sf-gold)]">
                    {isId ? 'Termasuk dalam Pro' : 'Included with Pro'}
                  </span>
                )}
              </div>

              {/* Admin Official Post & Pin Controls (flat hairline section) */}
              {isAdmin && (
                <div className="space-y-3 border-b border-[var(--sf-border)] pb-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--sf-emerald-soft)]">
                      {isId ? 'Postingan Resmi & Sematkan' : 'Official Post & Pin'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-6">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--sf-foreground)]">
                      <input
                        type="checkbox"
                        checked={isOfficial}
                        onChange={(event) => setIsOfficial(event.target.checked)}
                        className="h-4 w-4 rounded accent-[var(--sf-action)]"
                      />
                      <span>{isId ? 'Tandai sebagai Postingan Resmi' : 'Mark as Official Post'}</span>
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
                    <div className="max-w-sm space-y-1 pt-1">
                      <label className="block text-xs font-medium text-[var(--sf-text-muted)]">
                        {isId ? 'Label Lencana Resmi' : 'Official Badge Label'}
                      </label>
                      <input
                        value={officialLabel}
                        onChange={(event) => setOfficialLabel(event.target.value)}
                        placeholder={
                          isId ? 'mis. Resmi, Inti SkillForge, BEM UI' : 'e.g. Official, SkillForge Core, BEM UI'
                        }
                        className="h-9 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-3 text-xs text-[var(--sf-foreground)] focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/20"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Card Theme & Stackable FX (flat, no extra box wrapper) */}
              <CardStylePicker
                theme={cardTheme}
                effects={cardEffects}
                onChangeTheme={setCardTheme}
                onChangeEffects={setCardEffects}
                isAdmin={isAdmin}
                previewTitle={title || (isId ? 'Proyek Kampusmu' : 'Your Campus Project')}
                previewCategory={resolvedCategory}
                previewOfficial={isAdmin && isOfficial}
                previewOfficialLabel={officialLabel}
              />
            </section>

            {/* Raised Publish Action Bar */}
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--sf-border-strong)] bg-[var(--sf-surface)] p-4 sm:flex-row sm:items-center sm:px-6">
              <p className="text-xs text-[var(--sf-text-muted)]">
                {isReadyToPublish
                  ? isId
                    ? 'Siap tayang — semua kolom wajib sudah terisi.'
                    : 'Ready to publish — all required fields are complete.'
                  : posterOnlyMode
                    ? isId
                      ? 'Isi judul, deskripsi, dan unggah gambar poster di bagian 02.'
                      : 'Fill in title, brief, and upload a poster image in section 02.'
                    : isId
                      ? 'Isi judul, deskripsi, serta minimal 1 peran dan skill wajib.'
                      : 'Fill in title, brief, and at least 1 role with required skills.'}
              </p>
              <div className="flex items-center justify-end gap-3">
                <Link
                  href="/opportunities"
                  className="sf-btn-secondary h-10 rounded-md px-4 text-xs"
                >
                  {isId ? 'Batal' : 'Cancel'}
                </Link>
                <button
                  type="submit"
                  disabled={isSubmitting || isUploadingMedia}
                  className="sf-btn-primary h-10 rounded-md px-5 text-xs sm:text-sm cursor-pointer disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {isSubmitting
                    ? isId
                      ? 'Menerbitkan...'
                      : 'Publishing...'
                    : isId
                      ? 'Terbitkan Postingan'
                      : 'Publish Recruitment Post'}
                </button>
              </div>
            </div>
          </form>

          {/* Sticky Live Print-Proof Card & Readiness Checklist (Desktop) */}
          <aside className="mt-8 space-y-5 lg:sticky lg:top-20 lg:mt-0">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xs font-medium text-[var(--sf-text-muted)]">
                  {isId ? 'Pratinjau kartu tayang' : 'Live board card proof'}
                </p>
                <span className="font-mono text-xs tabular-nums text-[var(--sf-text-quiet)]">
                  {isCrossCampus
                    ? isId
                      ? 'Lintas kampus'
                      : 'Cross-campus'
                    : campusCode || (isId ? 'Kampus sendiri' : 'Home campus')}
                </span>
              </div>

              <CardStyleWrapper
                themeId={cardTheme}
                effects={cardEffects}
                className="border-[var(--sf-border-strong)] bg-[var(--sf-surface)] p-5"
              >
                <div className="space-y-3">
                  {bannerUrl ? (
                    <div className="relative aspect-[16/5] w-full overflow-hidden rounded-md border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)]">
                      <Image
                        src={bannerUrl}
                        alt={isId ? 'Pratinjau spanduk' : 'Banner preview'}
                        fill
                        sizes="(max-width: 768px) 100vw, 640px"
                        className="object-cover"
                      />
                      {posterUrl && (
                        <button
                          type="button"
                          onClick={() => setIsPreviewPosterOpen(true)}
                          className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded border border-[var(--sf-border-strong)] bg-[var(--sf-surface)]/95 px-2 py-0.5 text-xs font-medium text-[var(--sf-foreground)] transition-colors hover:border-[var(--sf-action)] cursor-zoom-in"
                        >
                          <FileImage className="h-3 w-3 text-[var(--sf-action)]" aria-hidden="true" />
                          {isId ? 'Lihat Poster' : 'View Poster'}
                        </button>
                      )}
                    </div>
                  ) : posterUrl ? (
                    <button
                      type="button"
                      onClick={() => setIsPreviewPosterOpen(true)}
                      className="group relative flex h-56 w-full items-center justify-center overflow-hidden rounded-md border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] p-2 transition-colors hover:border-[var(--sf-action)] cursor-zoom-in"
                    >
                      <Image
                        src={posterUrl}
                        alt={isId ? 'Pratinjau poster' : 'Poster preview'}
                        fill
                        sizes="(max-width: 768px) 100vw, 480px"
                        className="rounded object-contain"
                      />
                      <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded border border-[var(--sf-border-strong)] bg-[var(--sf-surface)]/95 px-2 py-0.5 text-xs font-medium text-[var(--sf-foreground)] group-hover:border-[var(--sf-action)]">
                        <Maximize2 className="h-3 w-3 text-[var(--sf-action)]" aria-hidden="true" />
                        {isId ? 'Perbesar poster' : 'Zoom poster'}
                      </span>
                    </button>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-1.5">
                    <CampusStamp code={campusCode} />
                    <CategoryPill category={resolvedCategory} />
                  </div>

                  <p className="text-base font-semibold leading-snug text-[var(--sf-foreground)]">
                    {title.trim() || (isId ? 'Judul proyekmu akan tampil di sini' : 'Your project title appears here')}
                  </p>

                  {description.trim() && (
                    <p className="line-clamp-3 text-xs leading-relaxed text-[var(--sf-text-muted)]">
                      {description.trim()}
                    </p>
                  )}

                  {/* Roles Preview inside live card */}
                  <div className="border-t border-[var(--sf-border)] pt-3">
                    {posterOnlyMode ? (
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--sf-foreground)]">
                          <FileImage className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
                          {isId ? 'Postingan khusus poster' : 'Poster-only showcase'}
                        </span>
                        <span className="font-mono text-xs text-[var(--sf-text-quiet)]">
                          {isId ? 'Tanpa peran' : 'No roles'}
                        </span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[var(--sf-text-muted)]">
                            {isId ? 'Peran terbuka' : 'Open roles'}
                          </span>
                          <span className="font-mono tabular-nums text-[var(--sf-text-quiet)]">
                            {roles.length}
                          </span>
                        </div>
                        <ul className="mt-2 divide-y divide-[var(--sf-border)]">
                          {(filledRoles.length > 0 ? filledRoles : roles).map((r, i) => (
                            <li key={r.id} className="py-2">
                              <p className="truncate text-xs font-semibold text-[var(--sf-foreground)]">
                                {r.role_title.trim() || (isId ? `Peran #${i + 1}` : `Untitled role #${i + 1}`)}
                              </p>
                              {r.required_skills.length > 0 && (
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {r.required_skills.slice(0, 4).map((skill) => (
                                    <span
                                      key={skill}
                                      className="rounded bg-[var(--sf-surface-subtle)] px-1.5 py-0.5 text-xs text-[var(--sf-text-muted)]"
                                    >
                                      {skill}
                                    </span>
                                  ))}
                                  {r.required_skills.length > 4 && (
                                    <span className="px-1 text-xs tabular-nums text-[var(--sf-text-quiet)]">
                                      +{r.required_skills.length - 4}
                                    </span>
                                  )}
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                </div>
              </CardStyleWrapper>
            </div>

            {/* Attached Poster Thumbnail when Both Banner & Poster Exist */}
            {bannerUrl && posterUrl && (
              <div className="rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] p-4">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--sf-text-muted)]">
                    {isId ? 'Poster terlampir' : 'Attached poster'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsPreviewPosterOpen(true)}
                    className="inline-flex items-center gap-1 font-medium text-[var(--sf-action)] hover:underline cursor-pointer"
                  >
                    <Maximize2 className="h-3 w-3" aria-hidden="true" />
                    {isId ? 'Perbesar' : 'Zoom'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPreviewPosterOpen(true)}
                  className="flex h-44 w-full items-center justify-center overflow-hidden rounded-md border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] p-1.5 transition-colors hover:border-[var(--sf-action)] cursor-zoom-in"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={posterUrl}
                    alt={isId ? 'Pratinjau poster terlampir' : 'Attached poster preview'}
                    className="h-full w-full rounded object-contain"
                  />
                </button>
              </div>
            )}

            {/* Publish Readiness Checklist */}
            <div className="rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] p-4">
              <p className="text-xs font-semibold text-[var(--sf-foreground)]">
                {isId ? 'Daftar periksa terbit' : 'Publish checklist'}
              </p>
              <ul className="mt-3 space-y-2 text-xs">
                <li className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[var(--sf-text-muted)]">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        hasBasics ? 'text-[var(--sf-emerald-soft)]' : 'text-[var(--sf-border-strong)]'
                      }`}
                      aria-hidden="true"
                    />
                    {isId ? 'Judul & deskripsi proyek' : 'Project title & brief'}
                  </span>
                  <span className="font-mono text-xs text-[var(--sf-text-quiet)]">
                    {hasBasics ? 'OK' : '—'}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[var(--sf-text-muted)]">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        hasRolesReady ? 'text-[var(--sf-emerald-soft)]' : 'text-[var(--sf-border-strong)]'
                      }`}
                      aria-hidden="true"
                    />
                    {posterOnlyMode
                      ? isId
                        ? 'Poster acara terlampir'
                        : 'Event poster attached'
                      : isId
                        ? 'Peran & skill wajib'
                        : 'Roles & required skills'}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[var(--sf-text-quiet)]">
                    {posterOnlyMode
                      ? posterUrl
                        ? 'OK'
                        : '—'
                      : `${roles.filter((r) => r.role_title.trim() && r.required_skills.length > 0).length}/${roles.length}`}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[var(--sf-text-muted)]">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        hasMedia ? 'text-[var(--sf-emerald-soft)]' : 'text-[var(--sf-border-strong)]'
                      }`}
                      aria-hidden="true"
                    />
                    {isId ? 'Spanduk atau poster' : 'Banner or poster'}
                  </span>
                  <span className="font-mono text-xs text-[var(--sf-text-quiet)]">
                    {bannerUrl && posterUrl
                      ? isId
                        ? 'Keduanya'
                        : 'Both'
                      : posterUrl
                        ? 'Poster'
                        : bannerUrl
                          ? isId
                            ? 'Spanduk'
                            : 'Banner'
                          : isId
                            ? 'Opsional'
                            : 'Optional'}
                  </span>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>

      {posterUrl && (
        <PosterLightboxModal
          isOpen={isPreviewPosterOpen}
          src={posterUrl}
          alt={title.trim() ? `${title.trim()} poster` : isId ? 'Pratinjau poster' : 'Poster preview'}
          title={title.trim() || (isId ? 'Pratinjau Poster Proyek' : 'Project Poster Preview')}
          onClose={() => setIsPreviewPosterOpen(false)}
        />
      )}
    </div>
  );
}
