'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useLanguage, type AppLanguage } from '@/context/LanguageContext';
import { getLocaleTag } from '@/lib/i18n';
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

function formatRelativeTime(value: string | null | undefined, language: AppLanguage): string {
  const isId = language === 'id';
  if (!value) return '';
  const diffMs = Date.now() - new Date(value).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return isId ? 'Baru' : 'Now';
  if (mins < 60) return isId ? `${mins}m` : `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return isId ? `${hours}j` : `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return isId ? `${days}h` : `${days}d`;
  return new Date(value).toLocaleDateString(getLocaleTag(language), { month: 'short', day: 'numeric' });
}

export default function MessagesPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const { language, isId } = useLanguage();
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
        setLoadError(
          err instanceof Error
            ? err.message
            : isId
              ? 'Gagal memuat percakapan.'
              : 'Failed to load conversations.'
        );
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [user, isAuthLoading, isId]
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
        title={isId ? 'Satu utas privat per lamaran' : 'One private thread per application'}
        subtitle={
          isId
            ? 'Pesan terbuka hanya antara pemimpin proyek dan kandidat yang telah dipilih, diwawancarai, atau diterima — dilindungi kontrol akses peserta yang ketat.'
            : 'Messaging opens only between a project lead and a candidate they have shortlisted, interviewed, or accepted — protected by strict participant access controls.'
        }
        preview="messages"
        secondaryHref="/"
        secondaryLabel={isId ? 'Jelajahi Proyek Terbuka' : 'Explore Open Projects'}
        benefits={
          isId
            ? [
                {
                  icon: Lock,
                  title: 'Akses Khusus Peserta',
                  body: 'Keamanan tingkat baris dan penjaga server memastikan hanya peserta aktif yang dapat membaca pesan atau lampiran pribadi.',
                },
                {
                  icon: Phone,
                  title: 'Konteks Rekrutmen Siap Pakai',
                  body: 'Pantau pembaruan status lamaran, bagikan CV secara privat, dan berkoordinasi tanpa mengekspos kontak pribadi.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Keamanan & Kepercayaan Terpadu',
                  body: 'Laporkan aktivitas mencurigakan atau blokir pengguna dalam satu ketukan dengan dukungan moderasi teraudit.',
                },
              ]
            : [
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
              ]
        }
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
                  aria-label={isId ? 'Kembali ke dasbor' : 'Back to dashboard'}
                  className="p-1.5 -ml-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Link>
                <h1 className="text-lg font-bold text-[var(--text-primary)]">
                  {isId ? 'Pesan' : 'Messages'}
                </h1>
                {totalUnread > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[var(--sf-action-bg)] text-[var(--sf-foreground)]">
                    {totalUnread}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => void loadThreads(false)}
                title={isId ? 'Muat ulang kotak masuk' : 'Refresh inbox'}
                aria-label={isId ? 'Muat ulang kotak masuk' : 'Refresh inbox'}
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
                placeholder={isId ? 'Cari orang, proyek, atau pesan...' : 'Search person, project, or message...'}
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40"
              />
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'all', label: isId ? 'Semua' : 'All' },
                  {
                    id: 'unread',
                    label: isId
                      ? `Belum dibaca${totalUnread > 0 ? ` (${totalUnread})` : ''}`
                      : `Unread${totalUnread > 0 ? ` (${totalUnread})` : ''}`,
                  },
                  { id: 'by_project', label: isId ? 'Per Proyek' : 'By Project' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    activeFilter === tab.id
                      ? 'bg-[var(--sf-action-bg)] text-[var(--sf-foreground)] border-[var(--sf-action)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Project Filter Selector */}
            {activeFilter === 'by_project' && projectOptions.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedProjectId('all')}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-medium border cursor-pointer ${
                    selectedProjectId === 'all'
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]'
                      : 'bg-transparent text-[var(--text-muted)] border-[var(--border-subtle)]'
                  }`}
                >
                  {isId ? 'Semua proyek' : 'All projects'}
                </button>
                {projectOptions.map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => setSelectedProjectId(proj.id)}
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border cursor-pointer max-w-[160px] ${
                      selectedProjectId === proj.id
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]'
                        : 'bg-transparent text-[var(--text-muted)] border-[var(--border-subtle)]'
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
                <p className="text-xs font-semibold text-[var(--sf-maroon)]">{loadError}</p>
                <button
                  type="button"
                  onClick={() => void loadThreads(false)}
                  className="sf-btn-secondary h-8 px-3 text-xs rounded-lg"
                >
                  {isId ? 'Coba lagi' : 'Retry'}
                </button>
              </div>
            ) : filteredThreads.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <div className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] flex items-center justify-center mx-auto">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  {threads.length === 0
                    ? isId
                      ? 'Belum Ada Utas Aktif'
                      : 'No Active Threads Yet'
                    : isId
                      ? 'Tidak ada percakapan yang cocok'
                      : 'No matching conversations'}
                </p>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  {threads.length === 0
                    ? isId
                      ? 'Utas otomatis terbuka saat pemimpin proyek menandai lamaran sebagai Terpilih, Wawancara, atau Diterima.'
                      : 'Threads unlock automatically when a project lead shortlists, interviews, or accepts an application.'
                    : isId
                      ? 'Coba sesuaikan pencarian atau tab filtermu.'
                      : 'Try adjusting your search or filter tab.'}
                </p>
                {threads.length === 0 ? (
                  <Link href="/opportunities" className="sf-btn-primary h-9 px-4 text-xs inline-flex">
                    {isId ? 'Jelajahi Peluang' : 'Explore Opportunities'}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="sf-btn-secondary h-9 px-4 text-xs inline-flex"
                  >
                    {isId ? 'Hapus pencarian' : 'Clear search'}
                  </button>
                )}
              </div>
            ) : (
              filteredThreads.map((t) => {
                const isSelected = t.id === selectedId;
                const otherName =
                  t.other_participant?.full_name ||
                  (t.is_owner
                    ? isId
                      ? 'Kandidat'
                      : 'Candidate'
                    : isId
                      ? 'Pemimpin Proyek'
                      : 'Project Lead');
                const preview =
                  t.last_message_preview ||
                  t.application?.message ||
                  (isId ? 'Belum ada pesan — ketuk untuk mulai mengobrol' : 'No messages yet — tap to start chatting');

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
                        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--sf-action-bg)] text-[var(--sf-foreground)] text-xs font-bold flex items-center justify-center shadow">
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
                        <span className="text-xs text-[var(--text-muted)] shrink-0">
                          {formatRelativeTime(t.last_message_at || t.updated_at, language)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                        <span className="truncate font-medium">
                          {t.role?.role_title || (isId ? 'Peran' : 'Role')} ·{' '}
                          {t.project?.title || (isId ? 'Proyek' : 'Project')}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`text-xs truncate ${
                            t.unread_count > 0
                              ? 'text-[var(--text-primary)] font-medium'
                              : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {t.is_blocked ? (isId ? 'Percakapan diblokir' : 'Blocked conversation') : preview}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          {t.is_blocked && <Ban className="w-3 h-3 text-[var(--sf-maroon)]" />}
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
          <div className="shrink-0 px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-inset)] flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--sf-emerald-soft)] shrink-0" />
            <span className="truncate">
              {isId
                ? 'TLS + Enkripsi saat Disimpan · Akses Khusus Peserta'
                : 'TLS + Encryption at Rest · Participant-Only Access'}
            </span>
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
                {isId ? 'Pilih utas rekrutmen' : 'Select a recruitment thread'}
              </h2>
              <p className="text-xs text-[var(--text-muted)] max-w-sm leading-relaxed">
                {isId
                  ? 'Pilih percakapan dari kotak masukmu untuk mengirim pesan ke kandidat atau pemimpin proyek, berbagi CV dan brief secara privat, atau memperbarui status lamaran langsung di utas.'
                  : 'Choose a conversation from your inbox to message candidates or project leads, share private resumes and briefs, or update application status directly in-thread.'}
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
