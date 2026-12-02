/**
 * Shared chat security, sanitization, attachment validation, and rate limiting.
 */

export const CHAT_ATTACHMENTS_BUCKET = 'chat-attachments';
export const MAX_CHAT_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_CHAT_MESSAGE_LENGTH = 4000;
export const SIGNED_URL_TTL_SECONDS = 120; // 2 minutes short-lived signed URL

export const ALLOWED_CHAT_ATTACHMENT_MIMES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;

export type AllowedChatAttachmentMime = (typeof ALLOWED_CHAT_ATTACHMENT_MIMES)[number];

export const ALLOWED_CHAT_EXTENSIONS_LABEL = 'PDF, PNG, JPG, WEBP, DOCX (max 10 MB)';

export const CHAT_REPORT_REASONS = [
  {
    value: 'scam_phishing',
    label: 'Scam / Phishing',
    description: 'Suspicious links, credential harvesting, or requests for upfront payment.',
  },
  {
    value: 'harassment',
    label: 'Harassment',
    description: 'Abusive, threatening, or disrespectful behavior.',
  },
  {
    value: 'spam',
    label: 'Spam',
    description: 'Unsolicited promotions, repeated flooding, or off-topic solicitation.',
  },
  {
    value: 'unpaid_misleading_scope',
    label: 'Unpaid / Misleading Scope',
    description: 'Bait-and-switch role terms, hidden fees, or misrepresented project scope.',
  },
] as const;

export type AllowedChatReportReason = (typeof CHAT_REPORT_REASONS)[number]['value'];

export function isAllowedChatReportReason(value: string): value is AllowedChatReportReason {
  return CHAT_REPORT_REASONS.some((item) => item.value === value);
}

/**
 * Strip null bytes, dangerous Unicode BiDi overrides, and non-printable control
 * characters (keeping newlines and tabs) to harden rendered and stored text.
 */
export function sanitizeChatText(raw: string): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/\u0000/g, '')
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[\u202A-\u202E\u2066-\u2069]/g, '')
    .trim()
    .slice(0, MAX_CHAT_MESSAGE_LENGTH);
}

/**
 * Sanitize an uploaded filename to prevent path traversal and header injection.
 */
export function sanitizeAttachmentFilename(rawName: string): string {
  const base = rawName.split(/[/\\]/).pop() || 'attachment';
  const cleaned = base
    .replace(/[^a-zA-Z0-9._ -]/g, '_')
    .replace(/\.{2,}/g, '.')
    .replace(/^\.+/, '')
    .trim()
    .slice(0, 120);
  return cleaned || 'attachment';
}

export function isAllowedChatMime(mime: string): mime is AllowedChatAttachmentMime {
  return (ALLOWED_CHAT_ATTACHMENT_MIMES as readonly string[]).includes(mime);
}

/**
 * Inspect magic bytes to ensure the uploaded file matches one of the allowed
 * MIME types (PDF, PNG, JPG, WEBP, DOCX). Blocks SVG, HTML, scripts, and fakes.
 */
export function detectChatAttachmentMime(
  bytes: Uint8Array,
  declaredMime?: string,
  fileName?: string
): AllowedChatAttachmentMime | null {
  if (bytes.length < 4) return null;

  // PDF: %PDF
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return 'application/pdf';
  }

  // PNG: 89 50 4E 47
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // WEBP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  // DOCX: ZIP header PK\x03\x04 + declared DOCX mime or .docx extension
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    const isDocxMime =
      declaredMime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const isDocxExt = Boolean(fileName && /\.docx$/i.test(fileName));
    if (isDocxMime || isDocxExt) {
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    }
  }

  return null;
}

export interface SafeMessageSegment {
  type: 'text' | 'link';
  value: string;
  href?: string;
}

const URL_REGEX = /\b((?:https?:\/\/|mailto:)[^\s<>"'`]+)/gi;

/**
 * Safely tokenize plaintext into plain text and verified HTTP(S)/mailto links
 * so React renders links without dangerouslySetInnerHTML and blocks javascript:/data:.
 */
export function parseSafeMessageSegments(text: string): SafeMessageSegment[] {
  if (!text) return [];
  const segments: SafeMessageSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(URL_REGEX)) {
    const idx = match.index ?? 0;
    let rawUrl = match[0];

    // Trim trailing punctuation commonly attached to URLs in prose
    let trailing = '';
    while (/[.,!?;:)\]]$/.test(rawUrl)) {
      trailing = rawUrl.slice(-1) + trailing;
      rawUrl = rawUrl.slice(0, -1);
    }

    if (idx > lastIndex) {
      segments.push({ type: 'text', value: text.slice(lastIndex, idx) });
    }

    let safeHref: string | null = null;
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') {
        safeHref = parsed.toString();
      }
    } catch {
      safeHref = null;
    }

    if (safeHref) {
      segments.push({ type: 'link', value: rawUrl, href: safeHref });
    } else {
      segments.push({ type: 'text', value: rawUrl });
    }

    if (trailing) {
      segments.push({ type: 'text', value: trailing });
    }

    lastIndex = idx + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return segments;
}

export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ============================================================================
// Server-Side Per-User Sliding Window Rate Limiter
// ============================================================================

export type ChatRateLimitAction =
  | 'send_message'
  | 'create_conversation'
  | 'upload_attachment'
  | 'report_chat';

interface RateLimitRule {
  maxRequests: number;
  windowMs: number;
}

const RATE_LIMIT_RULES: Record<ChatRateLimitAction, RateLimitRule> = {
  send_message: { maxRequests: 20, windowMs: 60_000 }, // 20 messages/min
  create_conversation: { maxRequests: 10, windowMs: 10 * 60_000 }, // 10 new threads / 10 min
  upload_attachment: { maxRequests: 10, windowMs: 5 * 60_000 }, // 10 uploads / 5 min
  report_chat: { maxRequests: 5, windowMs: 15 * 60_000 }, // 5 reports / 15 min
};

const rateLimitStore = new Map<string, number[]>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkChatRateLimit(
  userId: string,
  action: ChatRateLimitAction
): RateLimitResult {
  const rule = RATE_LIMIT_RULES[action];
  const now = Date.now();
  const key = `${action}:${userId}`;
  const cutoff = now - rule.windowMs;

  const existing = (rateLimitStore.get(key) || []).filter((ts) => ts > cutoff);

  if (existing.length >= rule.maxRequests) {
    const oldest = existing[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + rule.windowMs - now) / 1000));
    rateLimitStore.set(key, existing);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  existing.push(now);
  rateLimitStore.set(key, existing);

  // Opportunistic pruning to keep memory bounded
  if (rateLimitStore.size > 5000) {
    for (const [entryKey, timestamps] of rateLimitStore.entries()) {
      if (timestamps.length === 0 || timestamps[timestamps.length - 1] < now - 15 * 60_000) {
        rateLimitStore.delete(entryKey);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, rule.maxRequests - existing.length),
    retryAfterSeconds: 0,
  };
}
