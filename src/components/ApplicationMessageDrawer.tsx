'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ApplicationWithDetails, ApplicationMessage } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { useToast } from '@/components/ui/ToastProvider';
import { StatusBadge } from './ui/StatusBadge';
import {
  X,
  Send,
  MessageSquare,
  ShieldCheck,
  User,
  AlertCircle,
} from 'lucide-react';

interface ApplicationMessageDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  application: ApplicationWithDetails | null;
}

const MESSAGE_CLOCK = Date.now();

function dayKey(value: string | number) {
  const date = new Date(value);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function formatMessageDay(value: string) {
  const date = new Date(value);
  const now = new Date(MESSAGE_CLOCK);
  if (dayKey(value) === dayKey(MESSAGE_CLOCK)) return 'Today';
  const yesterday = new Date(MESSAGE_CLOCK);
  yesterday.setDate(yesterday.getDate() - 1);
  if (dayKey(value) === dayKey(yesterday.getTime())) return 'Yesterday';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' as const } : {}),
  });
}

export function ApplicationMessageDrawer({
  isOpen,
  onClose,
  application,
}: ApplicationMessageDrawerProps) {
  const { user } = useAuth();
  const { notify } = useToast();
  const [messages, setMessages] = useState<ApplicationMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const threadRef = useRef<HTMLDivElement>(null);
  const pinnedRef = useRef(true);
  const lastMessageIdRef = useRef<string | null>(null);
  const lastCountRef = useRef(0);
  const { reduced } = useMotionPreference();

  const loadMessages = useCallback(async () => {
    if (!application) return;
    try {
      const data = await dataService.getApplicationMessages(application.id);
      setMessages(data);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load messages.');
    }
  }, [application]);

  useEffect(() => {
    if (isOpen && application) {
      loadMessages();
      const interval = setInterval(loadMessages, 5000);
      return () => clearInterval(interval);
    }
  }, [isOpen, application, loadMessages]);

  useEffect(() => {
    pinnedRef.current = true;
    lastCountRef.current = 0;
    lastMessageIdRef.current = null;
    setMessages([]);
  }, [application?.id]);

  useEffect(() => {
    const container = threadRef.current;
    if (!container) return;
    const lastId = messages[messages.length - 1]?.id ?? null;
    const hasNewMessage =
      messages.length > lastCountRef.current ||
      (lastId !== null && lastId !== lastMessageIdRef.current);
    if (hasNewMessage && (pinnedRef.current || lastCountRef.current === 0)) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: reduced ? 'auto' : 'smooth',
      });
    }
    lastCountRef.current = messages.length;
    lastMessageIdRef.current = lastId;
  }, [messages, reduced]);

  const handleThreadScroll = () => {
    const container = threadRef.current;
    if (!container) return;
    pinnedRef.current =
      container.scrollHeight - container.scrollTop - container.clientHeight < 80;
  };

  if (!isOpen || !application) return null;

  const isCreator = user?.id === application.project?.creator_id;
  const otherParty = isCreator ? application.applicant : application.project?.creator;

  const isThreadAllowed =
    application.status === 'Shortlisted' || application.status === 'Accepted';

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !inputText.trim()) return;

    try {
      setIsSending(true);
      setError(null);
      const newMsg = await dataService.sendApplicationMessage(
        application.id,
        user.id,
        inputText.trim()
      );
      setMessages((prev) => [...prev, newMsg]);
      setInputText('');
    } catch (err: any) {
      const message = err?.message || 'Failed to send message.';
      setError(message);
      notify({ title: 'Message not sent', description: message, tone: 'error' });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end animate-fadeIn">
      <div className="w-full max-w-lg bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] flex flex-col h-full shadow-2xl animate-slideLeft text-slate-100">
        {/* Drawer Header */}
        <div className="p-5 bg-[var(--bg-inset)] border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--sf-action)] text-white font-semibold flex items-center justify-center text-sm">
              {otherParty?.full_name?.charAt(0) || <User className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-[var(--text-primary)] text-sm">
                  {otherParty?.full_name || 'Team Member'}
                </h3>
                <StatusBadge status={application.status} size="sm" />
              </div>
              <p className="text-xs text-slate-400 truncate max-w-xs">
                {application.role?.role_title} • {application.project?.title}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Privacy Callout */}
        <div className="px-5 py-2.5 bg-blue-950/30 border-b border-blue-900/40 text-[11px] text-sky-300 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
          <span>
            Direct privacy-safe messaging active between team creator and applicant.
          </span>
        </div>

        {/* Thread Messages */}
        <div
          ref={threadRef}
          onScroll={handleThreadScroll}
          data-lenis-prevent
          className="flex-1 overflow-y-auto p-5 space-y-4"
        >
          {/* Initial Pitch Context Card */}
          <div className="p-4 rounded-2xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
              <span className="flex items-center gap-1.5 text-sky-400">
                <MessageSquare className="w-3.5 h-3.5" />
                Original Application Pitch:
              </span>
              <span>{new Date(application.created_at).toLocaleDateString()}</span>
            </div>
            <p className="text-xs text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
              &ldquo;{application.message}&rdquo;
            </p>
          </div>

          {loadError && (
            <div role="alert" className="rounded-2xl border border-amber-700/50 bg-amber-950/35 p-4 text-xs text-amber-200">
              <p className="font-bold text-amber-100">Messages are not available yet.</p>
              <p className="mt-1 leading-relaxed">{loadError}</p>
            </div>
          )}

          {!isThreadAllowed ? (
            <div className="p-6 rounded-2xl bg-amber-950/30 border border-amber-800/50 text-amber-300 text-xs text-center space-y-2">
              <AlertCircle className="w-6 h-6 mx-auto text-amber-400" />
              <p className="font-bold">Messaging Unlocks Once Shortlisted or Accepted</p>
              <p className="text-slate-400 text-[11px]">
                To protect student privacy and avoid spam, direct message threads activate once the project leader moves this application to Shortlisted or Accepted.
              </p>
            </div>
          ) : messages.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 space-y-2">
              <MessageSquare className="w-8 h-8 mx-auto text-slate-600" />
              <p className="font-semibold text-slate-300">No messages in this thread yet.</p>
              <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                Say hello, introduce meeting times, or share repository & design links directly.
              </p>
            </div>
          ) : (
            messages.map((msg, index) => {
              const isMine = msg.sender_id === user?.id;
              const showDate =
                index === 0 ||
                dayKey(messages[index - 1].created_at) !== dayKey(msg.created_at);
              return (
                <React.Fragment key={msg.id}>
                  {showDate && (
                    <div className="flex items-center gap-3 py-1" aria-label={`Messages from ${formatMessageDay(msg.created_at)}`}>
                      <span className="h-px flex-1 bg-[var(--border-subtle)]" aria-hidden="true" />
                      <span className="text-[11px] font-medium text-[var(--text-muted)]">
                        {formatMessageDay(msg.created_at)}
                      </span>
                      <span className="h-px flex-1 bg-[var(--border-subtle)]" aria-hidden="true" />
                    </div>
                  )}
                  <div
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div className="text-[10px] text-slate-400 mb-1 px-1">
                      {isMine ? 'You' : msg.sender?.full_name || otherParty?.full_name || 'Member'} •{' '}
                      {new Date(msg.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs font-medium leading-relaxed shadow-sm ${
                        isMine
                          ? 'bg-blue-600 text-white rounded-tr-xs'
                          : 'bg-[var(--bg-elevated)] text-slate-200 border border-[var(--border-strong)] rounded-tl-xs'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>
                </React.Fragment>
              );
            })
          )}
        </div>

        {/* Message Input Footer */}
        {isThreadAllowed && (
          <form
            onSubmit={handleSendMessage}
            className="p-4 bg-[var(--bg-inset)] border-t border-[var(--border-subtle)] space-y-2"
          >
            {error && (
              <div className="text-[11px] text-rose-300 bg-rose-950/60 p-2 rounded-lg border border-rose-800">
                {error}
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={`Message ${otherParty?.full_name?.split(' ')[0] || 'team mate'}...`}
                className="flex-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
              />
              <button
                type="submit"
                disabled={isSending || !inputText.trim()}
                className="sf-btn-primary p-2.5 rounded-xl text-white disabled:opacity-50 transition-colors cursor-pointer"
                title="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <div className="text-[10px] text-slate-500 px-1">
              Press Enter to send. Keep discussions collegiate and aligned with campus project goals.
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
