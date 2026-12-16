'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { chatClient, resolveLegacyMessageContent } from '@/lib/chatClient';
import {
  ALLOWED_CHAT_EXTENSIONS_LABEL,
  formatFileSize,
  MAX_CHAT_ATTACHMENT_BYTES,
  parseSafeMessageSegments,
} from '@/lib/chatSecurity';
import { useAuth } from '@/context/AuthContext';
import { useLanguage, type AppLanguage } from '@/context/LanguageContext';
import { useToast } from '@/components/ui/ToastProvider';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getLocaleTag, translateStatus } from '@/lib/i18n';
import { ReportChatModal } from './ReportChatModal';
import type {
  ApplicationStatus,
  ChatAttachmentMeta,
  ChatMessage,
  ConversationThreadSummary,
} from '@/types/database';
import type { E2EEThreadContext } from '@/lib/e2ee';
import {
  Send,
  Paperclip,
  ShieldCheck,
  ShieldAlert,
  Flag,
  Ban,
  Check,
  CheckCheck,
  Clock,
  AlertCircle,
  ArrowDown,
  ChevronLeft,
  FileText,
  Image as ImageIcon,
  Download,
  Loader2,
  X,
  MessageSquare,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';

interface ChatThreadViewProps {
  thread: ConversationThreadSummary;
  onBack?: () => void;
  onClose?: () => void;
  onThreadUpdated?: (partial: Partial<ConversationThreadSummary> & { id: string }) => void;
}

const QUICK_OWNER_STATUSES: ApplicationStatus[] = [
  'Pending',
  'Interviewing',
  'Accepted',
  'Declined',
];

function dayKey(value: string) {
  const date = new Date(value);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function formatMessageDay(value: string, language: AppLanguage) {
  const isId = language === 'id';
  const date = new Date(value);
  const now = new Date();
  if (dayKey(value) === dayKey(now.toISOString())) return isId ? 'Hari ini' : 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (dayKey(value) === dayKey(yesterday.toISOString())) return isId ? 'Kemarin' : 'Yesterday';
  return date.toLocaleDateString(getLocaleTag(language), {
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' as const } : {}),
  });
}

function SafeMessageText({ text }: { text: string }) {
  const segments = useMemo(() => parseSafeMessageSegments(text), [text]);
  return (
    <p className="whitespace-pre-wrap break-words">
      {segments.map((seg, idx) =>
        seg.type === 'link' && seg.href ? (
          <a
            key={idx}
            href={seg.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="underline underline-offset-2 decoration-current/60 hover:decoration-current break-all"
          >
            {seg.value}
          </a>
        ) : (
          <React.Fragment key={idx}>{seg.value}</React.Fragment>
        )
      )}
    </p>
  );
}

export function ChatThreadView({
  thread,
  onBack,
  onClose,
  onThreadUpdated,
}: ChatThreadViewProps) {
  const { user } = useAuth();
  const { language, isId } = useLanguage();
  const { notify } = useToast();
  const { reduced } = useMotionPreference();
  const isIdRef = useRef(isId);
  useEffect(() => {
    isIdRef.current = isId;
  }, [isId]);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoadingInitial, setIsLoadingInitial] = useState(true);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [inputText, setInputText] = useState('');
  const [pendingAttachment, setPendingAttachment] = useState<ChatAttachmentMeta | null>(null);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [otherLastReadAt, setOtherLastReadAt] = useState<string | null>(thread.other_last_read_at);
  const [isBlocked, setIsBlocked] = useState(thread.is_blocked);
  const [blockedByMe, setBlockedByMe] = useState(thread.blocked_by_me);
  const [isTogglingBlock, setIsTogglingBlock] = useState(false);

  const [currentStatus, setCurrentStatus] = useState<ApplicationStatus>(
    thread.application?.status || 'Shortlisted'
  );
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const [otherTyping, setOtherTyping] = useState(false);
  const [newMessagesBelow, setNewMessagesBelow] = useState(0);
  const [safetyDismissed, setSafetyDismissed] = useState(false);
  const [openingAttachmentPath, setOpeningAttachmentPath] = useState<string | null>(null);

  // Report modal state
  const [reportTarget, setReportTarget] = useState<{
    messageId?: string | null;
    messagePreview?: string | null;
  } | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isNearBottomRef = useRef(true);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingSentRef = useRef(0);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Legacy read-only E2EE context (only used to decode pre-migration `sf-e2ee:v1:` rows)
  const applicationId = thread.application_id;
  const applicantId = thread.application?.applicant_id;
  const creatorId = thread.project?.creator_id;
  const legacyContext = useMemo<E2EEThreadContext | null>(() => {
    if (!applicationId || !applicantId || !creatorId) {
      return null;
    }
    return {
      applicationId,
      creatorId,
      applicantId,
    };
  }, [applicationId, applicantId, creatorId]);

  const decodeMessage = useCallback(
    async (msg: ChatMessage): Promise<ChatMessage> => {
      const decoded = await resolveLegacyMessageContent(msg.content, legacyContext);
      if (decoded === msg.content) return msg;
      return { ...msg, content: decoded };
    },
    [legacyContext]
  );

  // Restore safety banner dismissal per conversation
  useEffect(() => {
    setOtherLastReadAt(thread.other_last_read_at);
    setIsBlocked(thread.is_blocked);
    setBlockedByMe(thread.blocked_by_me);
    setCurrentStatus(thread.application?.status || 'Shortlisted');
    if (typeof window !== 'undefined') {
      setSafetyDismissed(
        window.localStorage.getItem(`sf_chat_safety_dismissed:${thread.id}`) === '1'
      );
    }
  }, [
    thread.id,
    thread.other_last_read_at,
    thread.is_blocked,
    thread.blocked_by_me,
    thread.application?.status,
  ]);

  const dismissSafetyBanner = () => {
    setSafetyDismissed(true);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(`sf_chat_safety_dismissed:${thread.id}`, '1');
    }
  };

  const scrollToBottom = useCallback(
    (smooth = true) => {
      const el = scrollRef.current;
      if (!el) return;
      el.scrollTo({
        top: el.scrollHeight,
        behavior: smooth && !reduced ? 'smooth' : 'auto',
      });
      setNewMessagesBelow(0);
      isNearBottomRef.current = true;
    },
    [reduced]
  );

  const markRead = useCallback(async () => {
    try {
      const res = await chatClient.markAsRead(thread.id);
      onThreadUpdated?.({
        id: thread.id,
        unread_count: 0,
        my_last_read_at: res.lastReadAt,
      });
    } catch {
      // Best-effort read receipt
    }
  }, [thread.id, onThreadUpdated]);

  // Initial message load
  useEffect(() => {
    let active = true;
    setMessages([]);
    setIsLoadingInitial(true);
    setLoadError(null);
    setHasMore(false);
    setNextCursor(null);
    setNewMessagesBelow(0);
    setOtherTyping(false);
    isNearBottomRef.current = true;

    (async () => {
      try {
        const res = await chatClient.getMessages(thread.id, { limit: 30 });
        if (!active) return;
        const decoded = await Promise.all(res.messages.map(decodeMessage));
        if (!active) return;
        setMessages(decoded);
        setHasMore(res.hasMore);
        setNextCursor(res.nextCursor);
        setOtherLastReadAt(res.otherLastReadAt);
        setIsBlocked(res.isBlocked);
        setBlockedByMe(res.blockedByMe);
        setIsLoadingInitial(false);
        requestAnimationFrame(() => scrollToBottom(false));
        void markRead();
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : isIdRef.current
              ? 'Gagal memuat pesan.'
              : 'Could not load messages.'
        );
        setIsLoadingInitial(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [thread.id, decodeMessage, scrollToBottom, markRead]);

  // Cursor-based upward infinite scroll
  const loadOlderMessages = useCallback(async () => {
    if (isLoadingOlder || !hasMore || !nextCursor) return;
    const container = scrollRef.current;
    const prevScrollHeight = container?.scrollHeight ?? 0;
    const prevScrollTop = container?.scrollTop ?? 0;

    setIsLoadingOlder(true);
    try {
      const res = await chatClient.getMessages(thread.id, {
        cursor: nextCursor,
        limit: 30,
      });
      const decoded = await Promise.all(res.messages.map(decodeMessage));
      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => m.id));
        const uniqueOlder = decoded.filter((m) => !existingIds.has(m.id));
        return [...uniqueOlder, ...prev];
      });
      setHasMore(res.hasMore);
      setNextCursor(res.nextCursor);

      // Preserve viewport position when prepending older messages
      requestAnimationFrame(() => {
        if (container) {
          const delta = container.scrollHeight - prevScrollHeight;
          container.scrollTop = prevScrollTop + delta;
        }
      });
    } catch (err) {
      notify({
        title: isIdRef.current ? 'Gagal memuat pesan sebelumnya' : 'Could not load earlier messages',
        description:
          err instanceof Error
            ? err.message
            : isIdRef.current
              ? 'Silakan coba lagi.'
              : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setIsLoadingOlder(false);
    }
  }, [isLoadingOlder, hasMore, nextCursor, thread.id, decodeMessage, notify]);

  // Real-time subscription for new messages, read receipts, and typing indicators
  useEffect(() => {
    const channel = supabase
      .channel(`chat-thread:${thread.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${thread.id}`,
        },
        async (payload) => {
          const incoming = payload.new as ChatMessage;
          const decoded = await decodeMessage(incoming);

          setMessages((prev) => {
            if (prev.some((m) => m.id === decoded.id)) return prev;
            return [...prev, decoded];
          });

          onThreadUpdated?.({
            id: thread.id,
            last_message_at: decoded.created_at,
            last_message_preview:
              decoded.content ||
              (decoded.attachment_name
                ? `${isIdRef.current ? 'Lampiran' : 'Attachment'}: ${decoded.attachment_name}`
                : isIdRef.current
                  ? 'Lampiran'
                  : 'Attachment'),
          });

          if (decoded.sender_id !== user?.id) {
            setOtherTyping(false);
            if (isNearBottomRef.current) {
              requestAnimationFrame(() => scrollToBottom(true));
              void markRead();
            } else {
              setNewMessagesBelow((count) => count + 1);
            }
          } else if (isNearBottomRef.current) {
            requestAnimationFrame(() => scrollToBottom(true));
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'conversation_participants',
          filter: `conversation_id=eq.${thread.id}`,
        },
        (payload) => {
          const row = payload.new as { user_id?: string; last_read_at?: string | null };
          if (row.user_id && row.user_id !== user?.id && row.last_read_at) {
            setOtherLastReadAt(row.last_read_at);
            onThreadUpdated?.({
              id: thread.id,
              other_last_read_at: row.last_read_at,
            });
          }
        }
      )
      .on('broadcast', { event: 'typing' }, (payload) => {
        const senderId = (payload.payload as { userId?: string })?.userId;
        if (senderId && senderId !== user?.id) {
          setOtherTyping(true);
          if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
          typingTimeoutRef.current = setTimeout(() => setOtherTyping(false), 3000);
        }
      })
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [thread.id, user?.id, decodeMessage, scrollToBottom, markRead, onThreadUpdated]);

  const broadcastTyping = () => {
    if (!user || isBlocked || !channelRef.current) return;
    const now = Date.now();
    if (now - lastTypingSentRef.current < 1800) return;
    lastTypingSentRef.current = now;
    void channelRef.current.send({
      type: 'broadcast',
      event: 'typing',
      payload: { userId: user.id },
    });
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;

    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 90;
    isNearBottomRef.current = nearBottom;

    if (nearBottom && newMessagesBelow > 0) {
      setNewMessagesBelow(0);
      void markRead();
    }

    if (el.scrollTop < 72 && hasMore && !isLoadingOlder) {
      void loadOlderMessages();
    }
  };

  const dispatchMessage = async (
    tempId: string,
    text: string,
    attachment: ChatAttachmentMeta | null
  ) => {
    try {
      const saved = await chatClient.sendMessage(thread.id, {
        content: text,
        attachment,
      });

      setMessages((prev) => {
        const withoutDupes = prev.filter((m) => m.id !== saved.id);
        return withoutDupes.map((m) =>
          m.client_temp_id === tempId
            ? { ...saved, delivery_state: 'sent' }
            : m
        );
      });

      onThreadUpdated?.({
        id: thread.id,
        last_message_at: saved.created_at,
        last_message_preview:
          saved.content ||
          (saved.attachment_name
            ? `${isId ? 'Lampiran' : 'Attachment'}: ${saved.attachment_name}`
            : isId
              ? 'Lampiran'
              : 'Attachment'),
        unread_count: 0,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : isId ? 'Gagal mengirim pesan.' : 'Failed to send message.';
      setMessages((prev) =>
        prev.map((m) =>
          m.client_temp_id === tempId
            ? { ...m, delivery_state: 'failed', error_message: message }
            : m
        )
      );
      notify({ title: isId ? 'Pesan gagal dikirim' : 'Message not sent', description: message, tone: 'error' });
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || isBlocked) return;

    const trimmed = inputText.trim();
    const attachmentToSend = pendingAttachment;
    if (!trimmed && !attachmentToSend) return;

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const optimistic: ChatMessage = {
      id: tempId,
      client_temp_id: tempId,
      conversation_id: thread.id,
      application_id: thread.application_id,
      sender_id: user.id,
      message_type: attachmentToSend ? 'attachment' : 'text',
      content: trimmed,
      attachment_path: attachmentToSend?.path ?? null,
      attachment_name: attachmentToSend?.name ?? null,
      attachment_mime: attachmentToSend?.mime ?? null,
      attachment_size: attachmentToSend?.size ?? null,
      created_at: new Date().toISOString(),
      delivery_state: 'sending',
    };

    setMessages((prev) => [...prev, optimistic]);
    setInputText('');
    setPendingAttachment(null);
    requestAnimationFrame(() => scrollToBottom(true));

    await dispatchMessage(tempId, trimmed, attachmentToSend);
  };

  const handleRetryMessage = async (failedMsg: ChatMessage) => {
    if (!failedMsg.client_temp_id) return;
    const tempId = failedMsg.client_temp_id;
    setMessages((prev) =>
      prev.map((m) =>
        m.client_temp_id === tempId
          ? { ...m, delivery_state: 'sending', error_message: undefined }
          : m
      )
    );
    const attachment: ChatAttachmentMeta | null =
      failedMsg.attachment_path && failedMsg.attachment_name && failedMsg.attachment_mime
        ? {
            path: failedMsg.attachment_path,
            name: failedMsg.attachment_name,
            mime: failedMsg.attachment_mime,
            size: failedMsg.attachment_size || 0,
          }
        : null;
    await dispatchMessage(tempId, failedMsg.content, attachment);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_CHAT_ATTACHMENT_BYTES) {
      notify({
        title: isId ? 'File terlalu besar' : 'File too large',
        description: isId
          ? `Ukuran lampiran maksimal 10 MB (${ALLOWED_CHAT_EXTENSIONS_LABEL}).`
          : `Maximum attachment size is 10 MB (${ALLOWED_CHAT_EXTENSIONS_LABEL}).`,
        tone: 'error',
      });
      return;
    }

    setIsUploadingFile(true);
    try {
      const uploaded = await chatClient.uploadAttachment(thread.id, file);
      setPendingAttachment(uploaded);
      notify({
        title: isId ? 'File terlampir' : 'File attached',
        description: isId
          ? `${uploaded.name} siap dikirim secara privat.`
          : `${uploaded.name} is ready to send privately.`,
        tone: 'success',
      });
    } catch (err) {
      notify({
        title: isId ? 'Unggahan gagal' : 'Upload failed',
        description:
          err instanceof Error
            ? err.message
            : isId
              ? 'Gagal mengunggah file.'
              : 'Could not upload file.',
        tone: 'error',
      });
    } finally {
      setIsUploadingFile(false);
    }
  };

  const handleOpenAttachment = async (attachmentPath: string) => {
    setOpeningAttachmentPath(attachmentPath);
    try {
      const { signedUrl } = await chatClient.getSignedAttachmentUrl(thread.id, attachmentPath);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      notify({
        title: isId ? 'Gagal membuka lampiran' : 'Could not open attachment',
        description: err instanceof Error ? err.message : isId ? 'Silakan coba lagi.' : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setOpeningAttachmentPath(null);
    }
  };

  const handleStatusChange = async (nextStatus: ApplicationStatus) => {
    if (isUpdatingStatus || nextStatus === currentStatus) return;
    setIsUpdatingStatus(true);
    try {
      const res = await chatClient.updateApplicationStatus(thread.id, nextStatus);
      setCurrentStatus(res.status);
      if (res.systemMessage) {
        setMessages((prev) =>
          prev.some((m) => m.id === res.systemMessage!.id) ? prev : [...prev, res.systemMessage!]
        );
      }
      onThreadUpdated?.({
        id: thread.id,
        application: thread.application
          ? { ...thread.application, status: res.status }
          : null,
        last_message_at: res.systemMessage?.created_at || new Date().toISOString(),
        last_message_preview:
          res.systemMessage?.content ||
          (isId
            ? `Status diperbarui ke ${translateStatus(res.status, language)}`
            : `Status updated to ${res.status}`),
      });
      notify({
        title: isId ? 'Status diperbarui' : 'Status updated',
        description: isId
          ? `Lamaran dipindahkan ke ${translateStatus(res.status, language)}.`
          : `Application moved to ${res.status}.`,
        tone: 'success',
      });
    } catch (err) {
      notify({
        title: isId ? 'Gagal memperbarui status' : 'Could not update status',
        description: err instanceof Error ? err.message : isId ? 'Silakan coba lagi.' : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleToggleBlock = async () => {
    const targetId = thread.other_participant?.id;
    if (!targetId || isTogglingBlock) return;
    const action = blockedByMe ? 'unblock' : 'block';
    setIsTogglingBlock(true);
    try {
      const res = await chatClient.setUserBlock(targetId, action);
      setBlockedByMe(res.blocked);
      setIsBlocked(res.blocked);
      onThreadUpdated?.({
        id: thread.id,
        is_blocked: res.blocked,
        blocked_by_me: res.blocked,
      });
      notify({
        title: res.blocked
          ? isId
            ? 'Pengguna diblokir'
            : 'User blocked'
          : isId
            ? 'Blokir pengguna dibuka'
            : 'User unblocked',
        description: res.blocked
          ? isId
            ? 'Pengiriman pesan antara kamu dan pengguna ini telah dihentikan.'
            : 'Message delivery between you and this user has been stopped.'
          : isId
            ? 'Kamu kini dapat berkirim pesan lagi.'
            : 'You can now exchange messages again.',
        tone: res.blocked ? 'info' : 'success',
      });
    } catch (err) {
      notify({
        title: isId ? 'Tindakan gagal' : 'Action failed',
        description:
          err instanceof Error
            ? err.message
            : isId
              ? 'Gagal memperbarui status blokir.'
              : 'Could not update block status.',
        tone: 'error',
      });
    } finally {
      setIsTogglingBlock(false);
    }
  };

  const otherName =
    thread.other_participant?.full_name ||
    (thread.is_owner
      ? isId
        ? 'Pelamar'
        : 'Applicant'
      : isId
        ? 'Pemimpin Proyek'
        : 'Project Lead');

  const getDeliveryState = (msg: ChatMessage): 'sending' | 'sent' | 'seen' | 'failed' => {
    if (msg.delivery_state === 'sending' || msg.delivery_state === 'failed') {
      return msg.delivery_state;
    }
    if (
      otherLastReadAt &&
      new Date(otherLastReadAt).getTime() >= new Date(msg.created_at).getTime()
    ) {
      return 'seen';
    }
    return 'sent';
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--bg-surface)] text-[var(--text-primary)]">
      {/* Pinned Project Context Header */}
      <div className="shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label={isId ? 'Kembali ke kotak masuk' : 'Back to inbox'}
                className="p-1.5 -ml-1 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer md:hidden"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <div className="w-9 h-9 rounded-xl bg-[var(--sf-action-bg)] text-[var(--sf-foreground)] font-semibold flex items-center justify-center text-sm shrink-0">
              {otherName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-[var(--text-primary)] truncate">
                  {otherName}
                </h2>
                <StatusBadge status={currentStatus} size="sm" />
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] truncate">
                <span className="font-medium text-[var(--text-secondary)] truncate">
                  {thread.role?.role_title || (isId ? 'Peran Proyek' : 'Project Role')}
                </span>
                <span>·</span>
                {thread.project?.id ? (
                  <Link
                    href={`/projects/${thread.project.id}`}
                    className="inline-flex items-center gap-1 hover:text-[var(--sf-action)] truncate"
                  >
                    <span className="truncate">{thread.project.title}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </Link>
                ) : (
                  <span className="truncate">{thread.project?.title || (isId ? 'Proyek' : 'Project')}</span>
                )}
              </div>
            </div>
          </div>

          {/* Safety & Close Actions */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setReportTarget({ messageId: null, messagePreview: null })}
              title={isId ? 'Laporkan percakapan' : 'Report conversation'}
              aria-label={isId ? 'Laporkan percakapan' : 'Report conversation'}
              className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--sf-maroon)] hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <Flag className="w-4 h-4" />
            </button>
            {thread.other_participant?.id && (
              <button
                type="button"
                onClick={handleToggleBlock}
                disabled={isTogglingBlock}
                title={blockedByMe ? (isId ? 'Buka blokir pengguna' : 'Unblock user') : isId ? 'Blokir pengguna' : 'Block user'}
                aria-label={blockedByMe ? (isId ? 'Buka blokir pengguna' : 'Unblock user') : isId ? 'Blokir pengguna' : 'Block user'}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  blockedByMe
                    ? 'text-[var(--sf-maroon)] bg-rose-500/15 hover:bg-rose-500/25'
                    : 'text-[var(--text-muted)] hover:text-[var(--sf-maroon)] hover:bg-rose-500/10'
                }`}
              >
                <Ban className="w-4 h-4" />
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label={isId ? 'Tutup obrolan' : 'Close chat'}
                className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Project Owner Quick Status Update Bar */}
        {thread.is_owner && thread.application && (
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--border-subtle)]/70 flex-wrap">
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              {isId ? 'Status Cepat:' : 'Quick Status:'}
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {QUICK_OWNER_STATUSES.map((statusOption) => {
                const isActive = currentStatus === statusOption;
                return (
                  <button
                    key={statusOption}
                    type="button"
                    disabled={isUpdatingStatus || isActive}
                    onClick={() => handleStatusChange(statusOption)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer disabled:cursor-default ${
                      isActive
                        ? 'bg-[var(--sf-action-bg)] text-[var(--sf-foreground)] border-[var(--sf-action)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {translateStatus(statusOption, language)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Dismissible Safety Notice */}
      {!safetyDismissed && (
        <div className="shrink-0 px-4 py-2 bg-amber-500/10 border-b border-amber-500/25 flex items-start justify-between gap-3 text-xs text-[var(--sf-gold)]">
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <p className="leading-snug text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">
                {isId ? 'Tips keamanan:' : 'Safety tip:'}
              </strong>{' '}
              {isId
                ? 'Jaga komunikasi rekrutmen tetap di sini dan jangan bagikan ID sensitif, kata sandi, atau pembayaran di luar platform.'
                : 'Keep recruitment communication here and never share sensitive IDs, passwords, or off-platform payments prematurely.'}
            </p>
          </div>
          <button
            type="button"
            onClick={dismissSafetyBanner}
            aria-label={isId ? 'Tutup catatan keamanan' : 'Dismiss safety notice'}
            className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Messages Timeline */}
      <div className="relative flex-1 min-h-0">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          data-lenis-prevent
          className="h-full overflow-y-auto px-4 py-4 space-y-3.5"
        >
          {/* Load Older Trigger */}
          {hasMore && (
            <div className="flex justify-center pb-1">
              <button
                type="button"
                onClick={loadOlderMessages}
                disabled={isLoadingOlder}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {isLoadingOlder && <Loader2 className="w-3 h-3 animate-spin" />}
                {isLoadingOlder
                  ? isId
                    ? 'Memuat riwayat...'
                    : 'Loading history...'
                  : isId
                    ? 'Muat pesan sebelumnya'
                    : 'Load earlier messages'}
              </button>
            </div>
          )}

          {/* Original Application Pitch Context */}
          {!hasMore && thread.application?.message && (
            <div className="p-3.5 rounded-2xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
                <span className="flex items-center gap-1.5 text-[var(--sf-action)]">
                  <MessageSquare className="w-3.5 h-3.5" />
                  {isId ? 'Pitch Lamaran Awal' : 'Original Application Pitch'}
                </span>
                <span>
                  {new Date(thread.application.created_at).toLocaleDateString(getLocaleTag(language))}
                </span>
              </div>
              <p className="text-xs text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
                &ldquo;{thread.application.message}&rdquo;
              </p>
            </div>
          )}

          {isLoadingInitial ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
              <Loader2 className="w-5 h-5 animate-spin text-[var(--sf-action)]" />
              <span>{isId ? 'Memuat percakapan...' : 'Loading conversation...'}</span>
            </div>
          ) : loadError ? (
            <div
              role="alert"
              className="rounded-2xl border border-amber-700/50 bg-amber-950/30 p-4 text-xs text-[var(--sf-amber)] flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  {isId ? 'Gagal memuat pesan' : 'Unable to load messages'}
                </p>
                <p className="mt-0.5 text-[var(--sf-amber)]/80">{loadError}</p>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)] space-y-2">
              <ShieldCheck className="w-8 h-8 mx-auto text-[var(--sf-emerald-soft)]" />
              <p className="font-semibold text-[var(--text-primary)]">
                {isId ? 'Belum ada pesan' : 'No messages yet'}
              </p>
              <p className="text-xs max-w-xs mx-auto">
                {isId
                  ? `Mulai percakapan tentang ${thread.role?.role_title || 'peran ini'}. Berbagi file privat (PDF, DOCX, gambar) didukung.`
                  : `Start the conversation about ${thread.role?.role_title || 'this role'}. Private file sharing (PDF, DOCX, images) is supported.`}
              </p>
            </div>
          ) : (
            messages.map((msg, index) => {
              const showDate =
                index === 0 ||
                dayKey(messages[index - 1].created_at) !== dayKey(msg.created_at);

              if (msg.message_type === 'system') {
                return (
                  <React.Fragment key={msg.id}>
                    {showDate && (
                      <div className="flex items-center gap-3 py-1">
                        <span className="h-px flex-1 bg-[var(--border-subtle)]" />
                        <span className="text-xs font-medium text-[var(--text-muted)]">
                          {formatMessageDay(msg.created_at, language)}
                        </span>
                        <span className="h-px flex-1 bg-[var(--border-subtle)]" />
                      </div>
                    )}
                    <div className="flex justify-center py-1">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--sf-action-bg)]" />
                        {msg.content}
                      </span>
                    </div>
                  </React.Fragment>
                );
              }

              const isMine = msg.sender_id === user?.id;
              const delivery = isMine ? getDeliveryState(msg) : null;
              const isImageAttachment = msg.attachment_mime?.startsWith('image/');

              return (
                <React.Fragment key={msg.id}>
                  {showDate && (
                    <div className="flex items-center gap-3 py-1">
                      <span className="h-px flex-1 bg-[var(--border-subtle)]" />
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        {formatMessageDay(msg.created_at, language)}
                      </span>
                      <span className="h-px flex-1 bg-[var(--border-subtle)]" />
                    </div>
                  )}

                  <div className={`group flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] mb-1 px-1">
                      <span>
                        {isMine ? (isId ? 'Kamu' : 'You') : msg.sender?.full_name || otherName} ·{' '}
                        {new Date(msg.created_at).toLocaleTimeString(getLocaleTag(language), {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      {!isMine && (
                        <button
                          type="button"
                          onClick={() =>
                            setReportTarget({
                              messageId: msg.id,
                              messagePreview:
                                msg.content || msg.attachment_name || (isId ? 'Lampiran' : 'Attachment'),
                            })
                          }
                          title={isId ? 'Laporkan pesan ini' : 'Report this message'}
                          className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--sf-maroon)] transition-opacity cursor-pointer"
                        >
                          <Flag className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>

                    <div
                      className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm space-y-2 ${
                        isMine
                          ? delivery === 'failed'
                            ? 'bg-rose-600/90 text-[var(--sf-foreground)] rounded-tr-xs'
                            : 'bg-[var(--sf-action-bg)] text-[var(--sf-foreground)] rounded-tr-xs'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-tl-xs'
                      }`}
                    >
                      {msg.attachment_path && (
                        <button
                          type="button"
                          onClick={() => handleOpenAttachment(msg.attachment_path!)}
                          disabled={openingAttachmentPath === msg.attachment_path}
                          className={`w-full flex items-center gap-2.5 p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                            isMine
                              ? 'bg-black/15 border-[var(--sf-border)]/20 hover:bg-black/25 text-[var(--sf-foreground)]'
                              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="w-8 h-8 rounded-lg bg-black/15 flex items-center justify-center shrink-0">
                            {openingAttachmentPath === msg.attachment_path ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : isImageAttachment ? (
                              <ImageIcon className="w-4 h-4" />
                            ) : (
                              <FileText className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold truncate">
                              {msg.attachment_name || (isId ? 'Lampiran' : 'Attachment')}
                            </p>
                            <p className="text-xs opacity-80">
                              {formatFileSize(msg.attachment_size)} ·{' '}
                              {isId ? 'Tautan bertanda tangan privat' : 'Private signed link'}
                            </p>
                          </div>
                          <Download className="w-3.5 h-3.5 shrink-0 opacity-80" />
                        </button>
                      )}

                      {msg.content && <SafeMessageText text={msg.content} />}
                    </div>

                    {/* Optimistic Delivery State */}
                    {isMine && delivery && (
                      <div className="mt-1 px-1 flex items-center gap-1 text-xs">
                        {delivery === 'sending' && (
                          <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                            <Clock className="w-2.5 h-2.5" />
                            {isId ? 'Mengirim...' : 'Sending...'}
                          </span>
                        )}
                        {delivery === 'sent' && (
                          <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                            <Check className="w-2.5 h-2.5" />
                            {isId ? 'Terkirim' : 'Sent'}
                          </span>
                        )}
                        {delivery === 'seen' && (
                          <span className="inline-flex items-center gap-1 text-[var(--sf-action)]">
                            <CheckCheck className="w-3 h-3" />
                            {isId ? 'Dibaca' : 'Seen'}
                          </span>
                        )}
                        {delivery === 'failed' && (
                          <button
                            type="button"
                            onClick={() => handleRetryMessage(msg)}
                            className="inline-flex items-center gap-1 font-semibold text-[var(--sf-maroon)] hover:text-[var(--sf-maroon)] cursor-pointer"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            {isId ? 'Gagal — Ketuk untuk Coba Lagi' : 'Failed — Tap to Retry'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </React.Fragment>
              );
            })
          )}

          {/* Typing Indicator */}
          {otherTyping && !isBlocked && (
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] px-1">
              <span className="inline-flex gap-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sf-action-bg)] animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sf-action-bg)] animate-bounce [animation-delay:120ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sf-action-bg)] animate-bounce [animation-delay:240ms]" />
              </span>
              <span>
                {isId
                  ? `${otherName.split(' ')[0]} sedang mengetik...`
                  : `${otherName.split(' ')[0]} is typing...`}
              </span>
            </div>
          )}
        </div>

        {/* Floating "New messages" Pill when scrolled up */}
        {newMessagesBelow > 0 && (
          <button
            type="button"
            onClick={() => {
              scrollToBottom(true);
              void markRead();
            }}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--sf-action-bg)] text-[var(--sf-foreground)] text-xs font-semibold shadow-lg hover:opacity-95 transition-opacity cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
            <span>
              {newMessagesBelow === 1
                ? isId
                  ? 'Pesan baru'
                  : 'New message'
                : isId
                  ? `${newMessagesBelow} pesan baru`
                  : `${newMessagesBelow} new messages`}
            </span>
          </button>
        )}
      </div>

      {/* Sticky Composer Bar */}
      <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {isBlocked ? (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-rose-500/10 border border-rose-500/25 px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-[var(--sf-maroon)]">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                {blockedByMe
                  ? isId
                    ? 'Kamu memblokir pengguna ini. Pengiriman pesan dijeda.'
                    : 'You blocked this user. Messaging is paused.'
                  : isId
                    ? 'Percakapan tidak tersedia karena pengiriman pesan diblokir.'
                    : 'This conversation is unavailable because messaging was blocked.'}
              </span>
            </div>
            {blockedByMe && (
              <button
                type="button"
                onClick={handleToggleBlock}
                disabled={isTogglingBlock}
                className="text-xs font-semibold text-[var(--sf-foreground)] bg-rose-600 hover:bg-rose-500 px-3 py-1 rounded-lg cursor-pointer shrink-0"
              >
                {isId ? 'Buka blokir' : 'Unblock'}
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSend} className="space-y-2">
            {pendingAttachment && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-[var(--sf-action)] shrink-0" />
                  <span className="font-medium truncate">{pendingAttachment.name}</span>
                  <span className="text-xs text-[var(--text-muted)] shrink-0">
                    ({formatFileSize(pendingAttachment.size)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingAttachment(null)}
                  aria-label={isId ? 'Hapus lampiran' : 'Remove attachment'}
                  className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,application/pdf,image/png,image/jpeg,image/webp,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingFile}
                title={
                  isId
                    ? `Lampirkan file (${ALLOWED_CHAT_EXTENSIONS_LABEL})`
                    : `Attach file (${ALLOWED_CHAT_EXTENSIONS_LABEL})`
                }
                aria-label={isId ? 'Lampirkan file' : 'Attach file'}
                className="p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors disabled:opacity-50 cursor-pointer shrink-0"
              >
                {isUploadingFile ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Paperclip className="w-4 h-4" />
                )}
              </button>

              <input
                type="text"
                value={inputText}
                onChange={(e) => {
                  setInputText(e.target.value);
                  broadcastTyping();
                }}
                placeholder={
                  isId
                    ? `Kirim pesan ke ${otherName.split(' ')[0]}...`
                    : `Message ${otherName.split(' ')[0]}...`
                }
                maxLength={4000}
                className="flex-1 min-w-0 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 transition-colors"
              />

              <button
                type="submit"
                disabled={(!inputText.trim() && !pendingAttachment) || isUploadingFile}
                aria-label={isId ? 'Kirim pesan' : 'Send message'}
                className="sf-btn-primary p-2.5 rounded-xl text-[var(--sf-foreground)] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)] px-1">
              <span>
                {isId
                  ? 'Dilindungi saat transit (TLS) & penyimpanan · Lampiran bertanda tangan privat'
                  : 'Protected in transit (TLS) & at rest · Private signed attachments'}
              </span>
              <button
                type="button"
                onClick={() => setReportTarget({ messageId: null, messagePreview: null })}
                className="font-semibold text-[var(--sf-action)] hover:underline cursor-pointer shrink-0"
              >
                {isId ? 'Laporkan masalah' : 'Report issue'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Report Modal */}
      <ReportChatModal
        isOpen={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        conversationId={thread.id}
        messageId={reportTarget?.messageId}
        messagePreview={reportTarget?.messagePreview}
        reportedName={otherName}
      />
    </div>
  );
}
