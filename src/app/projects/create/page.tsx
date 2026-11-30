'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { isActionRestricted } from '@/lib/moderation';
import { dataService } from '@/lib/supabaseClient';
import { MEDIA_SPECS, prepareImageForCrop, uploadProjectBanner } from '@/lib/mediaUpload';
import { ImageCropper } from '@/components/profile/ImageCropper';
import { CardStylePicker } from '@/components/CardStylePicker';
import { CardStyleModal } from '@/components/CardStyleModal';
import {
  calculateCardStylePriceIdr,
  type CardEffectId,
  type CardThemeId,
} from '@/lib/cardThemes';
import { ProjectCategory, ProjectWithRoles } from '@/types/database';
import { PROJECT_CATEGORIES } from '@/lib/taxonomy';
import { PRICING_CATALOG } from '@/lib/pricing';
import { isProjectBoosted } from '@/lib/subscription';
import { cacheProject } from '@/lib/projectCache';
import { BoostProjectModal } from '@/components/BoostProjectModal';
import { AuthTeaserGate } from '@/components/ui/AuthTeaserGate';
import { useToast } from '@/components/ui/ToastProvider';
import { useSubscription } from '@/hooks/useSubscription';
import { SearchableSelect, type SelectOption } from '@/components/ui/CustomSelect';
import { SkillCombobox } from '@/components/ui/SkillCombobox';
import {
  ArrowRight,
  PlusCircle,
  Trash2,
  ChevronLeft,
  SlidersHorizontal,
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Globe2,
  ImagePlus,
  Loader2,
  Zap,
  Lock,
} from 'lucide-react';

interface RoleFormState {
  role_title: string;
  required_skills: string[];
}

const CATEGORY_OPTIONS: SelectOption[] = PROJECT_CATEGORIES.map((cat) => ({
  value: cat,
  label: cat,
}));

export default function CreateProjectPage() {
  const { user, profile, isAdmin, isLoading, needsOnboarding } = useAuth();
  const { notify } = useToast();
  const { tier, isPro, isPlusOrHigher, usageLimits, openUpgradeModal } = useSubscription();
  const [activeOwnedProjects, setActiveOwnedProjects] = useState(0);
  const [publishedProject, setPublishedProject] = useState<ProjectWithRoles | null>(null);
  const [isBoostModalOpen, setIsBoostModalOpen] = useState(false);
  const [isStyleModalOpen, setIsStyleModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('Hackathon');
  const [isCrossCampus, setIsCrossCampus] = useState(false);
  const [isOfficial, setIsOfficial] = useState(false);
  const [officialLabel, setOfficialLabel] = useState('Official');
  const [isPinned, setIsPinned] = useState(false);
  const [cardTheme, setCardTheme] = useState<CardThemeId>('default');
  const [cardEffects, setCardEffects] = useState<CardEffectId[]>([]);

  const [roles, setRoles] = useState<RoleFormState[]>([
    {
      role_title: '',
      required_skills: ['Next.js', 'TypeScript'],
    },
  ]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bannerUrl, setBannerUrl] = useState('');
  const [bannerCropSrc, setBannerCropSrc] = useState<string | null>(null);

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

  const uploadPreparedBanner = async (fileOrDataUrl: File | string) => {
    if (!user) return;
    setError(null);
    setIsUploadingBanner(true);
    try {
      const publicUrl = await uploadProjectBanner(user.id, fileOrDataUrl);
      setBannerUrl(publicUrl);
      notify({
        title: 'Project banner uploaded',
        tone: 'success',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not upload project banner.';
      setError(message);
      notify({
        title: 'Banner upload failed',
        description: message,
        tone: 'error',
      });
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const handleCoverFile = async (file: File | undefined) => {
    if (!file || !user) return;
    setError(null);
    setIsUploadingBanner(true);
    const prepared = await prepareImageForCrop(file, 'project-banner');
    setIsUploadingBanner(false);

    if (!prepared.ok) {
      setError(prepared.error);
      notify({
        title: 'Banner upload blocked',
        description: prepared.error,
        tone: 'error',
      });
      return;
    }

    if (prepared.mode === 'gif') {
      await uploadPreparedBanner(prepared.file);
      return;
    }

    setBannerCropSrc(prepared.dataUrl);
  };

  // Role management functions
  const addRole = () => {
    if (roles.length >= usageLimits.rolesPerProject) {
      openUpgradeModal({
        feature: 'Unlimited roles per project',
        title: 'Add every role your team needs',
        description: `Campus Explorer allows ${usageLimits.rolesPerProject} roles per project. Plus (Rp 15.000/bulan) removes the cap and lets you post up to 5 active projects.`,
        recommendedTier: 'plus',
      });
      return;
    }
    setRoles([
      ...roles,
      {
        role_title: '',
        required_skills: [],
      },
    ]);
  };

  const removeRole = (index: number) => {
    if (roles.length <= 1) return;
    setRoles(roles.filter((_, i) => i !== index));
  };

  const updateRoleTitle = (index: number, newTitle: string) => {
    const updated = [...roles];
    updated[index].role_title = newTitle;
    setRoles(updated);
  };

  const updateRoleSkills = (roleIndex: number, nextSkills: string[]) => {
    setRoles((current) =>
      current.map((role, idx) =>
        idx === roleIndex ? { ...role, required_skills: nextSkills } : role
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('You must be logged in to create a project.');
      return;
    }

    if (!isAdmin) {
      const check = isActionRestricted(profile, 'post_project');
      if (check.restricted) {
        const msg = check.message || 'Creating projects is currently restricted on your account.';
        setError(msg);
        notify({ title: 'Action restricted', description: msg, tone: 'error' });
        return;
      }
    }

    if (!title.trim() || !description.trim()) {
      setError('Please provide both a project title and description.');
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
        feature: 'More active projects',
        title:
          isPlusOrHigher
            ? 'Keep shipping with unlimited Pro projects'
            : 'Post more than one active project with Plus',
        description: isPlusOrHigher
          ? 'Pro (Rp 25.000/bulan) removes the 5-project ceiling and keeps every post highlighted in Featured Roles.'
          : 'Campus Explorer allows 1 active project. Plus (Rp 15.000/bulan) raises that to 5 projects with unlimited roles.',
        recommendedTier: isPlusOrHigher ? 'pro' : 'plus',
      });
      return;
    }

    if (roles.length > usageLimits.rolesPerProject) {
      openUpgradeModal({
        feature: 'Unlimited roles per project',
        title: 'Add every role your team needs',
        description: `Campus Explorer allows ${usageLimits.rolesPerProject} roles per project. Plus (Rp 15.000/bulan) removes the cap.`,
        recommendedTier: 'plus',
      });
      return;
    }

    // Validate roles
    for (let i = 0; i < roles.length; i++) {
      if (!roles[i].role_title.trim()) {
        setError(`Please specify a role title for Role #${i + 1}`);
        return;
      }
      if (roles[i].required_skills.length === 0) {
        setError(`Please specify at least one required skill for Role #${i + 1}`);
        return;
      }
    }

    if (isUploadingBanner) {
      setError('Please wait for your project banner upload to finish.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const styleCostIdr = calculateCardStylePriceIdr(cardTheme, cardEffects, { isAdmin });
      const applyStyleOnCreate = isAdmin || styleCostIdr === 0;
      const safeBannerUrl = /^https?:\/\//i.test(bannerUrl) ? bannerUrl : undefined;
      const createdProject = await dataService.createProject(
        {
          creator_id: user.id,
          university_id: profile?.university_id,
          title: title.trim(),
          description: description.trim(),
          category,
          status: 'Open',
          is_cross_campus: isCrossCampus,
          banner_url: safeBannerUrl,
          cover_seed: safeBannerUrl,
          owner_tier: tier,
          is_pro_highlighted: isPro,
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
        roles.map((r) => ({
          role_title: r.role_title.trim(),
          required_skills: r.required_skills,
        }))
      );

      const enrichedCreated: ProjectWithRoles = {
        ...createdProject,
        banner_url: createdProject.banner_url ?? safeBannerUrl,
        cover_seed: createdProject.cover_seed ?? safeBannerUrl,
        owner_tier: tier,
        is_pro_highlighted: isPro,
        is_official: isAdmin ? isOfficial : createdProject.is_official,
        official_label: isAdmin && isOfficial ? officialLabel.trim() || 'Official' : createdProject.official_label,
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
      notify(
        safeBannerUrl && !createdProject.banner_url && !createdProject.cover_seed
          ? {
              title: 'Project published without its banner',
              description:
                'Run supabase/migration_project_cover.sql to enable banner uploads, then edit the project.',
              tone: 'info',
              duration: 7000,
            }
          : {
              title: 'Project published',
              description: `${title.trim()} is now live on the opportunities board.`,
              tone: 'success',
            }
      );
      setPublishedProject(enrichedCreated);
    } catch (err: any) {
      const errMsg = err?.message || err?.details || (typeof err === 'string' ? err : 'Failed to create project post.');
      setError(errMsg);
      notify({ title: 'Could not publish project', description: errMsg, tone: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 max-w-3xl py-12 animate-pulse space-y-6 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
        <div className="h-6 w-32 bg-[var(--bg-elevated)] rounded" />
        <div className="h-10 w-2/3 bg-[var(--bg-elevated)] rounded" />
        <div className="h-64 bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] p-6" />
      </div>
    );
  }

  if (!user) {
    return (
      <AuthTeaserGate
        title="Publish a project in minutes"
        subtitle="Open a verified recruitment post, define the roles you need, and let matching surface the right campus builders."
        preview="post-project"
        signInHref="/login?mode=signin"
        benefits={[
          { icon: PlusCircle, title: 'Publish a project in 2 minutes', body: 'Title, description, roles, and required skills — then go live immediately.' },
          { icon: SlidersHorizontal, title: 'Auto-match verified builders', body: 'Applicants see a real skill-overlap score before they pitch.' },
          { icon: CheckCircle2, title: 'Filter by skill overlap', body: 'Shortlist candidates whose skills actually match the role.' },
        ]}
      />
    );
  }

  if (publishedProject) {
    const boostCatalog = PRICING_CATALOG.projectBoost;
    const alreadyBoosted = isProjectBoosted(publishedProject);

    return (
      <div className="container mx-auto px-4 max-w-3xl py-10 space-y-6 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
        <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] p-6 sm:p-8 shadow-xl space-y-6">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--sf-emerald)]/40 bg-[var(--sf-emerald)]/15 text-[var(--sf-emerald-soft)]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                Project published
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">{publishedProject.title}</strong> is
                now live on SkillForge and accepting campus applications.
              </p>
            </div>
          </div>

          <div
            className={`rounded-2xl border p-5 ${
              alreadyBoosted
                ? 'border-amber-500/50 bg-amber-500/[0.06]'
                : 'border-amber-500/35 bg-amber-500/[0.04]'
            }`}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--sf-gold)]">
                    <Zap className="h-3 w-3" aria-hidden="true" />
                    {alreadyBoosted ? 'Boosted · 7 days active' : boostCatalog.promoLabel}
                  </span>
                  {!alreadyBoosted && (
                    <span className="rounded-full border border-amber-500/30 bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                      {boostCatalog.discountBadge}
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  {alreadyBoosted
                    ? 'Your project is pinned at the top of Explore & Opportunities'
                    : 'Pin this project to the top for 7 days (optional)'}
                </p>
                <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
                  <span className="line-through text-[var(--text-muted)] tabular-nums text-sm">
                    {boostCatalog.originalPriceLabel}
                  </span>
                  <span className="text-lg font-bold text-[var(--text-primary)]">
                    {boostCatalog.priceLabel}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {boostCatalog.periodLabel} · QRIS
                  </span>
                </div>
              </div>

              {!alreadyBoosted && (
                <button
                  type="button"
                  onClick={() => setIsBoostModalOpen(true)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-amber-500/45 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-[var(--sf-gold)] transition-transform hover:bg-amber-500/20 active:scale-[0.98] cursor-pointer"
                >
                  <Zap className="h-4 w-4" aria-hidden="true" />
                  Boost Project · {boostCatalog.priceLabel}
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
            >
              Back to Dashboard
            </Link>
            <Link
              href={`/projects/${publishedProject.id}`}
              className="sf-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-xs"
            >
              View Project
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

  return (
    <div className="container mx-auto px-4 max-w-3xl py-8 space-y-6 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
      {/* Back button */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--sf-action)] transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        Back to Projects Board
      </Link>

      <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] p-6 sm:p-8 shadow-xl space-y-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-inset)] text-[var(--text-secondary)] text-xs font-medium mb-2 border border-[var(--border-subtle)]">
            <Briefcase className="w-3.5 h-3.5 text-[var(--sf-action)]" />
            <span>Open Recruitment Publisher</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-medium text-[var(--text-primary)]">
            Post a project
          </h1>
        </div>

        
        {needsOnboarding && (
          <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-800/60 text-amber-300 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0 text-amber-400" />
              <span>Complete your profile first so applicants can see your major and background.</span>
            </div>
            <Link
              href="/onboarding"
              className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-semibold rounded-xl text-center text-xs shrink-0"
            >
              Complete Profile &rarr;
            </Link>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs sm:text-sm flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Project Title */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Project / Recruitment Title <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Campus Autonomous Drone System or National FinTech Hackathon"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
            />
          </div>

          {/* Category Selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Category <span className="text-rose-400">*</span>
            </label>
            <SearchableSelect
              value={category}
              onChange={(nextCat) => {
                setCategory(nextCat);
                if (nextCat === 'Hackathon' || nextCat === 'Hackathon Team') {
                  setIsCrossCampus(true);
                }
              }}
              options={CATEGORY_OPTIONS}
              allowCustom={true}
              customOptionLabel="Other (enter custom category)..."
              variant="inset"
              size="md"
              className="w-full"
              placeholder="Select a project category..."
              searchPlaceholder="Search categories or type custom..."
              ariaLabel="Project category"
            />
          </div>

          {/* Project Banner */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Project Banner <span className="text-[var(--text-muted)]">(optional)</span>
            </label>
            <div className="flex flex-col gap-4 rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 sm:flex-row sm:items-center">
              <div className="relative aspect-[16/5] w-full shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:w-64">
                {bannerUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={bannerUrl}
                    alt="Project banner preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-1.5 text-[var(--text-muted)]">
                    <ImagePlus className="h-5 w-5" aria-hidden="true" />
                    <span className="text-[11px] font-medium">No banner yet</span>
                  </div>
                )}
                {isUploadingBanner && (
                  <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-[var(--bg-canvas)]/80 text-xs font-medium text-[var(--text-primary)] backdrop-blur-sm">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Uploading...
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="project-cover"
                    className={`sf-btn-secondary text-xs ${
                      isUploadingBanner ? 'pointer-events-none opacity-60' : 'cursor-pointer'
                    }`}
                  >
                    {isUploadingBanner ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    )}
                    {isUploadingBanner
                      ? 'Uploading banner...'
                      : bannerUrl
                        ? 'Replace banner'
                        : 'Upload banner'}
                  </label>
                  {bannerUrl && !isUploadingBanner && (
                    <button
                      type="button"
                      onClick={() => setBannerUrl('')}
                      className="text-xs font-semibold text-[var(--text-muted)] transition-colors hover:text-rose-400"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  id="project-cover"
                  type="file"
                  disabled={isUploadingBanner}
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="sr-only"
                  onChange={(event) => {
                    void handleCoverFile(event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />
                <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {MEDIA_SPECS['project-banner'].requirementHint}. JPG, PNG, WebP, or GIF (max 5MB).
                </p>
              </div>
            </div>
          </div>

          {/* Cross-Campus Toggle */}
          <div className="p-4 rounded-2xl bg-blue-950/40 border border-blue-900/50 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <span className="font-semibold text-sm text-[var(--text-primary)] flex items-center gap-1.5">
                <Globe2 className="w-4 h-4 text-sky-400" />
                Inter-University / Cross-Campus Scope
              </span>
              <p className="text-xs text-slate-400">
                Allow students from other universities to discover and apply (recommended for national hackathons & competitions).
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={isCrossCampus}
                onChange={(e) => setIsCrossCampus(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[var(--sf-action)]"></div>
            </label>
          </div>

          {/* Pro boost preview */}
          <div
            className={`rounded-2xl border p-4 ${
              isPro
                ? 'border-sf-gold/50 bg-sf-gold/[0.06] shadow-[0_0_28px_-14px_rgba(245,158,11,0.45)]'
                : 'border-sf-gold/30 bg-sf-gold/[0.03]'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sf-gold/40 bg-sf-gold/10 text-sf-gold">
                  {isPro ? <Zap className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                </span>
                <div>
                  <p className="text-sm font-bold text-white">
                    {isPro ? 'Pro boost active' : 'Boost with Pro (Rp 25.000/bulan)'}
                  </p>
                  <p className="mt-0.5 max-w-xl text-[11px] leading-relaxed text-slate-400">
                    Pin this project to Featured Roles, add the gold Pro treatment, and get priority above
                    standard posts for 3x more campus applicants.
                  </p>
                </div>
              </div>
              {!isPro && (
                <button
                  type="button"
                  onClick={() =>
                    openUpgradeModal({
                      feature: 'Highlighted Pro project',
                      title: 'Pin this project to the top of campus',
                      description:
                        'Pro (Rp 25.000/bulan) highlights your post, injects it into Featured Roles, and places it above standard projects. Switch instantly and publish this form.',
                      recommendedTier: 'pro',
                    })
                  }
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-sf-gold/45 bg-sf-gold/15 px-3 py-2 text-[11px] font-bold text-sf-gold transition-transform active:scale-[0.97]"
                >
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  Boost with Pro
                </button>
              )}
              {isPro && (
                <span className="rounded-full border border-sf-gold/45 bg-sf-gold/15 px-2.5 py-1 text-[10px] font-bold text-sf-gold">
                  Included with Pro
                </span>
              )}
            </div>
            {!isPro && (
              <p className="mt-2 text-[10px] text-slate-500">
                Free plan: {activeOwnedProjects}/{usageLimits.activeProjects} active projects · max{' '}
                {usageLimits.rolesPerProject} roles this post. Plus raises both limits.
              </p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Project Description & Goals <span className="text-rose-400">*</span>
            </label>
            <textarea
              rows={4}
              required
              placeholder="Describe your project, objectives, expected timeline, and meeting cadence..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 resize-none transition-colors"
            />
          </div>

          {/* Roles Needed Section */}
          <div className="space-y-4 pt-4 border-t border-[var(--border-subtle)]">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-sky-400" />
                  Positions / Roles Needed ({roles.length})
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Add each specific position you need to recruit for with required skills.
                </p>
              </div>
              <button
                type="button"
                onClick={addRole}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)] text-xs font-bold text-[var(--sf-action)] border border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Add Another Role
              </button>
            </div>

            {/* Dynamic Roles List */}
            <div className="space-y-4">
              {roles.map((role, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] space-y-4 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--sf-action)] bg-[var(--sf-action)]/10 px-2.5 py-0.5 rounded-full border border-[var(--sf-action)]/30">
                      Position #{idx + 1}
                    </span>
                    {roles.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRole(idx)}
                        className="text-[var(--text-muted)] hover:text-rose-400 p-1 rounded-lg transition-colors cursor-pointer"
                        title="Remove role"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--text-secondary)]">
                      Role / Position Title <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Lead Frontend Developer, UI/UX Product Designer, Head of Sponsorship"
                      value={role.role_title}
                      onChange={(e) => updateRoleTitle(idx, e.target.value)}
                      className="w-full text-sm p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                    />
                  </div>

                  {/* Required Skills for this role */}
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-[var(--text-secondary)]">
                      Required Skills for this Position <span className="text-rose-400">*</span>
                    </label>

                    <SkillCombobox
                      value={role.required_skills}
                      onChange={(nextSkills) => updateRoleSkills(idx, nextSkills)}
                      placeholder="Search skills or type custom skill + Enter..."
                      ariaLabel={`Required skills for position ${idx + 1}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Admin Official Post & Pin Controls */}
          {isAdmin && (
            <div className="space-y-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.05] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--sf-emerald-soft)]">
                  Admin Controls · Official Post &amp; Pin
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">Admin only</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isOfficial}
                    onChange={(event) => setIsOfficial(event.target.checked)}
                    className="h-4 w-4 accent-[var(--sf-action)]"
                  />
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    Mark as Official Post
                  </span>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(event) => setIsPinned(event.target.checked)}
                    className="h-4 w-4 accent-[var(--sf-action)]"
                  />
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    Pin to top of Opportunities
                  </span>
                </label>
                {isOfficial && (
                  <label className="space-y-1 sm:col-span-2">
                    <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                      Official Badge Label
                    </span>
                    <input
                      value={officialLabel}
                      onChange={(event) => setOfficialLabel(event.target.value)}
                      placeholder="e.g. Official, SkillForge Core, BEM UI"
                      className="h-9 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40"
                    />
                  </label>
                )}
              </div>
            </div>
          )}

          {/* Card Theme & Stackable Animation Add-Ons */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]/40 p-4">
            <CardStylePicker
              theme={cardTheme}
              effects={cardEffects}
              onChangeTheme={setCardTheme}
              onChangeEffects={setCardEffects}
              isAdmin={isAdmin}
              previewTitle={title || 'Your Campus Project'}
              previewCategory={category}
              previewOfficial={isAdmin && isOfficial}
              previewOfficialLabel={officialLabel}
            />
          </div>

          {/* Submit Action */}
          <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-end gap-3">
            <Link
              href="/"
              className="px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-bold transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting || isUploadingBanner}
              className="sf-btn-primary inline-flex items-center gap-2 px-6 py-3 text-xs sm:text-sm disabled:opacity-50 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              {isSubmitting ? 'Publishing Post...' : 'Publish Recruitment Post'}
            </button>
          </div>
        </form>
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
            void uploadPreparedBanner(croppedDataUrl);
          }}
        />
      )}
    </div>
  );
}
