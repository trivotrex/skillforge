import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { requireActiveParticipant } from '@/lib/chatServer';

export const runtime = 'nodejs';

/**
 * POST /api/chat/conversations/[conversationId]/read
 * Marks the conversation as read for the authenticated participant (updates last_read_at).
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

    const readAt = new Date().toISOString();
    const admin = getSupabaseAdmin();
    const { error } = await admin
      .from('conversation_participants')
      .update({ last_read_at: readAt })
      .eq('conversation_id', conversationId)
      .eq('user_id', auth.user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, lastReadAt: readAt });
  } catch (err) {
    console.error('POST read receipt error:', err);
    return NextResponse.json({ error: 'Could not update read receipt.' }, { status: 500 });
  }
}
