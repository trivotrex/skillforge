'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { dataService, getWhatsAppChatUrl } from '@/lib/supabaseClient';
import {
  ProjectWithRoles,
  ApplicationWithDetails,
  Invitation,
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
  Mail,
  Phone,
  Bookmark,
  Users,
  Building2,
  Check,
} from 'lucide-react';

export default function DashboardPage() {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'running' | 'applied' | 'invitations'>('running');

  const [myProjects, setMyProjects] = useState<ProjectWithRoles[]>([]);
  const [incomingApplications, setIncomingApplications] = useState<ApplicationWithDetails[]>([]);
  const [mySubmittedApplications, setMySubmittedApplications] = useState<ApplicationWithDetails[]>([]);
  const [myInvitations, setMyInvitations] = useState<Invitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Review modal state
  const [selectedApplication, setSelectedApplication] = useState<ApplicationWithDetails | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  const loadDashboardData = useCallback(async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      const allProjects = await dataService.getProjects();
      const owned = allProjects.filter((p) => p.creator_id === user.id);
      setMyProjects(owned);

      const submitted = await dataService.getUserApplications(user.id);
      setMySubmittedApplications(submitted);

      const incoming = await dataService.getApplicationsForCreator(user.id);
      setIncomingApplications(incoming);

      const invites = await dataService.getUserInvitations(user.id);
      setMyInvitations(invites);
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

  const handleUpdateInvitation = async (invId: string, status: 'Accepted' | 'Declined') => {
    try {
      await dataService.updateInvitationStatus(invId, status);
      loadDashboardData();
    } catch (err) {
      console.error('Failed to update invitation status', err);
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
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
          <User className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Sign in to view your Dashboard</h2>
        <p className="text-xs text-slate-600">
          Track recruitment posts you lead, manage team applicants, and view collaboration invites.
        </p>
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
        >
          Sign In / Register
        </Link>
      </div>
    );
  }

  const pendingIncoming = incomingApplications.filter((a) => a.status === 'Pending').length;
  const pendingInvites = myInvitations.filter((i) => i.status === 'Pending').length;

  return (
    <div className="container mx-auto px-4 max-w-6xl py-8 space-y-8">
      {/* Dashboard Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2.5">
            <LayoutDashboard className="w-7 h-7 text-indigo-600" />
            Student Talent & Project Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 flex items-center gap-2">
            <span>
              Logged in as <strong className="text-slate-800">{profile?.full_name || user.email}</strong>
            </span>
            {profile?.university && (
              <span className="font-bold text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                {profile.university.name} ({profile.university.short_name})
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/talent"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-bold transition-colors"
          >
            <Users className="w-4 h-4" />
            Find Workmates
          </Link>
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
            Profile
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
              Applications for My Roles
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900">
                {incomingApplications.length}
              </span>
              {pendingIncoming > 0 && (
                <span className="text-[11px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  {pendingIncoming} pending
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
              My Applications & Invites
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900">
                {mySubmittedApplications.length}
              </span>
              {pendingInvites > 0 && (
                <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                  {pendingInvites} invite{pendingInvites > 1 ? 's' : ''}
                </span>
              )}
            </div>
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
          <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-100 text-slate-700 font-extrabold">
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
          Applications Submitted
          <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-100 text-slate-700 font-extrabold">
            {mySubmittedApplications.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('invitations')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all ${
            activeTab === 'invitations'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          Workmate Invites Received
          {pendingInvites > 0 ? (
            <span className="px-2 py-0.5 rounded-full text-[11px] bg-amber-500 text-white font-extrabold">
              {pendingInvites}
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-100 text-slate-700 font-extrabold">
              {myInvitations.length}
            </span>
          )}
        </button>
      </div>

      {/* Tab 1: Projects I'm Running & Incoming Applicants */}
      {activeTab === 'running' && (
        <div className="space-y-8">
          {/* Section: Incoming Applicant Review */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <User className="w-5 h-5 text-indigo-600" />
                  Candidate Applications for Review ({incomingApplications.length})
                </h2>
                <p className="text-xs text-slate-600">
                  Review student profiles, compare skill match scores, and accept or decline candidates.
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
                        {app.applicant?.university && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {app.applicant.university.short_name}
                          </span>
                        )}
                        <span className="text-xs text-slate-600">
                          applied for{' '}
                          <strong className="text-slate-800">{app.role?.role_title}</strong> in{' '}
                          <span className="text-indigo-600 font-semibold">{app.project?.title}</span>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span className="flex items-center gap-1">
                          <GraduationCap className="w-3.5 h-3.5" />
                          {app.applicant?.major || 'Undeclared'} • Class of {app.applicant?.cohort_year}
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
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          app.status === 'Accepted'
                            ? 'bg-emerald-100 text-emerald-800'
                            : app.status === 'Shortlisted'
                            ? 'bg-sky-100 text-sky-800'
                            : app.status === 'Declined'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {app.status}
                      </span>

                      {/* Instant WhatsApp Hand-off button if Accepted */}
                      {app.status === 'Accepted' && app.applicant?.whatsapp_number && (
                        <a
                          href={getWhatsAppChatUrl(
                            app.applicant.whatsapp_number,
                            `Hi ${app.applicant.full_name}! We accepted your application for ${app.role?.role_title} in ${app.project?.title} on SkillForge!`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedApplication(app);
                          setIsReviewModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-all"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Review Pitch
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section: My Postings List */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-indigo-600" />
              Active Project Positions Managed by You ({myProjects.length})
            </h2>

            {myProjects.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-3">
                <p className="text-xs text-slate-600">You haven&apos;t posted any project recruitment listings yet.</p>
                <Link
                  href="/projects/create"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                >
                  <PlusCircle className="w-4 h-4" />
                  Create Your First Post
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {myProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                          {proj.category}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleProjectStatus(proj.id, proj.status)}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full border transition-colors ${
                            proj.status === 'Open'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {proj.status === 'Open' ? '● Open (Click to Close)' : '○ Closed (Click to Reopen)'}
                        </button>
                      </div>

                      <Link href={`/projects/${proj.id}`}>
                        <h3 className="font-extrabold text-slate-900 text-base hover:text-indigo-600 transition-colors">
                          {proj.title}
                        </h3>
                      </Link>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {proj.description}
                      </p>
                    </div>

                    {/* Roles under this project */}
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <span className="text-xs font-bold text-slate-700 block">
                        Roles & Positions ({proj.roles.length}):
                      </span>
                      {proj.roles.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between p-2 rounded-xl bg-slate-50 text-xs"
                        >
                          <span className="font-semibold text-slate-800">{r.role_title}</span>
                          <button
                            type="button"
                            onClick={() => handleToggleRoleStatus(r.id, r.status)}
                            className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              r.status === 'Open'
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                            }`}
                          >
                            {r.status}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Applications I've Submitted (With Contact Hand-off) */}
      {activeTab === 'applied' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Send className="w-5 h-5 text-indigo-600" />
              Applications You Have Submitted ({mySubmittedApplications.length})
            </h2>
            <p className="text-xs text-slate-600">
              Track your application status. Once your application is accepted, direct contact links unlock immediately!
            </p>
          </div>

          {mySubmittedApplications.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-3">
              <p className="text-xs text-slate-600">You haven&apos;t submitted any applications yet.</p>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
              >
                Explore Projects Board
              </Link>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm divide-y divide-slate-100">
              {mySubmittedApplications.map((app) => {
                const creator = app.project?.creator;
                const isAccepted = app.status === 'Accepted';
                const creatorWhatsApp = creator?.whatsapp_number
                  ? getWhatsAppChatUrl(
                      creator.whatsapp_number,
                      `Hi ${creator.full_name}! My application for ${app.role?.role_title} was accepted on SkillForge. Excited to coordinate!`
                    )
                  : '';

                return (
                  <div
                    key={app.id}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/projects/${app.project?.id}`}
                          className="font-extrabold text-slate-900 text-sm hover:text-indigo-600 transition-colors"
                        >
                          {app.project?.title || 'Campus Project'}
                        </Link>
                        <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                          Role: {app.role?.role_title}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span>Lead: {creator?.full_name || 'Project Lead'}</span>
                        <span>Submitted {new Date(app.created_at).toLocaleDateString()}</span>
                      </div>

                      {/* Pitch excerpt */}
                      <p className="text-xs text-slate-600 italic bg-slate-50 p-2.5 rounded-xl border border-slate-100 mt-2">
                        &ldquo;{app.message}&rdquo;
                      </p>

                      {/* Unlocked Contact Details for Accepted Student */}
                      {isAccepted && (
                        <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2 text-emerald-900 font-bold">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>Accepted! Connect with your project lead:</span>
                          </div>
                          {creatorWhatsApp ? (
                            <a
                              href={creatorWhatsApp}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              Chat Lead on WhatsApp
                            </a>
                          ) : (
                            <span className="text-slate-700 font-semibold">
                              Lead Email: {creator?.college_email || 'Contact on Campus'}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${
                          app.status === 'Accepted'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : app.status === 'Shortlisted'
                            ? 'bg-sky-100 text-sky-800 border border-sky-200'
                            : app.status === 'Declined'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {app.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Workmate Invitations Received */}
      {activeTab === 'invitations' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600" />
              Collaboration & Workmate Invitations ({myInvitations.length})
            </h2>
            <p className="text-xs text-slate-600">
              Invitations sent directly to you by project leads seeking your skills.
            </p>
          </div>

          {myInvitations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-3">
              <p className="text-xs text-slate-600">No pending workmate invitations at this time.</p>
              <Link
                href="/profile"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
              >
                Ensure &quot;Available for Workmates&quot; is turned on in your profile!
              </Link>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm divide-y divide-slate-100">
              {myInvitations.map((inv) => (
                <div
                  key={inv.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-slate-900 text-sm">
                        {inv.inviter?.full_name || 'Project Lead'}
                      </span>
                      {inv.inviter?.university && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {inv.inviter.university.short_name}
                        </span>
                      )}
                      <span className="text-xs text-slate-600">
                        invited you to join <strong className="text-indigo-600">{inv.project?.title}</strong> as{' '}
                        <strong className="text-slate-800">{inv.role?.role_title}</strong>
                      </span>
                    </div>

                    {inv.custom_message && (
                      <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
                        &ldquo;{inv.custom_message}&rdquo;
                      </p>
                    )}

                    <div className="text-[11px] text-slate-600">
                      Received {new Date(inv.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {inv.status === 'Pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleUpdateInvitation(inv.id, 'Declined')}
                          className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateInvitation(inv.id, 'Accepted')}
                          className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-200 transition-all flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Accept Invite
                        </button>
                      </>
                    ) : (
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${
                          inv.status === 'Accepted'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {inv.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Review Modal */}
      <ApplicantReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        application={selectedApplication}
        onStatusUpdated={loadDashboardData}
      />
    </div>
  );
}
