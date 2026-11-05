'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ProjectWithRoles, RoleNeeded, Application } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { RoleApplyModal } from '@/components/RoleApplyModal';
import { ScrollReveal } from '@/components/ScrollReveal';
import { SmartMatchBadge } from '@/components/SmartMatchBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/ToastProvider';
import { ProjectCover } from '@/components/ProjectCover';
import { TierBadge } from '@/components/subscription/TierBadge';
import { useSubscription } from '@/hooks/useSubscription';
import { isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { getCachedProject, clearCachedProject } from '@/lib/projectCache';
import {
  Calendar,
  Clock,
  Users,
  User,
  Sparkles,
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
} from 'lucide-react';

function ProjectDetailContent() {
  const params = useParams();
  const id = params?.id as string;

  const router = useRouter();
  const { user, profile } = useAuth();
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
      await dataService.deleteProject(project.id);
      notify({
        title: 'Project deleted',
        description: `${project.title} and its application history were removed.`,
        tone: 'success',
      });
      router.push('/dashboard');
    } catch (err) {
      console.error('Failed to delete project', err);
      notify({
        title: 'Could not delete project',
        description: 'Please try again in a moment.',
        tone: 'error',
      });
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 max-w-4xl py-12 animate-pulse space-y-6 bg-[#0a0f1d] min-h-screen text-slate-100">
        <div className="h-6 w-32 bg-[#16223e] rounded" />
        <div className="h-10 w-2/3 bg-[#16223e] rounded" />
        <div className="h-48 bg-[#0f172a] rounded-3xl border border-[#1e2d4a] p-6" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="container mx-auto px-4 max-w-lg py-16 text-center space-y-4 bg-[#0a0f1d] min-h-screen text-slate-100">
        <div className="w-12 h-12 rounded-2xl bg-[#16223e] text-slate-400 flex items-center justify-center mx-auto border border-[#24375b]">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-white">Project Not Found</h2>
        <p className="text-xs text-slate-400">
          The requested recruitment post may have been removed or does not exist.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/30"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Projects Board
        </Link>
      </div>
    );
  }

  const isCreator = user?.id === project.creator_id;
  const userSkills = profile?.skill_tags || [];

  const categoryStyles: Record<string, string> = {
    'Student Project': 'bg-blue-950/80 text-blue-300 border-blue-800/60',
    'Club/UKM': 'bg-purple-950/80 text-purple-300 border-purple-800/60',
    'Campus Event': 'bg-amber-950/80 text-amber-300 border-amber-800/60',
    'Hackathon Team': 'bg-rose-950/80 text-rose-300 border-rose-800/60',
    'Campus Startup': 'bg-emerald-950/80 text-emerald-300 border-emerald-800/60',
  };

  const getApplicationForRole = (roleId: string) => {
    return userApplications.find((a) => a.role_id === roleId);
  };

  const univ = project.university || PRESEEDED_UNIVERSITIES.find((u) => u.id === project.university_id);
  const proProject = isProjectPro(project);
  const creatorTier = project.owner_tier ?? project.creator?.subscription_tier ?? 'free';
  const deadlineLabel = project.application_deadline
    ? new Date(project.application_deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : 'Open rolling';

  return (
    <div className="container mx-auto px-4 max-w-4xl py-8 space-y-8 bg-[#0a0f1d] min-h-screen text-slate-100">
      {/* Back Link */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-sky-400 transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        Back to Projects Board
      </Link>

      {/* Project Overview Card */}
      <ScrollReveal>
      <div className={`sf-highlight-panel space-y-6 rounded-2xl p-6 shadow-xl sm:p-8 ${proProject ? 'border-sf-gold/50 shadow-[0_0_34px_-14px_rgba(245,158,11,0.4)]' : ''}`}>
        {proProject && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sf-gold/55 bg-sf-gold/15 px-3 py-1 text-[11px] font-bold text-sf-gold shadow-[0_0_22px_-10px_rgba(245,158,11,0.8)]">
              ⚡ Highlighted Pro Project
            </span>
            <span className="text-[11px] text-sf-muted">
              Boosted into Featured Roles and pinned above standard projects.
            </span>
          </div>
        )}
        <div className="overflow-hidden rounded-2xl border border-[#1e2d4a]">
          <ProjectCover
            seed={project.cover_seed || project.id}
            alt={project.title}
            className="h-40"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {univ && (
              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-[#16223e] text-slate-200 border border-[#25375c] flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-sky-400" />
                {univ.name} ({univ.short_name})
              </span>
            )}
            {project.is_cross_campus && (
              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-sky-950 text-sky-300 border border-sky-800/60 flex items-center gap-1">
                <Globe2 className="w-3.5 h-3.5 text-sky-400" />
                Inter-University Scope
              </span>
            )}
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                categoryStyles[project.category] || 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {project.category}
            </span>
<StatusBadge status={project.status} size="md" />
          </div>

          <span className="text-xs text-slate-400 flex items-center gap-1.5">
            <Calendar className="w-4 h-4" />
            Posted {new Date(project.created_at).toLocaleDateString()}
          </span>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight">
            {project.title}
          </h1>

          {/* Project Creator Card */}
          <div className="mt-4 flex items-center gap-3 p-3.5 rounded-2xl bg-[#0c1427] border border-[#1e2d4a] max-w-md">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-md shadow-blue-600/30">
              {project.creator?.full_name?.charAt(0) || <User className="w-4 h-4" />}
            </div>
            <div className="text-xs">
              <span className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-bold text-white">
                  Lead: {project.creator?.full_name || 'Campus Student'}
                </span>
                <TierBadge tier={creatorTier} />
              </span>
              <div className="flex flex-wrap items-center gap-1.5 text-slate-400 mt-0.5">
                <span>{project.creator?.major || 'University Student'}</span>
                {project.creator?.cohort_year && (
                  <>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>Class of {project.creator.cohort_year}</span>
                  </>
                )}
              </div>
              {project.creator?.portfolio_url && (
                <a
                  href={project.creator.portfolio_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-sky-400 hover:underline font-medium block mt-0.5"
                >
                  <ExternalLink className="w-3 h-3" />
                  Portfolio Link
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Project Description */}
        <div className="space-y-2 border-t border-[#1e2d4a] pt-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            About the Project & Mission
          </h3>
          <p className="text-sm sm:text-base text-slate-300 whitespace-pre-line leading-relaxed font-normal">
            {project.description}
          </p>
        </div>

        {/* Timeline & team breakdown (kept off the board card face) */}
        <div className="grid grid-cols-2 gap-3 border-t border-[#1e2d4a] pt-6 sm:grid-cols-3">
          <div className="rounded-xl border border-[#1e2d4a] bg-[#0c1427] p-3">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> Apply by
            </span>
            <span className="mt-1 block text-sm font-semibold text-white">{deadlineLabel}</span>
          </div>
          <div className="rounded-xl border border-[#1e2d4a] bg-[#0c1427] p-3">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Commitment
            </span>
            <span className="mt-1 block text-sm font-semibold text-white">{project.time_commitment ?? 'Flexible'}</span>
          </div>
          <div className="rounded-xl border border-[#1e2d4a] bg-[#0c1427] p-3">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Users className="h-3.5 w-3.5" aria-hidden="true" /> Team
            </span>
            <span className="mt-1 block text-sm font-semibold text-white">
              {project.team_size ? `${project.team_size} students` : 'Small team'}
            </span>
          </div>
        </div>

        {/* Creator Management Notice */}
        {isCreator && (
          <div className="p-4 rounded-2xl bg-blue-950/40 border border-blue-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-sky-300">
              <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
              <span>
                <strong>You are the project leader.</strong> Manage incoming candidate applications in your dashboard.
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/80 font-bold text-xs transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Project
              </button>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1 font-bold text-sky-400 hover:text-sky-300 underline"
              >
                Go to Leader Dashboard <ArrowRight className="w-3.5 h-3.5" />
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
              Positions & Roles Needed
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Review required skill tags and submit your application note directly to the team leader.
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#16223e] text-slate-200 border border-[#24375b]">
            {project.roles.length} Position{project.roles.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {project.roles.map((role, index) => {
            const existingApplication = getApplicationForRole(role.id);
            const isProjectOpen = project.status === 'Open';
            const isRoleOpen = isProjectOpen && role.status === 'Open';

            return (
              <ScrollReveal key={role.id} delay={(index % 4) * 55} scrollLinked>
              <div className="sf-interactive-card flex flex-col justify-between gap-5 rounded-2xl border border-[#1e2d4a] bg-[#0f172a] p-5 shadow-md sm:p-6 md:flex-row md:items-center">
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
                      Required Skills:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {role.required_skills.map((skill) => (
                        <span
                          key={skill}
                          className="text-xs px-2.5 py-1 rounded-xl bg-[#16223e] text-slate-200 border border-[#24375b] font-medium"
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
                        Your Compatibility:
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
                                feature: 'Skill-gap & role-fit breakdown',
                                title: 'See exactly what this role needs',
                                description:
                                  'Plus ($2/mo) unlocks matched skills, missing skills to learn, pitch tips, and the full breakdown on every role.',
                                recommendedTier: 'plus',
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-sf-border bg-sf-inset px-2 py-1 text-[10.5px] font-bold text-sf-muted transition-colors hover:text-sf-foreground"
                          >
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            See full skill-gap breakdown · Plus
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right Action Column */}
                <div className="shrink-0 flex flex-col sm:items-end justify-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-[#1e2d4a]">
                  {existingApplication && existingApplication.status !== 'Withdrawn' ? (
                    <div className="flex flex-col items-start sm:items-end gap-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <CheckCircle className="w-4 h-4 text-emerald-400" />
                        <span className="text-slate-200">Applied</span>
<StatusBadge status={existingApplication.status} size="sm" />
                      </div>
                      <span className="text-[11px] text-slate-400">
                        Submitted {new Date(existingApplication.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ) : existingApplication?.status === 'Withdrawn' ? (
                    <div className="flex flex-col items-start sm:items-end gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                        <Undo2 className="w-4 h-4 text-slate-500" />
                        <span>Withdrawn</span>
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
                          Re-apply for this Role
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-slate-400 bg-[#0c1427] border border-[#1e2d4a] px-3 py-1.5 rounded-xl">
                          {!isProjectOpen ? 'Project Closed' : 'Position Filled'}
                        </span>
                      )}
                    </div>
                  ) : isCreator ? (
                    <span className="text-xs font-medium text-slate-400 bg-[#0c1427] border border-[#1e2d4a] px-3 py-1.5 rounded-xl">
                      Your Project Role
                    </span>
                  ) : !isRoleOpen ? (
                    <span className="text-xs font-medium text-slate-400 bg-[#0c1427] border border-[#1e2d4a] px-3 py-1.5 rounded-xl">
                      {!project || project.status !== 'Open' ? 'Project Closed' : 'Position Filled'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRole(role);
                        setIsApplyModalOpen(true);
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition-all hover:scale-105 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Apply for this Role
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#0f172a] rounded-3xl max-w-md w-full border border-rose-900/60 p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-950 text-rose-400 border border-rose-800/80 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Delete Project?</h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Are you sure you want to delete <strong className="text-white">&ldquo;{project.title}&rdquo;</strong>? This action will permanently remove all associated roles and applicant records.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteProject}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-950/50 transition-all cursor-pointer"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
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
    </div>
  );
}

export default function ProjectDetailPage() {
  return (
    <React.Suspense
      fallback={
        <div className="container mx-auto px-4 max-w-4xl py-12 animate-pulse space-y-6 bg-[#0a0f1d] min-h-screen text-slate-100">
          <div className="h-6 w-32 bg-[#16223e] rounded" />
          <div className="h-10 w-2/3 bg-[#16223e] rounded" />
          <div className="h-32 bg-[#0f172a] rounded-3xl border border-[#1e2d4a] p-6" />
        </div>
      }
    >
      <ProjectDetailContent />
    </React.Suspense>
  );
}
