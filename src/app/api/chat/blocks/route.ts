import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { sanitizeChatText } from '@/lib/chatSecurity';
import { isValidUuid } from '@/lib/chatServer';

export const runtime = 'nodejs';

/**
 * GET /api/chat/blocks
 * Returns all block records involving the authenticated user.
 */
export async function GET(request: Request) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from('blocked_users')
      .select('*')
      .or(`blocker_id.eq.${auth.user.id},blocked_id.eq.${auth.user.id}`)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ blocks: data || [] });
  } catch (err) {
    console.error('GET /api/chat/blocks error:', err);
    return NextResponse.json({ error: 'Could not load block list.' }, { status: 500 });
  }
}

/**
 * POST /api/chat/blocks
 * Body: { targetUserId: string, action: 'block' | 'unblock', reason?: string }
 * Immediately stops message delivery between both users and prevents new threads.
 */
export async function POST(request: Request) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) as {
      targetUserId?: string;
      action?: 'block' | 'unblock';
      reason?: string;
    } | null;

    const targetUserId = body?.targetUserId;
    const action = body?.action;

    if (!isValidUuid(targetUserId) || (action !== 'block' && action !== 'unblock')) {
      return NextResponse.json(
        { error: 'Valid targetUserId and action (block | unblock) are required.' },
        { status: 400 }
      );
    }

    if (targetUserId === auth.user.id) {
      return NextResponse.json({ error: 'You cannot block yourself.' }, { status: 400 });
    }

    const admin = getSupabaseAdmin();

    if (action === 'block') {
      const reason = sanitizeChatText(body?.reason || '').slice(0, 300) || null;
      const { error } = await admin.from('blocked_users').upsert(
        {
          blocker_id: auth.user.id,
          blocked_id: targetUserId,
          reason,
        },
        { onConflict: 'blocker_id,blocked_id' }
      );

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ ok: true, blocked: true });
    }

    const { error } = await admin
      .from('blocked_users')
      .delete()
      .eq('blocker_id', auth.user.id)
      .eq('blocked_id', targetUserId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, blocked: false });
  } catch (err) {
    console.error('POST /api/chat/blocks error:', err);
    return NextResponse.json({ error: 'Could not update block status.' }, { status: 500 });
  }
}
