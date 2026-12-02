import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import {
  CHAT_ATTACHMENTS_BUCKET,
  SIGNED_URL_TTL_SECONDS,
} from '@/lib/chatSecurity';
import { isValidUuid, requireActiveParticipant } from '@/lib/chatServer';

export const runtime = 'nodejs';

/**
 * POST /api/chat/attachments/signed-url
 * Body: { conversationId: string, attachmentPath: string, messageId?: string }
 * Generates a short-lived signed URL ONLY after verifying:
 *   1. The requester is authenticated
 *   2. The requester is an active participant in `conversationId`
 *   3. `attachmentPath` is scoped to `conversationId/` and exists on a message in that conversation
 */
export async function POST(request: Request) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) as {
      conversationId?: string;
      attachmentPath?: string;
      messageId?: string;
    } | null;

    const conversationId = body?.conversationId;
    const attachmentPath = body?.attachmentPath;

    if (!isValidUuid(conversationId) || typeof attachmentPath !== 'string') {
      return NextResponse.json(
        { error: 'Valid conversationId and attachmentPath are required.' },
        { status: 400 }
      );
    }

    if (!attachmentPath.startsWith(`${conversationId}/`) || attachmentPath.includes('..')) {
      return NextResponse.json(
        { error: 'Attachment does not belong to this conversation.' },
        { status: 403 }
      );
    }

    const participant = await requireActiveParticipant(conversationId, auth.user.id);
    if (!participant) {
      return NextResponse.json(
        { error: 'You do not have permission to access attachments in this conversation.' },
        { status: 403 }
      );
    }

    const admin = getSupabaseAdmin();

    // Verify the attachment path actually belongs to a message in this conversation
    const { data: msgRow, error: msgErr } = await admin
      .from('messages')
      .select('id, attachment_path')
      .eq('conversation_id', conversationId)
      .eq('attachment_path', attachmentPath)
      .limit(1)
      .maybeSingle();

    if (msgErr || !msgRow) {
      return NextResponse.json(
        { error: 'Attachment record not found in this conversation.' },
        { status: 404 }
      );
    }

    const { data: signedData, error: signErr } = await admin.storage
      .from(CHAT_ATTACHMENTS_BUCKET)
      .createSignedUrl(attachmentPath, SIGNED_URL_TTL_SECONDS);

    if (signErr || !signedData?.signedUrl) {
      return NextResponse.json(
        { error: signErr?.message || 'Could not generate signed URL.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      signedUrl: signedData.signedUrl,
      expiresIn: SIGNED_URL_TTL_SECONDS,
    });
  } catch (err) {
    console.error('POST /api/chat/attachments/signed-url error:', err);
    return NextResponse.json(
      { error: 'Could not generate signed attachment URL.' },
      { status: 500 }
    );
  }
}
