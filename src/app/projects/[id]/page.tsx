'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ProjectWithRoles, RoleNeeded, ApplicationWithDetails } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { SmartMatchBadge } from '@/components/SmartMatchBadge';
import { RoleApplyModal } from '@/components/RoleApplyModal';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import {
  Calendar,
  User,
  ExternalLink,
  ChevronLeft,
  Briefcase,
  Sparkles,
  Send,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Globe2,
  Building2,
} from 'lucide-react';

function ProjectDetailContent() {
  const params = useParams();
  const projectId = params?.id as string;

  const { user, profile } = useAuth();
  const [project, setProject] = useState<ProjectWithRoles | null>(null);
  const [userApplications, setUserApplications] = useState<ApplicationWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Application modal state
  const [selectedRole, setSelectedRole] = useState<RoleNeeded | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);

  const loadProjectData = useCallback(async () => {
    if (!projectId) return;
    try {
      setIsLoading(true);
      const data = await dataService.getProjectById(projectId);
      setProject(data);
    } catch (err) {
      console.error('Error fetching project:', err);
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  const loadUserApps = useCallback(async () => {
    if (!user) return;
    try {
      const apps = await dataService.getUserApplications(user.id);
      setUserApplications(apps);
    } catch (err) {
      console.error('Error fetching user applications:', err);
    }
  }, [user]);

  useEffect(() => {
    loadProjectData();
  }, [loadProjectData]);

  useEffect(() => {
    loadUserApps();
  }, [loadUserApps]);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 max-w-4xl py-12 animate-pulse space-y-6">
        <div className="h-6 w-32 bg-slate-200 rounded" />
        <div className="h-10 w-2/3 bg-slate-200 rounded" />
        <div className="h-32 bg-white rounded-2xl border border-slate-200 p-6" />
        <div className="h-48 bg-white rounded-2xl border border-slate-200 p-6" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="container mx-auto px-4 max-w-lg py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-500">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Project Not Found</h2>
        <p className="text-xs text-slate-600">
          The requested recruitment post may have been removed or does not exist.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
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
    'Student Project': 'bg-indigo-50 text-indigo-700 border-indigo-200',
    'Club/UKM': 'bg-purple-50 text-purple-700 border-purple-200',
    'Campus Event': 'bg-amber-50 text-amber-800 border-amber-200',
    'Hackathon Team': 'bg-rose-50 text-rose-700 border-rose-200',
    'Campus Startup': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  const getApplicationForRole = (roleId: string) => {
    return userApplications.find((a) => a.role_id === roleId);
  };

  const univ = project.university || PRESEEDED_UNIVERSITIES.find((u) => u.id === project.university_id);

  return (
    <div className="container mx-auto px-4 max-w-4xl py-8 space-y-8">
      {/* Back Link */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-indigo-600 transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        Back to Projects Board
      </Link>

      {/* Project Overview Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {univ && (
              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-slate-100 text-slate-800 border border-slate-200 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-slate-600" />
                {univ.name} ({univ.short_name})
              </span>
            )}
            {project.is_cross_campus && (
              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200 flex items-center gap-1">
                <Globe2 className="w-3.5 h-3.5 text-sky-600" />
                Inter-University Scope
              </span>
            )}
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                categoryStyles[project.category] || 'bg-slate-100 text-slate-700'
              }`}
            >
              {project.category}
            </span>
            <span
              className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                project.status === 'Open'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {project.status === 'Open' ? '● Open for Recruitment' : 'Closed'}
            </span>
          </div>

          <span className="text-xs text-slate-600 flex items-center gap-1.5">
            <Calendar className="w-4 h-4" />
            Posted {new Date(project.created_at).toLocaleDateString()}
          </span>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
            {project.title}
          </h1>

          {/* Project Creator Card */}
          <div className="mt-4 flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100 max-w-md">
            <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
              {project.creator?.full_name?.charAt(0) || <User className="w-4 h-4" />}
            </div>
            <div className="text-xs">
              <span className="font-bold text-slate-900 block text-sm">
                Lead: {project.creator?.full_name || 'Campus Student'}
              </span>
              <span className="text-slate-600">
                {project.creator?.major || 'University Student'}
                {project.creator?.cohort_year ? ` (Class of ${project.creator.cohort_year})` : ''}
              </span>
              {project.creator?.portfolio_url && (
                <a
                  href={project.creator.portfolio_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-indigo-600 hover:underline font-medium block mt-0.5"
                >
                  <ExternalLink className="w-3 h-3" />
                  Portfolio Link
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Project Description */}
        <div className="space-y-2 border-t border-slate-100 pt-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            About the Project & Mission
          </h3>
          <p className="text-sm sm:text-base text-slate-700 whitespace-pre-line leading-relaxed">
            {project.description}
          </p>
        </div>

        {/* Creator Management Notice */}
        {isCreator && (
          <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-indigo-900">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                <strong>You are the project leader.</strong> Manage incoming candidate applications in your dashboard.
              </span>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 font-bold text-indigo-600 hover:text-indigo-800 underline shrink-0"
            >
              Go to Leader Dashboard <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>

      {/* Roles Needed Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-indigo-600" />
              Positions & Roles Needed
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Review required skill tags and submit your application note directly to the team leader.
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
            {project.roles.length} Position{project.roles.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {project.roles.map((role) => {
            const existingApplication = getApplicationForRole(role.id);
            const isRoleOpen = role.status === 'Open';

            return (
              <div
                key={role.id}
                className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm hover:border-slate-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base sm:text-lg font-bold text-slate-900">
                      {role.role_title}
                    </h3>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        isRoleOpen
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {isRoleOpen ? 'Open' : 'Position Filled'}
                    </span>
                  </div>

                  {/* Required Skills & Breakdown */}
                  <div>
                    <span className="text-xs font-semibold text-slate-600 block mb-1.5">
                      Required Skills:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {role.required_skills.map((skill) => (
                        <span
                          key={skill}
                          className="text-xs px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Smart Match Breakdown */}
                  {user && (
                    <div className="pt-2">
                      <span className="text-xs font-semibold text-slate-600 block mb-1">
                        Your Compatibility:
                      </span>
                      <SmartMatchBadge
                        userSkills={userSkills}
                        requiredSkills={role.required_skills}
                        showBreakdown
                      />
                    </div>
                  )}
                </div>

                {/* Right Action Column */}
                <div className="shrink-0 flex flex-col sm:items-end justify-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                  {existingApplication ? (
                    <div className="flex flex-col items-start sm:items-end gap-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        <span className="text-slate-800">Applied</span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                            existingApplication.status === 'Accepted'
                              ? 'bg-emerald-100 text-emerald-800'
                              : existingApplication.status === 'Shortlisted'
                              ? 'bg-sky-100 text-sky-800'
                              : existingApplication.status === 'Declined'
                              ? 'bg-slate-200 text-slate-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {existingApplication.status}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-600">
                        Submitted {new Date(existingApplication.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ) : isCreator ? (
                    <span className="text-xs font-medium text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl">
                      Your Project Role
                    </span>
                  ) : !isRoleOpen ? (
                    <span className="text-xs font-medium text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl">
                      Position Closed
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRole(role);
                        setIsApplyModalOpen(true);
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-200 transition-all hover:scale-105"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Apply for this Role
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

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
        <div className="container mx-auto px-4 max-w-4xl py-12 animate-pulse space-y-6">
          <div className="h-6 w-32 bg-slate-200 rounded" />
          <div className="h-10 w-2/3 bg-slate-200 rounded" />
          <div className="h-32 bg-white rounded-2xl border border-slate-200 p-6" />
        </div>
      }
    >
      <ProjectDetailContent />
    </React.Suspense>
  );
}
