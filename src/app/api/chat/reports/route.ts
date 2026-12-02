import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import {
  checkChatRateLimit,
  isAllowedChatReportReason,
  sanitizeChatText,
} from '@/lib/chatSecurity';
import { isValidUuid, requireActiveParticipant } from '@/lib/chatServer';

export const runtime = 'nodejs';

/**
 * POST /api/chat/reports
 * Body: { conversationId, messageId?, reason, details? }
 * Stores a trust & safety report in `public.chat_reports`.
 */
export async function POST(request: Request) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const rate = checkChatRateLimit(auth.user.id, 'report_chat');
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Report limit reached. Try again in ${rate.retryAfterSeconds}s.` },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      conversationId?: string;
      messageId?: string | null;
      reason?: string;
      details?: string;
    } | null;

    const conversationId = body?.conversationId;
    const messageId = body?.messageId ?? null;
    const reason = body?.reason || '';
    const details = sanitizeChatText(body?.details || '').slice(0, 1000);

    if (!isValidUuid(conversationId)) {
      return NextResponse.json({ error: 'Valid conversationId is required.' }, { status: 400 });
    }

    if (!isAllowedChatReportReason(reason)) {
      return NextResponse.json(
        { error: 'Invalid report category.' },
        { status: 400 }
      );
    }

    const participant = await requireActiveParticipant(conversationId, auth.user.id);
    if (!participant) {
      return NextResponse.json(
        { error: 'You can only report conversations you participate in.' },
        { status: 403 }
      );
    }

    const admin = getSupabaseAdmin();

    // If a specific messageId was supplied, confirm it belongs to this conversation
    let validatedMessageId: string | null = null;
    if (messageId) {
      if (!isValidUuid(messageId)) {
        return NextResponse.json({ error: 'Invalid messageId.' }, { status: 400 });
      }
      const { data: msg } = await admin
        .from('messages')
        .select('id')
        .eq('id', messageId)
        .eq('conversation_id', conversationId)
        .maybeSingle();
      if (!msg) {
        return NextResponse.json(
          { error: 'Reported message does not belong to this conversation.' },
          { status: 404 }
        );
      }
      validatedMessageId = msg.id;
    }

    const { data: report, error: insertErr } = await admin
      .from('chat_reports')
      .insert({
        conversation_id: conversationId,
        message_id: validatedMessageId,
        reporter_id: auth.user.id,
        reported_user_id: participant.otherParticipantId,
        reason,
        details: details || null,
        status: 'open',
      })
      .select('*')
      .single();

    if (insertErr || !report) {
      return NextResponse.json(
        { error: insertErr?.message || 'Could not submit report.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ report }, { status: 201 });
  } catch (err) {
    console.error('POST /api/chat/reports error:', err);
    return NextResponse.json({ error: 'Could not submit report.' }, { status: 500 });
  }
}
