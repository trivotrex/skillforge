'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { dataService } from '@/lib/supabaseClient';
import { ApplicationWithDetails } from '@/types/database';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApplicationMessageDrawer } from '@/components/ApplicationMessageDrawer';
import { AuthTeaserGate } from '@/components/ui/AuthTeaserGate';
import { DashboardListSkeleton } from '@/components/ui/skeletons';
import { ScrollReveal } from '@/components/ScrollReveal';
import {
  MessageSquare,
  ShieldCheck,
  ChevronLeft,
  Lock,
  ArrowRight,
  Phone,
} from 'lucide-react';

export default function MessagesPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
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
      <div className="flex-1 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
        <div className="container mx-auto px-4 max-w-4xl py-12 space-y-6">
          <div className="h-8 w-40 animate-pulse rounded-lg bg-[var(--bg-elevated)]" />
          <DashboardListSkeleton rows={4} />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthTeaserGate
        title="One private thread per application"
        subtitle="Messaging opens only between a project lead and a candidate they have shortlisted or accepted — no inbox spam, no exposed phone numbers."
        preview="messages"
        secondaryHref="/"
        secondaryLabel="Explore Open Projects"
        benefits={[
          { icon: Lock, title: 'Unlocks on Shortlist or Accept', body: 'Threads stay sealed until a lead makes a decision, so nothing arrives unsolicited.' },
          { icon: Phone, title: '1-click WhatsApp handoff', body: 'Once shortlisted or accepted, coordinate over WhatsApp without ever exposing a number publicly.' },
          { icon: ShieldCheck, title: 'Zero cold spam', body: 'Only people already in the application get a thread with you.' },
        ]}
      />
    );
  }

  return (
    <div className="flex-1 pb-16 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
      <div className="container mx-auto px-4 max-w-4xl py-10 space-y-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--sf-action)] transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        <ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              Messages
            </h1>
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-1.5 rounded-lg shrink-0">
              <Lock className="w-3.5 h-3.5 text-[var(--sf-emerald-soft)]" />
              <span>End-to-End Encrypted (AES-256-GCM)</span>
            </div>
          </div>
        </ScrollReveal>

        {isLoading ? (
          <DashboardListSkeleton rows={4} />
        ) : threads.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-muted)] flex items-center justify-center mx-auto border border-[var(--border-subtle)]">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">No Active Message Threads Yet</h3>
            <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
              Message threads unlock automatically when a project lead marks your application as <span className="font-semibold text-[var(--sf-gold)]">Shortlisted</span> or <span className="font-semibold text-[var(--sf-emerald-soft)]">Accepted</span>.
            </p>
            <div className="pt-2 flex justify-center">
              <Link
                href="/opportunities"
                className="sf-btn-primary h-10 text-xs"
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
                  className="p-5 rounded-2xl bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--sf-action)] flex items-center justify-center shrink-0">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-[var(--text-primary)] text-sm group-hover:text-[var(--sf-action)] transition-colors">
                          {app.role?.role_title || 'Project Role'}
                        </h4>
                        <span className="text-xs text-[var(--text-muted)]">·</span>
                        <span className="text-xs text-[var(--text-secondary)] font-medium">
                          {app.project?.title || 'Project'}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-1 flex items-center gap-2">
                        <span>{otherParty || (isCreator ? 'Candidate' : 'Project Lead')}</span>
                        {app.project?.university?.short_name && (
                          <>
                            <span className="text-[var(--text-muted)]">·</span>
                            <span className="text-[var(--text-muted)]">{app.project.university.short_name}</span>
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
                      className="sf-btn-secondary h-9 rounded-lg pl-3.5 pr-2.5 text-xs"
                    >
                      <span>Open Chat</span>
                      <ArrowRight className="w-4 h-4 translate-x-[0.5px]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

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
