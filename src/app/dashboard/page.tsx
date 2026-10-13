'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { dataService } from '@/lib/supabaseClient';
import {
  ProjectWithRoles,
  ApplicationWithDetails,
  ProjectStatus,
  RoleStatus,
} from '@/types/database';
import { SmartMatchBadge } from '@/components/SmartMatchBadge';
import { ApplicantReviewModal } from '@/components/ApplicantReviewModal';
import {
  LayoutDashboard,
  Briefcase,
  Send,
  PlusCircle,
  CheckCircle2,
  XCircle,
  Clock,
  User,
  GraduationCap,
  ChevronRight,
  Eye,
  Settings,
} from 'lucide-react';

export default function DashboardPage() {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'running' | 'applied'>('running');

  const [myProjects, setMyProjects] = useState<ProjectWithRoles[]>([]);
  const [incomingApplications, setIncomingApplications] = useState<ApplicationWithDetails[]>([]);
  const [mySubmittedApplications, setMySubmittedApplications] = useState<ApplicationWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Review modal state
  const [selectedApplication, setSelectedApplication] = useState<ApplicationWithDetails | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  const loadDashboardData = React.useCallback(async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      // Fetch all projects and filter by creator
      const allProjects = await dataService.getProjects();
      const owned = allProjects.filter((p) => p.creator_id === user.id);
      setMyProjects(owned);

      // Fetch applications submitted by user
      const submitted = await dataService.getUserApplications(user.id);
      setMySubmittedApplications(submitted);

      // Fetch applications received for user's projects
      const incoming = await dataService.getApplicationsForCreator(user.id);
      setIncomingApplications(incoming);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleToggleProjectStatus = async (projectId: string, currentStatus: ProjectStatus) => {
    const newStatus: ProjectStatus = currentStatus === 'Open' ? 'Closed' : 'Open';
    try {
      await dataService.updateProjectStatus(projectId, newStatus);
      loadDashboardData();
    } catch (err) {
      console.error('Failed to update project status:', err);
    }
  };

  const handleToggleRoleStatus = async (roleId: string, currentStatus: RoleStatus) => {
    const newStatus: RoleStatus = currentStatus === 'Open' ? 'Filled' : 'Open';
    try {
      await dataService.updateRoleStatus(roleId, newStatus);
      loadDashboardData();
    } catch (err) {
      console.error('Failed to update role status:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 max-w-6xl py-8 space-y-8 animate-pulse">
        <div className="h-10 w-1/3 bg-slate-200 rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="h-24 bg-white border border-slate-200 rounded-2xl" />
          <div className="h-24 bg-white border border-slate-200 rounded-2xl" />
          <div className="h-24 bg-white border border-slate-200 rounded-2xl" />
        </div>
        <div className="h-64 bg-white border border-slate-200 rounded-2xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 max-w-lg py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
          <User className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Sign in to view your Dashboard</h2>
        <p className="text-xs text-slate-600">
          Track recruitment posts you lead and applications you have submitted across campus.
        </p>
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
        >
          Sign In / Register
        </Link>
      </div>
    );
  }

  const pendingIncoming = incomingApplications.filter((a) => a.status === 'Pending').length;

  return (
    <div className="container mx-auto px-4 max-w-6xl py-8 space-y-8">
      {/* Dashboard Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2.5">
            <LayoutDashboard className="w-7 h-7 text-indigo-600" />
            Student Talent & Project Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Logged in as <span className="font-bold text-slate-800">{profile?.full_name || user.email}</span>
            {profile?.major ? ` • ${profile.major}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/projects/create"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-100 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            New Post
          </Link>
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
          >
            <Settings className="w-4 h-4" />
            Edit Profile
          </Link>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-600 block">
              Projects I am Leading
            </span>
            <span className="text-2xl font-black text-slate-900 mt-1 block">
              {myProjects.length}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Briefcase className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-600 block">
              Candidate Applications Received
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900">
                {incomingApplications.length}
              </span>
              {pendingIncoming > 0 && (
                <span className="text-[11px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  {pendingIncoming} pending review
                </span>
              )}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-600 block">
              Applications I have Submitted
            </span>
            <span className="text-2xl font-black text-slate-900 mt-1 block">
              {mySubmittedApplications.length}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Send className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-px">
        <button
          type="button"
          onClick={() => setActiveTab('running')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all ${
            activeTab === 'running'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          Projects I&apos;m Running
          <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-100 text-slate-700">
            {myProjects.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('applied')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all ${
            activeTab === 'applied'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Send className="w-4 h-4" />
          Applications I&apos;ve Submitted
          <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-100 text-slate-700">
            {mySubmittedApplications.length}
          </span>
        </button>
      </div>

      {/* Tab 1: Projects I'm Running & Applicant Management */}
      {activeTab === 'running' && (
        <div className="space-y-8">
          {/* Section: Incoming Applicant Review (High priority) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <User className="w-5 h-5 text-indigo-600" />
                  Candidate Applications for Review ({incomingApplications.length})
                </h2>
                <p className="text-xs text-slate-600">
                  Review student profiles, compare skill match scores, and accept or reject candidates.
                </p>
              </div>
            </div>

            {incomingApplications.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-600">
                No applicants have applied to your project roles yet.
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm divide-y divide-slate-100">
                {incomingApplications.map((app) => (
                  <div
                    key={app.id}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">
                          {app.applicant?.full_name || 'Anonymous Student'}
                        </span>
                        <span className="text-xs text-slate-600">
                          applied for{' '}
                          <strong className="text-slate-800">{app.role?.role_title}</strong> in{' '}
                          <span className="text-indigo-600 font-semibold">{app.project?.title}</span>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span className="flex items-center gap-1">
                          <GraduationCap className="w-3.5 h-3.5" />
                          {app.applicant?.major || 'Undeclared'} • {app.applicant?.cohort_year}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {new Date(app.created_at).toLocaleDateString()}
                        </span>
                      </div>

                      {/* Smart Match preview */}
                      <div className="pt-1">
                        <SmartMatchBadge
                          userSkills={app.applicant?.skill_tags || []}
                          requiredSkills={app.role?.required_skills || []}
                          compact
                        />
                      </div>

                      <p className="text-xs text-slate-600 line-clamp-1 italic bg-slate-50 p-2 rounded border border-slate-100 max-w-2xl">
                        &ldquo;{app.message}&rdquo;
                      </p>
                    </div>

                    {/* Status & Review Button */}
                    <div className="shrink-0 flex items-center gap-3">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          app.status === 'Accepted'
                            ? 'bg-emerald-100 text-emerald-800'
                            : app.status === 'Rejected'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {app.status}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedApplication(app);
                          setIsReviewModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-sm"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspect & Decide
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section: My Projects List */}
          <div className="space-y-4 pt-6">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-indigo-600" />
              My Active Recruitment Posts ({myProjects.length})
            </h2>

            {myProjects.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
                <p className="text-xs text-slate-600">
                  You have not created any projects or recruitment postings yet.
                </p>
                <Link
                  href="/projects/create"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Post Your First Project
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {myProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {proj.category}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                              proj.status === 'Open'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {proj.status}
                          </span>
                        </div>
                        <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-1">
                          {proj.title}
                        </h3>
                      </div>

                      {/* Project Controls */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleProjectStatus(proj.id, proj.status)}
                          className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors ${
                            proj.status === 'Open'
                              ? 'border-amber-300 text-amber-800 bg-amber-50 hover:bg-amber-100'
                              : 'border-emerald-300 text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
                          }`}
                        >
                          {proj.status === 'Open' ? 'Close Post' : 'Re-open Post'}
                        </button>
                        <Link
                          href={`/projects/${proj.id}`}
                          className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 p-1.5"
                        >
                          View Public Page <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>

                    {/* Roles under this project */}
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <span className="text-xs font-semibold text-slate-600 block">
                        Roles & Recruitment Status:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {proj.roles.map((r) => (
                          <div
                            key={r.id}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-slate-900 block truncate">
                                {r.role_title}
                              </span>
                              <div className="flex flex-wrap gap-1 mt-0.5">
                                {r.required_skills.slice(0, 2).map((s) => (
                                  <span
                                    key={s}
                                    className="text-[10px] px-1.5 py-0.2 rounded bg-white text-slate-600 border border-slate-200"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleRoleStatus(r.id, r.status)}
                              className={`text-[11px] font-bold px-2 py-1 rounded-md shrink-0 border transition-colors ${
                                r.status === 'Open'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-200 text-slate-700 border-slate-300 hover:bg-slate-300'
                              }`}
                            >
                              {r.status === 'Open' ? 'Mark Filled' : 'Reopen Role'}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Applications I've Submitted */}
      {activeTab === 'applied' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Send className="w-5 h-5 text-indigo-600" />
              Applications I have Submitted ({mySubmittedApplications.length})
            </h2>
          </div>

          {mySubmittedApplications.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
              <p className="text-xs text-slate-600">
                You haven&apos;t applied to any roles yet. Check the Bounty Board for open positions!
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
              >
                Browse Bounty Board
              </Link>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm divide-y divide-slate-100">
              {mySubmittedApplications.map((app) => (
                <div
                  key={app.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 text-base">
                        {app.role?.role_title}
                      </span>
                      <span className="text-xs text-slate-600">
                        at{' '}
                        <Link
                          href={`/projects/${app.project?.id}`}
                          className="font-bold text-indigo-600 hover:underline"
                        >
                          {app.project?.title}
                        </Link>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        Submitted on {new Date(app.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    {/* Pitch Note */}
                    <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100 max-w-2xl italic">
                      &ldquo;{app.message}&rdquo;
                    </p>
                  </div>

                  {/* Status Indicator Badge */}
                  <div className="shrink-0 flex items-center gap-2">
                    <span
                      className={`text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 ${
                        app.status === 'Accepted'
                          ? 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300'
                          : app.status === 'Rejected'
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-amber-100 text-amber-800 ring-1 ring-amber-300'
                      }`}
                    >
                      {app.status === 'Accepted' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                      {app.status === 'Rejected' && <XCircle className="w-4 h-4 text-slate-500" />}
                      {app.status === 'Pending' && <Clock className="w-4 h-4 text-amber-600" />}
                      {app.status === 'Accepted' ? 'Accepted 🎉' : app.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Candidate Decision Modal */}
      <ApplicantReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => {
          setIsReviewModalOpen(false);
          setSelectedApplication(null);
        }}
        application={selectedApplication}
        onStatusUpdated={() => {
          loadDashboardData();
        }}
      />
    </div>
  );
}
