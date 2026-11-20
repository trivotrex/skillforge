'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { dataService } from '@/lib/supabaseClient';
import { ProjectCategory } from '@/types/database';
import { POPULAR_CAMPUS_SKILLS } from '@/lib/matchmaking';
import { cacheProject } from '@/lib/projectCache';
import { AuthTeaserGate } from '@/components/ui/AuthTeaserGate';
import { useToast } from '@/components/ui/ToastProvider';
import { useSubscription } from '@/hooks/useSubscription';
import {
  PlusCircle,
  Trash2,
  ChevronLeft,
  SlidersHorizontal,
  AlertCircle,
  Briefcase,
  CheckCircle2,
  X,
  Globe2,
  ImagePlus,
  Zap,
  Lock,
} from 'lucide-react';

interface RoleFormState {
  role_title: string;
  required_skills: string[];
  skillInput: string;
}

export default function CreateProjectPage() {
  const router = useRouter();
  const { user, profile, isLoading, needsOnboarding } = useAuth();
  const { notify } = useToast();
  const { tier, isPro, isPlusOrHigher, usageLimits, openUpgradeModal } = useSubscription();
  const [activeOwnedProjects, setActiveOwnedProjects] = useState(0);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('Hackathon Team');
  const [isCrossCampus, setIsCrossCampus] = useState(false);

  const [roles, setRoles] = useState<RoleFormState[]>([
    {
      role_title: '',
      required_skills: ['Next.js', 'TypeScript'],
      skillInput: '',
    },
  ]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coverImage, setCoverImage] = useState('');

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

  const handleCoverFile = (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setError('Choose a JPG, PNG, or WebP image for the project banner.');
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const maxWidth = 1400;
      const maxHeight = 800;
      const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        setError('Could not process that image.');
        URL.revokeObjectURL(objectUrl);
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      setCoverImage(canvas.toDataURL('image/jpeg', 0.8));
      setError(null);
      URL.revokeObjectURL(objectUrl);
    };
    image.onerror = () => {
      setError('Could not read that image.');
      URL.revokeObjectURL(objectUrl);
    };
    image.src = objectUrl;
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
        skillInput: '',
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

  const addSkillToRole = (roleIndex: number, skillName: string) => {
    const trimmed = skillName.trim();
    if (!trimmed) return;
    const updated = [...roles];
    if (!updated[roleIndex].required_skills.includes(trimmed)) {
      updated[roleIndex].required_skills.push(trimmed);
    }
    updated[roleIndex].skillInput = '';
    setRoles(updated);
  };

  const removeSkillFromRole = (roleIndex: number, skillToRemove: string) => {
    const updated = [...roles];
    updated[roleIndex].required_skills = updated[roleIndex].required_skills.filter(
      (s) => s !== skillToRemove
    );
    setRoles(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('You must be logged in to create a project.');
      return;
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

    try {
      setIsSubmitting(true);
      setError(null);

      const createdProject = await dataService.createProject(
        {
          creator_id: user.id,
          university_id: profile?.university_id,
          title: title.trim(),
          description: description.trim(),
          category,
          status: 'Open',
          is_cross_campus: isCrossCampus,
          cover_seed: coverImage || undefined,
          owner_tier: tier,
          is_pro_highlighted: isPro,
        },
        roles.map((r) => ({
          role_title: r.role_title.trim(),
          required_skills: r.required_skills,
        }))
      );

      cacheProject({
        ...createdProject,
        owner_tier: tier,
        is_pro_highlighted: isPro,
        creator: profile ?? undefined,
        university: profile?.university,
      });
      notify(
        coverImage && !createdProject.cover_seed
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
      router.push(`/projects/${createdProject.id}`);
    } catch (err: any) {
      const errMsg = err?.message || err?.details || (typeof err === 'string' ? err : 'Failed to create project post.');
      setError(errMsg);
      notify({ title: 'Could not publish project', description: errMsg, tone: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const categories: ProjectCategory[] = [
    'Hackathon Team',
    'Student Project',
    'Club/UKM',
    'Campus Event',
    'Campus Startup',
  ];

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 max-w-3xl py-12 animate-pulse space-y-6 bg-[var(--bg-canvas)] min-h-screen text-slate-100">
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

  return (
    <div className="container mx-auto px-4 max-w-3xl py-8 space-y-6 bg-[var(--bg-canvas)] min-h-screen text-slate-100">
      {/* Back button */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-sky-400 transition-colors"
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
              className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
            />
          </div>

          {/* Category Selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Category <span className="text-rose-400">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    if (cat === 'Hackathon Team') {
                      setIsCrossCampus(true);
                    }
                  }}
                  className={`p-3 rounded-xl text-xs font-semibold border transition-colors text-left flex items-center justify-between cursor-pointer ${
                    category === cat
                      ? 'border-sky-500 bg-[var(--bg-elevated)] text-sky-300 ring-1 ring-sky-500'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-slate-300 hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <span>{cat}</span>
                  {category === cat && <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />}
                </button>
              ))}
            </div>
          </div>

          {/* Project Banner */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Project Banner <span className="text-slate-500">(optional)</span>
            </label>
            <div className="flex flex-col gap-4 rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 sm:flex-row sm:items-center">
              <div className="relative h-28 w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] sm:w-56">
                {coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverImage}
                    alt="Project banner preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-1.5 text-slate-500">
                    <ImagePlus className="h-5 w-5" aria-hidden="true" />
                    <span className="text-[11px] font-medium">No banner yet</span>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="project-cover" className="sf-btn-secondary cursor-pointer text-xs">
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    {coverImage ? 'Replace banner' : 'Upload banner'}
                  </label>
                  {coverImage && (
                    <button
                      type="button"
                      onClick={() => setCoverImage('')}
                      className="text-xs font-semibold text-slate-400 transition-colors hover:text-rose-300"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  id="project-cover"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(event) => handleCoverFile(event.target.files?.[0])}
                />
                <p className="text-[11px] leading-relaxed text-slate-500">
                  JPG, PNG, or WebP. We resize it to a wide banner for project cards.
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
              className="w-full text-sm p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 resize-none transition-colors"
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
                <p className="text-xs text-slate-400">
                  Add each specific position you need to recruit for with required skills.
                </p>
              </div>
              <button
                type="button"
                onClick={addRole}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-blue-900/60 text-xs font-bold text-sky-300 border border-[var(--border-strong)] transition-colors cursor-pointer"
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
                    <span className="text-xs font-bold text-sky-300 bg-blue-950 px-2.5 py-0.5 rounded-full border border-blue-800">
                      Position #{idx + 1}
                    </span>
                    {roles.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRole(idx)}
                        className="text-slate-400 hover:text-rose-400 p-1 rounded-lg transition-colors cursor-pointer"
                        title="Remove role"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-300">
                      Role / Position Title <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Lead Frontend Developer, UI/UX Product Designer, Head of Sponsorship"
                      value={role.role_title}
                      onChange={(e) => updateRoleTitle(idx, e.target.value)}
                      className="w-full text-sm p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                    />
                  </div>

                  {/* Required Skills for this role */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-300">
                      Required Skills for this Position <span className="text-rose-400">*</span>
                    </label>

                    {/* Skill tags list */}
                    <div className="flex flex-wrap gap-1.5 min-h-[32px] p-2 bg-[var(--bg-inset)] rounded-xl border border-[var(--border-subtle)]">
                      {role.required_skills.length === 0 ? (
                        <span className="text-xs text-slate-500 italic">
                          No skills selected yet. Click quick suggestions below or type a custom skill.
                        </span>
                      ) : (
                        role.required_skills.map((skill) => (
                          <span
                            key={skill}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold shadow-xs"
                          >
                            {skill}
                            <button
                              type="button"
                              onClick={() => removeSkillFromRole(idx, skill)}
                              className="hover:text-sky-200 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))
                      )}
                    </div>

                    {/* Quick suggestion pills */}
                    <div className="flex flex-wrap gap-1 pt-1">
                      {POPULAR_CAMPUS_SKILLS.slice(0, 15).map((s) => {
                        const isAdded = role.required_skills.includes(s);
                        return (
                          <button
                            key={s}
                            type="button"
                            disabled={isAdded}
                            onClick={() => addSkillToRole(idx, s)}
                            className={`text-[11px] px-2 py-0.5 rounded-lg border transition-colors cursor-pointer ${
                              isAdded
                                ? 'bg-[var(--bg-surface)] text-slate-600 border-[var(--border-subtle)] cursor-not-allowed opacity-50'
                                : 'bg-[var(--bg-elevated)] text-slate-300 border-[var(--border-strong)] hover:border-sky-400 hover:text-white'
                            }`}
                          >
                            + {s}
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom Skill Input */}
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="Add custom skill requirement..."
                        value={role.skillInput}
                        onChange={(e) => {
                          const updated = [...roles];
                          updated[idx].skillInput = e.target.value;
                          setRoles(updated);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addSkillToRole(idx, role.skillInput);
                          }
                        }}
                        className="flex-1 text-xs px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-white font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => addSkillToRole(idx, role.skillInput)}
                        className="px-3 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-500 transition-colors shadow-xs cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-end gap-3">
            <Link
              href="/"
              className="px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] text-slate-300 text-xs font-bold transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="sf-btn-primary inline-flex items-center gap-2 px-6 py-3 text-xs sm:text-sm disabled:opacity-50 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              {isSubmitting ? 'Publishing Post...' : 'Publish Recruitment Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
