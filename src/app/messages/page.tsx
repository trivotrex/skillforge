'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { dataService } from '@/lib/supabaseClient';
import { ApplicationWithDetails } from '@/types/database';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApplicationMessageDrawer } from '@/components/ApplicationMessageDrawer';
import { ScrollReveal } from '@/components/ScrollReveal';
import {
  MessageSquare,
  ShieldCheck,
  User,
  Clock,
  Briefcase,
  ChevronLeft,
  Lock,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

export default function MessagesPage() {
  const router = useRouter();
  const { user, profile, isLoading: isAuthLoading } = useAuth();
  const [threads, setThreads] = useState<ApplicationWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState<ApplicationWithDetails | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const loadThreads = useCallback(async () => {
    if (isAuthLoading) return;
    if (!user) {
      setThreads([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      // Fetch both submitted and incoming applications
      const [submitted, incoming] = await Promise.all([
        dataService.getUserApplications(user.id),
        dataService.getApplicationsForCreator(user.id),
      ]);

      // Only Shortlisted or Accepted applications unlock in-app communication
      const allActive = [...submitted, ...incoming].filter(
        (app) => app.status === 'Shortlisted' || app.status === 'Accepted'
      );

      // Deduplicate by application id
      const uniqueMap = new Map<string, ApplicationWithDetails>();
      allActive.forEach((app) => uniqueMap.set(app.id, app));

      setThreads(Array.from(uniqueMap.values()));
    } catch (err) {
      console.error('Failed to load application threads', err);
    } finally {
      setIsLoading(false);
    }
  }, [user, isAuthLoading]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  if (isAuthLoading) {
    return (
      <div className="container mx-auto px-4 max-w-4xl py-16 space-y-6 animate-pulse bg-[#0a0f1d] min-h-screen text-slate-100">
        <div className="h-10 bg-[#16223e] rounded-2xl w-1/3" />
        <div className="h-64 bg-[#0f172a] border border-[#1e2d4a] rounded-3xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 max-w-lg py-20 text-center space-y-5 bg-[#0a0f1d] min-h-screen text-slate-100">
        <div className="w-14 h-14 rounded-2xl bg-[#16223e] text-sky-400 flex items-center justify-center mx-auto border border-[#24375b]">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-black text-white">Sign In to View Messages</h2>
        <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
          Application messaging threads are private and only open between project leaders and shortlisted or accepted candidates.
        </p>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition-all"
        >
          Sign In / Register
        </Link>
      </div>
    );
  }

  return (
    <div className="flex-1 pb-16 bg-[#0a0f1d] min-h-screen text-slate-100">
      <main className="container mx-auto px-4 max-w-4xl py-12 space-y-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-sky-400 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        <ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1e2d4a] pb-6">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-400 bg-sky-950/60 border border-sky-800/60 px-3 py-1 rounded-full inline-block">
                Direct Communication
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-white">
                Application Message Threads
              </h1>
              <p className="text-xs text-slate-400">
                End-to-end scoped discussions with project creators and verified applicants
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-950/40 border border-emerald-800/50 px-3 py-1.5 rounded-xl shrink-0">
              <ShieldCheck className="w-4 h-4" />
              <span>Privacy Protected</span>
            </div>
          </div>
        </ScrollReveal>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="p-5 rounded-2xl bg-[#0f172a] border border-[#1e2d4a] animate-pulse space-y-3"
              >
                <div className="h-5 bg-[#16223e] rounded w-1/3" />
                <div className="h-4 bg-[#16223e] rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : threads.length === 0 ? (
          <div className="p-10 rounded-3xl bg-[#0f172a] border border-[#1e2d4a] text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#16223e] text-slate-400 flex items-center justify-center mx-auto border border-[#24375b]">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">No Active Message Threads Yet</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              Message threads automatically unlock when a project creator marks your application as <span className="font-semibold text-amber-300">Shortlisted</span> or <span className="font-semibold text-emerald-300">Accepted</span>.
            </p>
            <div className="pt-2 flex justify-center gap-3">
              <Link
                href="/"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white transition-all shadow-md shadow-blue-600/30"
              >
                Explore Open Opportunities
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {threads.map((app) => {
              const isCreator = app.project?.creator_id === user.id;
              const otherParty = isCreator ? app.applicant?.full_name : app.project?.creator?.full_name;
              return (
                <div
                  key={app.id}
                  onClick={() => {
                    setSelectedApp(app);
                    setIsDrawerOpen(true);
                  }}
                  className="p-5 rounded-2xl bg-[#0f172a] hover:bg-[#131f38] border border-[#1e2d4a] hover:border-sky-500/50 shadow-md transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#16223e] border border-[#253966] text-sky-400 flex items-center justify-center shrink-0 font-bold group-hover:scale-105 transition-transform">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-white text-sm group-hover:text-sky-300 transition-colors">
                          {app.role?.role_title || 'Project Role'}
                        </h4>
                        <span className="text-xs text-slate-500">·</span>
                        <span className="text-xs text-slate-400 font-medium">
                          {app.project?.title || 'Project'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                        <span>{isCreator ? `Applicant: ${otherParty || 'Candidate'}` : `Project Lead: ${otherParty || 'Creator'}`}</span>
                        {app.project?.university?.short_name && (
                          <>
                            <span>·</span>
                            <span className="text-slate-500">{app.project.university.short_name}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <StatusBadge status={app.status} />
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedApp(app);
                        setIsDrawerOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#16223e] group-hover:bg-blue-600 text-slate-200 group-hover:text-white text-xs font-semibold border border-[#253966] group-hover:border-transparent transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Open Chat</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <ApplicationMessageDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedApp(null);
        }}
        application={selectedApp}
      />
    </div>
  );
}
