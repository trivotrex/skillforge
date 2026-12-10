'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { chatClient } from '@/lib/chatClient';
import { ConversationThreadSummary } from '@/types/database';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ChatThreadView } from '@/components/chat/ChatThreadView';
import { AuthTeaserGate } from '@/components/ui/AuthTeaserGate';
import { DashboardListSkeleton } from '@/components/ui/skeletons';
import {
  MessageSquare,
  ShieldCheck,
  ChevronLeft,
  Lock,
  Phone,
  Search,
  Ban,
  FolderKanban,
  RefreshCw,
} from 'lucide-react';

type InboxFilter = 'all' | 'unread' | 'by_project';

function formatRelativeTime(value?: string | null): string {
  if (!value) return '';
  const diffMs = Date.now() - new Date(value).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function MessagesPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [threads, setThreads] = useState<ConversationThreadSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<InboxFilter>('all');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');

  const loadThreads = useCallback(
    async (silent = false) => {
      if (isAuthLoading) return;
      if (!user) {
        setThreads([]);
        setIsLoading(false);
        return;
      }

      try {
        if (!silent) setIsLoading(true);
        setLoadError(null);
        const list = await chatClient.listConversations();
        setThreads(list);
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Failed to load conversations.');
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [user, isAuthLoading]
  );

  useEffect(() => {
    void loadThreads(false);
  }, [loadThreads]);

  const handleThreadUpdated = useCallback(
    (partial: Partial<ConversationThreadSummary> & { id: string }) => {
      setThreads((prev) => {
        const updated = prev.map((item) =>
          item.id === partial.id ? { ...item, ...partial } : item
        );
        return updated.sort((a, b) => {
          const aTime = new Date(a.last_message_at || a.updated_at || a.created_at).getTime();
          const bTime = new Date(b.last_message_at || b.updated_at || b.created_at).getTime();
          return bTime - aTime;
        });
      });
    },
    []
  );

  const projectOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of threads) {
      if (t.project?.id && t.project?.title) {
        map.set(t.project.id, t.project.title);
      }
    }
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
  }, [threads]);

  const totalUnread = useMemo(
    () => threads.reduce((sum, t) => sum + (t.unread_count || 0), 0),
    [threads]
  );

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return threads.filter((t) => {
      if (activeFilter === 'unread' && (t.unread_count || 0) <= 0) {
        return false;
      }
      if (
        activeFilter === 'by_project' &&
        selectedProjectId !== 'all' &&
        t.project?.id !== selectedProjectId
      ) {
        return false;
      }
      if (!q) return true;
      const haystacks = [
        t.other_participant?.full_name || '',
        t.project?.title || '',
        t.role?.role_title || '',
        t.last_message_preview || '',
      ];
      return haystacks.some((field) => field.toLowerCase().includes(q));
    });
  }, [threads, searchQuery, activeFilter, selectedProjectId]);

  const selectedThread = useMemo(
    () => threads.find((t) => t.id === selectedId) ?? null,
    [threads, selectedId]
  );

  if (isAuthLoading) {
    return (
      <div className="flex-1 bg-[var(--bg-canvas)] min-h-[100dvh] text-[var(--text-primary)]">
        <div className="container mx-auto px-4 max-w-6xl py-10 space-y-6">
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
        subtitle="Messaging opens only between a project lead and a candidate they have shortlisted, interviewed, or accepted — protected by strict participant access controls."
        preview="messages"
        secondaryHref="/"
        secondaryLabel="Explore Open Projects"
        benefits={[
          {
            icon: Lock,
            title: 'Participant-Only Access',
            body: 'Row-level security and server guards ensure only active participants can read messages or private attachments.',
          },
          {
            icon: Phone,
            title: 'Recruitment-Ready Context',
            body: 'Track application status updates, share private resumes, and coordinate without exposing personal contact details.',
          },
          {
            icon: ShieldCheck,
            title: 'Built-in Trust & Safety',
            body: 'Report suspicious activity or block users in one tap with audited moderation support.',
          },
        ]}
      />
    );
  }

  return (
    <div className="flex flex-col h-[calc(100dvh-4rem)] bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden">
      <div className="flex-1 min-h-0 max-w-7xl w-full mx-auto flex border-x border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        {/* Left Pane: Inbox List */}
        <aside
          className={`w-full md:w-80 lg:w-96 shrink-0 border-r border-[var(--border-subtle)] flex flex-col min-h-0 bg-[var(--bg-surface)] ${
            selectedThread ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Inbox Header */}
          <div className="shrink-0 p-4 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  aria-label="Back to dashboard"
                  className="p-1.5 -ml-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Link>
                <h1 className="text-lg font-bold text-[var(--text-primary)]">Messages</h1>
                {totalUnread > 0 && (
                  <span className="px-1.5 py-0.5 rounded-[4px] font-mono text-[11px] font-semibold tabular-nums bg-[var(--sf-action)] text-white">
                    {totalUnread}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => void loadThreads(false)}
                title="Refresh inbox"
                aria-label="Refresh inbox"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search person, project, or message..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40"
              />
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'unread', label: `Unread${totalUnread > 0 ? ` (${totalUnread})` : ''}` },
                  { id: 'by_project', label: 'By Project' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    activeFilter === tab.id
                      ? 'bg-[var(--sf-action)] text-white border-[var(--sf-action)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Project Filter Selector */}
            {activeFilter === 'by_project' && projectOptions.length > 0 && (
              <div className="flex items-center gap-1 overflow-x-auto border-b border-[var(--border-subtle)] pb-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedProjectId('all')}
                  className={`relative shrink-0 px-2 py-1.5 text-[11px] transition-colors cursor-pointer ${
                    selectedProjectId === 'all'
                      ? 'font-semibold text-[var(--text-primary)] after:absolute after:inset-x-1 after:bottom-0 after:h-[2px] after:bg-[var(--sf-action)]'
                      : 'font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  All projects
                </button>
                {projectOptions.map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => setSelectedProjectId(proj.id)}
                    className={`relative shrink-0 inline-flex items-center gap-1 px-2 py-1.5 text-[11px] transition-colors cursor-pointer max-w-[160px] ${
                      selectedProjectId === proj.id
                        ? 'font-semibold text-[var(--text-primary)] after:absolute after:inset-x-1 after:bottom-0 after:h-[2px] after:bg-[var(--sf-action)]'
                        : 'font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <FolderKanban className="w-3 h-3 shrink-0" />
                    <span className="truncate">{proj.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Thread List */}
          <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)]" data-lenis-prevent>
            {isLoading ? (
              <div className="p-4">
                <DashboardListSkeleton rows={4} />
              </div>
            ) : loadError ? (
              <div className="p-5 text-center space-y-2">
                <p className="text-xs font-semibold text-rose-300">{loadError}</p>
                <button
                  type="button"
                  onClick={() => void loadThreads(false)}
                  className="sf-btn-secondary h-8 px-3 text-xs rounded-lg"
                >
                  Retry
                </button>
              </div>
            ) : filteredThreads.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <div className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] flex items-center justify-center mx-auto">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  {threads.length === 0 ? 'No Active Threads Yet' : 'No matching conversations'}
                </p>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  {threads.length === 0
                    ? 'Threads unlock automatically when a project lead shortlists, interviews, or accepts an application.'
                    : 'Try adjusting your search or filter tab.'}
                </p>
                {threads.length === 0 && (
                  <Link href="/opportunities" className="sf-btn-primary h-9 px-4 text-xs inline-flex">
                    Explore Opportunities
                  </Link>
                )}
              </div>
            ) : (
              filteredThreads.map((t) => {
                const isSelected = t.id === selectedId;
                const otherName =
                  t.other_participant?.full_name || (t.is_owner ? 'Candidate' : 'Project Lead');
                const preview =
                  t.last_message_preview ||
                  t.application?.message ||
                  'No messages yet — tap to start chatting';

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={`w-full text-left p-3.5 transition-colors cursor-pointer flex items-start gap-3 ${
                      isSelected
                        ? 'bg-[var(--bg-elevated)]'
                        : 'hover:bg-[var(--bg-inset)]'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <div className="w-10 h-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--sf-action)] font-bold text-sm flex items-center justify-center">
                        {otherName.charAt(0).toUpperCase()}
                      </div>
                      {t.unread_count > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-[4px] bg-[var(--sf-action)] text-white font-mono text-[10px] font-bold tabular-nums flex items-center justify-center shadow">
                          {t.unread_count > 99 ? '99+' : t.unread_count}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs truncate ${
                            t.unread_count > 0
                              ? 'font-bold text-[var(--text-primary)]'
                              : 'font-semibold text-[var(--text-primary)]'
                          }`}
                        >
                          {otherName}
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)] shrink-0">
                          {formatRelativeTime(t.last_message_at || t.updated_at)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                        <span className="truncate font-medium">
                          {t.role?.role_title || 'Role'} · {t.project?.title || 'Project'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`text-[11px] truncate ${
                            t.unread_count > 0
                              ? 'text-[var(--text-primary)] font-medium'
                              : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {t.is_blocked ? 'Blocked conversation' : preview}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          {t.is_blocked && <Ban className="w-3 h-3 text-rose-400" />}
                          {t.application?.status && (
                            <StatusBadge status={t.application.status} size="sm" showDot={false} />
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Security Footer */}
          <div className="shrink-0 px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-inset)] flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--sf-emerald-soft)] shrink-0" />
            <span className="truncate">TLS + Encryption at Rest · Participant-Only Access</span>
          </div>
        </aside>

        {/* Right Pane: Active Chat Thread */}
        <main
          className={`flex-1 min-w-0 min-h-0 flex flex-col bg-[var(--bg-surface)] ${
            selectedThread ? 'flex' : 'hidden md:flex'
          }`}
        >
          {selectedThread ? (
            <ChatThreadView
              key={selectedThread.id}
              thread={selectedThread}
              onBack={() => setSelectedId(null)}
              onThreadUpdated={handleThreadUpdated}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--sf-action)] flex items-center justify-center">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Select a recruitment thread
              </h2>
              <p className="text-xs text-[var(--text-muted)] max-w-sm leading-relaxed">
                Choose a conversation from your inbox to message candidates or project leads,
                share private resumes and briefs, or update application status directly in-thread.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
