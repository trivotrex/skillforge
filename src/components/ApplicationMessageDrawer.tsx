'use client';

import React, { useState, useEffect } from 'react';
import { ApplicationWithDetails, ConversationThreadSummary } from '@/types/database';
import { chatClient } from '@/lib/chatClient';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { ChatThreadView } from '@/components/chat/ChatThreadView';
import { X, AlertCircle, Loader2 } from 'lucide-react';

interface ApplicationMessageDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  application: ApplicationWithDetails | null;
}

export function ApplicationMessageDrawer({
  isOpen,
  onClose,
  application,
}: ApplicationMessageDrawerProps) {
  const { user } = useAuth();
  const { isId } = useLanguage();
  const [thread, setThread] = useState<ConversationThreadSummary | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isThreadAllowed = Boolean(
    application &&
      (application.status === 'Shortlisted' ||
        application.status === 'Interviewing' ||
        application.status === 'Accepted')
  );

  useEffect(() => {
    if (!isOpen || !application || !user || !isThreadAllowed) {
      setThread(null);
      setError(null);
      return;
    }

    let active = true;
    setIsInitializing(true);
    setError(null);

    (async () => {
      try {
        const { conversationId } = await chatClient.ensureConversation(application.id);
        if (!active) return;

        const isOwner = application.project?.creator_id === user.id;
        const otherParty = isOwner ? application.applicant : application.project?.creator;

        const summary: ConversationThreadSummary = {
          id: conversationId,
          application_id: application.id,
          project_id: application.project?.id ?? null,
          role_id: application.role_id ?? null,
          last_message_at: application.updated_at || application.created_at,
          last_message_preview: null,
          created_at: application.created_at,
          updated_at: application.updated_at || application.created_at,
          unread_count: 0,
          my_last_read_at: null,
          other_last_read_at: null,
          is_owner: isOwner,
          is_blocked: false,
          blocked_by_me: false,
          other_participant: otherParty
            ? {
                id: otherParty.id,
                full_name: otherParty.full_name,
                avatar_url: otherParty.avatar_url,
                major: otherParty.major,
                whatsapp_number: otherParty.whatsapp_number,
                college_email: otherParty.college_email,
              }
            : null,
          project: application.project
            ? {
                id: application.project.id,
                title: application.project.title,
                creator_id: application.project.creator_id,
                status: application.project.status,
                university_id: application.project.university_id,
                university: application.project.university
                  ? {
                      id: application.project.university.id,
                      name: application.project.university.name,
                      short_name: application.project.university.short_name,
                    }
                  : null,
              }
            : null,
          role: application.role
            ? {
                id: application.role.id,
                role_title: application.role.role_title,
                status: application.role.status,
              }
            : null,
          application: {
            id: application.id,
            applicant_id: application.applicant_id,
            status: application.status,
            message: application.message,
            created_at: application.created_at,
            updated_at: application.updated_at,
          },
        };

        setThread(summary);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : isId
              ? 'Gagal membuka utas pesan.'
              : 'Could not open message thread.'
        );
      } finally {
        if (active) setIsInitializing(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [isId, isOpen, application, user, isThreadAllowed]);

  if (!isOpen || !application) return null;

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[130] overflow-hidden bg-black/62 backdrop-blur-xs flex justify-end animate-fadeIn"
        data-lenis-prevent
      >
        <div className="w-full max-w-lg bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] flex flex-col h-[100dvh] shadow-2xl animate-slideLeft text-[var(--text-primary)]">
          {!isThreadAllowed ? (
            <div className="flex flex-col h-full">
              <div className="p-4 bg-[var(--bg-inset)] border-b border-[var(--border-subtle)] flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {isId ? 'Utas Lamaran' : 'Application Thread'}
                </h3>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={isId ? 'Tutup laci' : 'Close drawer'}
                  className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 flex items-center justify-center p-6">
                <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-[var(--sf-gold)] text-xs text-center space-y-2 max-w-sm">
                  <AlertCircle className="w-6 h-6 mx-auto" />
                  <p className="font-bold">
                    {isId ? 'Pesan Terbuka Setelah Terpilih atau Diterima' : 'Messaging Unlocks Once Shortlisted or Accepted'}
                  </p>
                  <p className="text-[var(--text-secondary)] text-xs">
                    {isId
                      ? 'Untuk melindungi privasi mahasiswa dan mencegah spam, utas privat aktif setelah pemimpin proyek memindahkan lamaran ke Terpilih, Wawancara, atau Diterima.'
                      : 'To protect student privacy and prevent spam, private threads activate once the project lead moves this application to Shortlisted, Interviewing, or Accepted.'}
                  </p>
                </div>
              </div>
            </div>
          ) : isInitializing ? (
            <div className="flex flex-col h-full">
              <div className="p-4 bg-[var(--bg-inset)] border-b border-[var(--border-subtle)] flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {isId ? 'Membuka Utas...' : 'Opening Thread...'}
                </h3>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={isId ? 'Tutup laci' : 'Close drawer'}
                  className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 flex flex-col items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
                <Loader2 className="w-5 h-5 animate-spin text-[var(--sf-action)]" />
                <span>{isId ? 'Memverifikasi izin utas...' : 'Verifying thread permissions...'}</span>
              </div>
            </div>
          ) : error || !thread ? (
            <div className="flex flex-col h-full">
              <div className="p-4 bg-[var(--bg-inset)] border-b border-[var(--border-subtle)] flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {isId ? 'Utas Lamaran' : 'Application Thread'}
                </h3>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={isId ? 'Tutup laci' : 'Close drawer'}
                  className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 flex items-center justify-center p-6">
                <div className="p-5 rounded-2xl bg-rose-950/35 border border-rose-800/60 text-[var(--sf-maroon)] text-xs text-center space-y-2 max-w-sm">
                  <AlertCircle className="w-6 h-6 mx-auto" />
                  <p className="font-bold">{isId ? 'Tidak dapat membuka utas' : 'Unable to open thread'}</p>
                  <p className="text-[var(--sf-maroon)]/80">{error || (isId ? 'Percakapan tidak tersedia.' : 'Conversation unavailable.')}</p>
                </div>
              </div>
            </div>
          ) : (
            <ChatThreadView
              thread={thread}
              onClose={onClose}
              onThreadUpdated={(partial) =>
                setThread((prev) => (prev ? { ...prev, ...partial } : prev))
              }
            />
          )}
        </div>
      </div>
    </ModalPortal>
  );
}
