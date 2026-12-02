'use client';

import { supabase } from './supabaseClient';
import { decryptChatMessage, isEncryptedPayload, type E2EEThreadContext } from './e2ee';
import type {
  ApplicationStatus,
  ChatAttachmentMeta,
  ChatMessage,
  ChatReport,
  ChatReportReason,
  ConversationThreadSummary,
} from '@/types/database';

async function getAuthHeaders(json = true): Promise<HeadersInit> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const headers: Record<string, string> = {};
  if (json) headers['Content-Type'] = 'application/json';
  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }
  return headers;
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

/**
 * Legacy read-only decoder: existing rows saved under the deprecated `sf-e2ee:v1:`
 * format are decoded seamlessly for backward compatibility. New messages are NEVER
 * encrypted client-side (relying on TLS + DB encryption at rest + strict RLS).
 */
export async function resolveLegacyMessageContent(
  content: string,
  legacyCtx: E2EEThreadContext | null
): Promise<string> {
  if (!content || !isEncryptedPayload(content) || !legacyCtx) {
    return content;
  }
  const result = await decryptChatMessage(content, legacyCtx);
  return result.text;
}

export interface PaginatedMessagesResponse {
  messages: ChatMessage[];
  hasMore: boolean;
  nextCursor: string | null;
  otherLastReadAt: string | null;
  isBlocked: boolean;
  blockedByMe: boolean;
}

export const chatClient = {
  async listConversations(): Promise<ConversationThreadSummary[]> {
    const res = await fetch('/api/chat/conversations', {
      method: 'GET',
      headers: await getAuthHeaders(false),
      cache: 'no-store',
    });
    const data = await parseJsonResponse<{ conversations: ConversationThreadSummary[] }>(res);
    return data.conversations || [];
  },

  async ensureConversation(applicationId: string): Promise<{ conversationId: string; created: boolean }> {
    const res = await fetch('/api/chat/conversations', {
      method: 'POST',
      headers: await getAuthHeaders(true),
      body: JSON.stringify({ applicationId }),
    });
    return parseJsonResponse<{ conversationId: string; created: boolean }>(res);
  },

  async getMessages(
    conversationId: string,
    opts?: { cursor?: string | null; limit?: number }
  ): Promise<PaginatedMessagesResponse> {
    const params = new URLSearchParams();
    if (opts?.cursor) params.set('cursor', opts.cursor);
    if (opts?.limit) params.set('limit', String(opts.limit));
    const qs = params.toString();
    const res = await fetch(
      `/api/chat/conversations/${encodeURIComponent(conversationId)}/messages${qs ? `?${qs}` : ''}`,
      {
        method: 'GET',
        headers: await getAuthHeaders(false),
        cache: 'no-store',
      }
    );
    return parseJsonResponse<PaginatedMessagesResponse>(res);
  },

  async sendMessage(
    conversationId: string,
    payload: { content?: string; attachment?: ChatAttachmentMeta | null }
  ): Promise<ChatMessage> {
    const res = await fetch(
      `/api/chat/conversations/${encodeURIComponent(conversationId)}/messages`,
      {
        method: 'POST',
        headers: await getAuthHeaders(true),
        body: JSON.stringify(payload),
      }
    );
    const data = await parseJsonResponse<{ message: ChatMessage }>(res);
    return data.message;
  },

  async markAsRead(conversationId: string): Promise<{ ok: boolean; lastReadAt: string }> {
    const res = await fetch(
      `/api/chat/conversations/${encodeURIComponent(conversationId)}/read`,
      {
        method: 'POST',
        headers: await getAuthHeaders(false),
      }
    );
    return parseJsonResponse<{ ok: boolean; lastReadAt: string }>(res);
  },

  async updateApplicationStatus(
    conversationId: string,
    status: ApplicationStatus
  ): Promise<{ status: ApplicationStatus; systemMessage: ChatMessage | null }> {
    const res = await fetch(
      `/api/chat/conversations/${encodeURIComponent(conversationId)}/status`,
      {
        method: 'POST',
        headers: await getAuthHeaders(true),
        body: JSON.stringify({ status }),
      }
    );
    return parseJsonResponse<{ status: ApplicationStatus; systemMessage: ChatMessage | null }>(res);
  },

  async uploadAttachment(conversationId: string, file: File): Promise<ChatAttachmentMeta> {
    const formData = new FormData();
    formData.append('conversationId', conversationId);
    formData.append('file', file);

    const res = await fetch('/api/chat/attachments/upload', {
      method: 'POST',
      headers: await getAuthHeaders(false),
      body: formData,
    });
    const data = await parseJsonResponse<{ attachment: ChatAttachmentMeta }>(res);
    return data.attachment;
  },

  async getSignedAttachmentUrl(
    conversationId: string,
    attachmentPath: string
  ): Promise<{ signedUrl: string; expiresIn: number }> {
    const res = await fetch('/api/chat/attachments/signed-url', {
      method: 'POST',
      headers: await getAuthHeaders(true),
      body: JSON.stringify({ conversationId, attachmentPath }),
    });
    return parseJsonResponse<{ signedUrl: string; expiresIn: number }>(res);
  },

  async reportChat(payload: {
    conversationId: string;
    messageId?: string | null;
    reason: ChatReportReason;
    details?: string;
  }): Promise<ChatReport> {
    const res = await fetch('/api/chat/reports', {
      method: 'POST',
      headers: await getAuthHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseJsonResponse<{ report: ChatReport }>(res);
    return data.report;
  },

  async setUserBlock(
    targetUserId: string,
    action: 'block' | 'unblock',
    reason?: string
  ): Promise<{ ok: boolean; blocked: boolean }> {
    const res = await fetch('/api/chat/blocks', {
      method: 'POST',
      headers: await getAuthHeaders(true),
      body: JSON.stringify({ targetUserId, action, reason }),
    });
    return parseJsonResponse<{ ok: boolean; blocked: boolean }>(res);
  },
};
