import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import {
  checkChatRateLimit,
  isAllowedChatMime,
  MAX_CHAT_ATTACHMENT_BYTES,
  sanitizeAttachmentFilename,
  sanitizeChatText,
} from '@/lib/chatSecurity';
import {
  enforceMessagingNotRestricted,
  requireActiveParticipant,
} from '@/lib/chatServer';

export const runtime = 'nodejs';

/**
 * GET /api/chat/conversations/[conversationId]/messages?cursor=<iso>&limit=30
 * Cursor-based pagination (fetches messages older than `cursor` for upward infinite scroll).
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { conversationId } = await context.params;
    const participant = await requireActiveParticipant(conversationId, auth.user.id);
    if (!participant) {
      return NextResponse.json(
        { error: 'You do not have access to this conversation.' },
        { status: 403 }
      );
    }

    const url = new URL(request.url);
    const cursor = url.searchParams.get('cursor');
    const rawLimit = Number(url.searchParams.get('limit') || '30');
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 50) : 30;

    const admin = getSupabaseAdmin();
    let query = admin
      .from('messages')
      .select(
        'id, conversation_id, application_id, sender_id, message_type, content, attachment_path, attachment_name, attachment_mime, attachment_size, metadata, created_at, sender:profiles(id, full_name, avatar_url, college_email)'
      )
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: false })
      .limit(limit + 1);

    if (cursor && !Number.isNaN(Date.parse(cursor))) {
      query = query.lt('created_at', cursor);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const rows = data || [];
    const hasMore = rows.length > limit;
    const pageDesc = hasMore ? rows.slice(0, limit) : rows;
    const messages = [...pageDesc].reverse(); // chronological order for chat UI
    const nextCursor = hasMore && messages.length > 0 ? messages[0].created_at : null;

    return NextResponse.json({
      messages,
      hasMore,
      nextCursor,
      otherLastReadAt: participant.otherLastReadAt,
      isBlocked: participant.isBlocked,
      blockedByMe: participant.blockedByMe,
    });
  } catch (err) {
    console.error('GET messages error:', err);
    return NextResponse.json({ error: 'Could not load messages.' }, { status: 500 });
  }
}

interface SendMessageBody {
  content?: string;
  attachment?: {
    path: string;
    name: string;
    mime: string;
    size: number;
  } | null;
}

/**
 * POST /api/chat/conversations/[conversationId]/messages
 * Server-validated message send:
 * - Verifies active participant membership
 * - Enforces account moderation restrictions
 * - Enforces block state
 * - Enforces per-user rate limit
 * - Sanitizes message text & verifies attachment ownership
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { conversationId } = await context.params;
    const participant = await requireActiveParticipant(conversationId, auth.user.id);
    if (!participant) {
      return NextResponse.json(
        { error: 'You are not an active participant in this conversation.' },
        { status: 403 }
      );
    }

    const modCheck = enforceMessagingNotRestricted(auth.profile, auth.isAdmin);
    if (!modCheck.ok) {
      return NextResponse.json({ error: modCheck.error }, { status: 403 });
    }

    if (participant.isBlocked) {
      return NextResponse.json(
        {
          error: participant.blockedByMe
            ? 'You blocked this user. Unblock them to send messages.'
            : 'Message delivery is unavailable because this conversation is blocked.',
        },
        { status: 403 }
      );
    }

    const rate = checkChatRateLimit(auth.user.id, 'send_message');
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `You are sending messages too quickly. Please wait ${rate.retryAfterSeconds}s.`,
        },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = (await request.json().catch(() => null)) as SendMessageBody | null;
    const sanitizedContent = sanitizeChatText(body?.content || '');
    const attachment = body?.attachment ?? null;

    if (!sanitizedContent && !attachment) {
      return NextResponse.json(
        { error: 'Message content or an attachment is required.' },
        { status: 400 }
      );
    }

    let attachmentPayload: {
      attachment_path: string | null;
      attachment_name: string | null;
      attachment_mime: string | null;
      attachment_size: number | null;
    } = {
      attachment_path: null,
      attachment_name: null,
      attachment_mime: null,
      attachment_size: null,
    };

    if (attachment) {
      // Strictly verify attachment path belongs to this conversation folder
      if (
        typeof attachment.path !== 'string' ||
        !attachment.path.startsWith(`${conversationId}/`) ||
        attachment.path.includes('..')
      ) {
        return NextResponse.json(
          { error: 'Invalid attachment path for this conversation.' },
          { status: 400 }
        );
      }
      if (!isAllowedChatMime(attachment.mime)) {
        return NextResponse.json(
          { error: 'Unsupported attachment file type.' },
          { status: 400 }
        );
      }
      if (
        typeof attachment.size !== 'number' ||
        attachment.size <= 0 ||
        attachment.size > MAX_CHAT_ATTACHMENT_BYTES
      ) {
        return NextResponse.json(
          { error: 'Attachment exceeds the 10 MB limit.' },
          { status: 400 }
        );
      }

      attachmentPayload = {
        attachment_path: attachment.path,
        attachment_name: sanitizeAttachmentFilename(attachment.name || 'attachment'),
        attachment_mime: attachment.mime,
        attachment_size: Math.round(attachment.size),
      };
    }

    const admin = getSupabaseAdmin();
    const { data: inserted, error: insertErr } = await admin
      .from('messages')
      .insert({
        conversation_id: conversationId,
        application_id: participant.applicationId,
        sender_id: auth.user.id,
        message_type: attachment ? 'attachment' : 'text',
        content: sanitizedContent,
        ...attachmentPayload,
      })
      .select(
        'id, conversation_id, application_id, sender_id, message_type, content, attachment_path, attachment_name, attachment_mime, attachment_size, metadata, created_at, sender:profiles(id, full_name, avatar_url, college_email)'
      )
      .single();

    if (insertErr || !inserted) {
      return NextResponse.json(
        { error: insertErr?.message || 'Could not send message.' },
        { status: 500 }
      );
    }

    // Advance sender's own last_read_at so they don't count their own message as unread
    await admin
      .from('conversation_participants')
      .update({ last_read_at: inserted.created_at })
      .eq('conversation_id', conversationId)
      .eq('user_id', auth.user.id);

    return NextResponse.json({ message: inserted }, { status: 201 });
  } catch (err) {
    console.error('POST message error:', err);
    return NextResponse.json({ error: 'Could not send message.' }, { status: 500 });
  }
}
