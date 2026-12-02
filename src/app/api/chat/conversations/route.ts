import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { checkChatRateLimit } from '@/lib/chatSecurity';
import {
  CHAT_UNLOCKED_STATUSES,
  ensureConversationForApplication,
  isValidUuid,
} from '@/lib/chatServer';
import type { ConversationThreadSummary } from '@/types/database';

export const runtime = 'nodejs';

/**
 * GET /api/chat/conversations
 * Returns all conversations where the authenticated user is an active participant,
 * enriched with project/role/application context, unread counts, read receipts, and block state.
 */
export async function GET(request: Request) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const userId = auth.user.id;
    const admin = getSupabaseAdmin();

    // 1. Auto-sync any Shortlisted/Interviewing/Accepted applications into conversations
    //    so existing threads appear seamlessly without manual initialization.
    const [submittedRes, ownedProjectsRes] = await Promise.all([
      admin
        .from('applications')
        .select('id, status')
        .eq('applicant_id', userId)
        .in('status', CHAT_UNLOCKED_STATUSES),
      admin
        .from('organizations_or_projects')
        .select('id')
        .eq('creator_id', userId),
    ]);

    const candidateAppIds = new Set<string>();
    for (const row of submittedRes.data || []) {
      candidateAppIds.add(row.id);
    }

    const ownedProjectIds = (ownedProjectsRes.data || []).map((p) => p.id);
    if (ownedProjectIds.length > 0) {
      const { data: ownedRoles } = await admin
        .from('roles_needed')
        .select('id')
        .in('project_id', ownedProjectIds);
      const ownedRoleIds = (ownedRoles || []).map((r) => r.id);
      if (ownedRoleIds.length > 0) {
        const { data: incomingApps } = await admin
          .from('applications')
          .select('id, status')
          .in('role_id', ownedRoleIds)
          .in('status', CHAT_UNLOCKED_STATUSES);
        for (const row of incomingApps || []) {
          candidateAppIds.add(row.id);
        }
      }
    }

    if (candidateAppIds.size > 0) {
      const appIdsArr = Array.from(candidateAppIds);
      const { data: existingConvs } = await admin
        .from('conversations')
        .select('application_id')
        .in('application_id', appIdsArr);
      const existingSet = new Set((existingConvs || []).map((c) => c.application_id));
      const missingAppIds = appIdsArr.filter((id) => !existingSet.has(id));
      // Initialize missing conversations (best-effort; blocked pairs are skipped)
      await Promise.all(
        missingAppIds.slice(0, 20).map((appId) => ensureConversationForApplication(appId, userId))
      );
    }

    // 2. Fetch active memberships for this user
    const { data: myMemberships, error: memErr } = await admin
      .from('conversation_participants')
      .select('conversation_id, role, last_read_at')
      .eq('user_id', userId)
      .eq('is_active', true);

    if (memErr) {
      return NextResponse.json({ error: memErr.message }, { status: 500 });
    }

    const convIds = (myMemberships || []).map((m) => m.conversation_id);
    if (convIds.length === 0) {
      return NextResponse.json({ conversations: [] });
    }

    // 3. Fetch conversations, co-participants, blocks, and recent messages for unread counts
    const [convsRes, allPartsRes, blocksRes, recentMsgsRes] = await Promise.all([
      admin
        .from('conversations')
        .select(
          `
          id, application_id, project_id, role_id, last_message_at, last_message_preview, created_at, updated_at,
          project:organizations_or_projects(id, title, creator_id, status, university_id, university:universities(id, name, short_name)),
          role:roles_needed(id, role_title, status),
          application:applications(id, applicant_id, status, message, created_at, updated_at)
          `
        )
        .in('id', convIds)
        .order('last_message_at', { ascending: false, nullsFirst: false }),
      admin
        .from('conversation_participants')
        .select(
          'conversation_id, user_id, role, is_active, last_read_at, profile:profiles(id, full_name, avatar_url, major, whatsapp_number, college_email)'
        )
        .in('conversation_id', convIds)
        .eq('is_active', true),
      admin
        .from('blocked_users')
        .select('blocker_id, blocked_id')
        .or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`),
      admin
        .from('messages')
        .select('conversation_id, sender_id, created_at')
        .in('conversation_id', convIds)
        .neq('sender_id', userId)
        .order('created_at', { ascending: false })
        .limit(500),
    ]);

    if (convsRes.error) {
      return NextResponse.json({ error: convsRes.error.message }, { status: 500 });
    }

    const myMembershipMap = new Map(
      (myMemberships || []).map((m) => [m.conversation_id, m])
    );

    const blocks = blocksRes.data || [];
    const partsByConv = new Map<string, typeof allPartsRes.data>();
    for (const part of allPartsRes.data || []) {
      const list = partsByConv.get(part.conversation_id) || [];
      list.push(part);
      partsByConv.set(part.conversation_id, list);
    }

    // Compute unread count per conversation
    const unreadByConv = new Map<string, number>();
    for (const msg of recentMsgsRes.data || []) {
      const myMem = myMembershipMap.get(msg.conversation_id);
      const lastReadMs = myMem?.last_read_at ? new Date(myMem.last_read_at).getTime() : 0;
      const msgMs = new Date(msg.created_at).getTime();
      if (msgMs > lastReadMs) {
        unreadByConv.set(msg.conversation_id, (unreadByConv.get(msg.conversation_id) || 0) + 1);
      }
    }

    const conversations: ConversationThreadSummary[] = (convsRes.data || []).map((conv) => {
      const myMem = myMembershipMap.get(conv.id);
      const parts = partsByConv.get(conv.id) || [];
      const otherPart = parts.find((p) => p.user_id !== userId) ?? null;
      const otherId = otherPart?.user_id ?? null;

      const blockedByMe = otherId
        ? blocks.some((b) => b.blocker_id === userId && b.blocked_id === otherId)
        : false;
      const blockedByOther = otherId
        ? blocks.some((b) => b.blocker_id === otherId && b.blocked_id === userId)
        : false;

      const projectObj = (conv.project as unknown as ConversationThreadSummary['project']) ?? null;
      const roleObj = (conv.role as unknown as ConversationThreadSummary['role']) ?? null;
      const appObj = (conv.application as unknown as ConversationThreadSummary['application']) ?? null;
      const otherProfile =
        (otherPart?.profile as unknown as ConversationThreadSummary['other_participant']) ?? null;

      return {
        id: conv.id,
        application_id: conv.application_id,
        project_id: conv.project_id,
        role_id: conv.role_id,
        last_message_at: conv.last_message_at,
        last_message_preview: conv.last_message_preview,
        created_at: conv.created_at,
        updated_at: conv.updated_at,
        unread_count: unreadByConv.get(conv.id) || 0,
        my_last_read_at: myMem?.last_read_at ?? null,
        other_last_read_at: otherPart?.last_read_at ?? null,
        is_owner: myMem?.role === 'owner' || projectObj?.creator_id === userId,
        is_blocked: blockedByMe || blockedByOther,
        blocked_by_me: blockedByMe,
        other_participant: otherProfile,
        project: projectObj,
        role: roleObj,
        application: appObj,
      };
    });

    // Sort by most recent activity (last_message_at fallback to updated_at)
    conversations.sort((a, b) => {
      const aTime = new Date(a.last_message_at || a.updated_at || a.created_at).getTime();
      const bTime = new Date(b.last_message_at || b.updated_at || b.created_at).getTime();
      return bTime - aTime;
    });

    return NextResponse.json({ conversations });
  } catch (err) {
    console.error('GET /api/chat/conversations error:', err);
    return NextResponse.json(
      { error: 'Could not load conversations.' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/chat/conversations
 * Ensures or creates a conversation for a specific applicationId.
 * Rate-limited per user to prevent thread-creation spam.
 */
export async function POST(request: Request) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) as { applicationId?: string } | null;
    const applicationId = body?.applicationId;

    if (!isValidUuid(applicationId)) {
      return NextResponse.json({ error: 'Valid applicationId is required.' }, { status: 400 });
    }

    const rate = checkChatRateLimit(auth.user.id, 'create_conversation');
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many conversation requests. Try again in ${rate.retryAfterSeconds}s.` },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const result = await ensureConversationForApplication(applicationId, auth.user.id);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(
      { conversationId: result.conversationId, created: result.created },
      { status: result.created ? 201 : 200 }
    );
  } catch (err) {
    console.error('POST /api/chat/conversations error:', err);
    return NextResponse.json(
      { error: 'Could not create conversation.' },
      { status: 500 }
    );
  }
}
