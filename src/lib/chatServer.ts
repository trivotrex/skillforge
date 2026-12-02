import { getSupabaseAdmin } from './supabaseAdmin';
import { isActionRestricted } from './moderation';
import type { Profile, ApplicationStatus } from '@/types/database';

export const CHAT_UNLOCKED_STATUSES: ApplicationStatus[] = [
  'Shortlisted',
  'Interviewing',
  'Accepted',
];

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

export function enforceMessagingNotRestricted(
  profile: Profile | null,
  isAdmin: boolean
): { ok: true } | { ok: false; error: string } {
  if (isAdmin) return { ok: true };
  const check = isActionRestricted(profile, 'send_message');
  if (check.restricted) {
    return {
      ok: false,
      error: check.message || 'Messaging is currently restricted on your account.',
    };
  }
  return { ok: true };
}

export async function getBlockStateBetween(
  userA: string,
  userB: string
): Promise<{ isBlocked: boolean; blockedByA: boolean; blockedByB: boolean }> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('blocked_users')
    .select('blocker_id, blocked_id')
    .or(
      `and(blocker_id.eq.${userA},blocked_id.eq.${userB}),and(blocker_id.eq.${userB},blocked_id.eq.${userA})`
    );

  if (error || !data) {
    return { isBlocked: false, blockedByA: false, blockedByB: false };
  }

  const blockedByA = data.some((row) => row.blocker_id === userA && row.blocked_id === userB);
  const blockedByB = data.some((row) => row.blocker_id === userB && row.blocked_id === userA);
  return {
    isBlocked: blockedByA || blockedByB,
    blockedByA,
    blockedByB,
  };
}

export interface VerifiedParticipantContext {
  conversationId: string;
  applicationId: string | null;
  projectId: string | null;
  roleId: string | null;
  myRole: 'owner' | 'applicant' | 'member';
  myLastReadAt: string | null;
  otherParticipantId: string | null;
  otherLastReadAt: string | null;
  isBlocked: boolean;
  blockedByMe: boolean;
}

/**
 * Verifies that `userId` is an active participant in `conversationId`.
 * Returns null if the conversation does not exist or the user is not an active participant.
 */
export async function requireActiveParticipant(
  conversationId: string,
  userId: string
): Promise<VerifiedParticipantContext | null> {
  if (!isValidUuid(conversationId) || !isValidUuid(userId)) return null;

  const admin = getSupabaseAdmin();
  const { data: conv, error: convErr } = await admin
    .from('conversations')
    .select('id, application_id, project_id, role_id')
    .eq('id', conversationId)
    .maybeSingle();

  if (convErr || !conv) return null;

  const { data: participants, error: partErr } = await admin
    .from('conversation_participants')
    .select('user_id, role, is_active, last_read_at')
    .eq('conversation_id', conversationId);

  if (partErr || !participants) return null;

  const me = participants.find((p) => p.user_id === userId && p.is_active === true);
  if (!me) return null;

  const other = participants.find((p) => p.user_id !== userId && p.is_active === true) ?? null;

  let isBlocked = false;
  let blockedByMe = false;
  if (other) {
    const blockState = await getBlockStateBetween(userId, other.user_id);
    isBlocked = blockState.isBlocked;
    blockedByMe = blockState.blockedByA;
  }

  return {
    conversationId: conv.id,
    applicationId: conv.application_id,
    projectId: conv.project_id,
    roleId: conv.role_id,
    myRole: me.role as 'owner' | 'applicant' | 'member',
    myLastReadAt: me.last_read_at ?? null,
    otherParticipantId: other?.user_id ?? null,
    otherLastReadAt: other?.last_read_at ?? null,
    isBlocked,
    blockedByMe,
  };
}

/**
 * Ensures a normalized conversation + participants exist for a given applicationId,
 * after validating that `userId` is either the applicant or the project creator.
 * Also preserves any legacy rows from `application_messages` if not yet backfilled.
 */
export async function ensureConversationForApplication(
  applicationId: string,
  userId: string
): Promise<
  | { ok: true; conversationId: string; created: boolean }
  | { ok: false; status: number; error: string }
> {
  if (!isValidUuid(applicationId)) {
    return { ok: false, status: 400, error: 'Invalid application ID.' };
  }

  const admin = getSupabaseAdmin();
  const { data: appRow, error: appErr } = await admin
    .from('applications')
    .select(
      'id, applicant_id, role_id, status, created_at, role:roles_needed(id, project_id, project:organizations_or_projects(id, creator_id))'
    )
    .eq('id', applicationId)
    .maybeSingle();

  if (appErr || !appRow) {
    return { ok: false, status: 404, error: 'Application not found.' };
  }

  const roleObj = appRow.role as unknown as {
    id: string;
    project_id: string;
    project: { id: string; creator_id: string } | null;
  } | null;

  const creatorId = roleObj?.project?.creator_id;
  const applicantId = appRow.applicant_id as string;

  if (!creatorId || (userId !== applicantId && userId !== creatorId)) {
    return { ok: false, status: 403, error: 'You are not a participant in this application.' };
  }

  // Check if a conversation already exists
  const { data: existingConv } = await admin
    .from('conversations')
    .select('id')
    .eq('application_id', applicationId)
    .maybeSingle();

  if (existingConv) {
    // Ensure both participants exist
    await admin.from('conversation_participants').upsert(
      [
        { conversation_id: existingConv.id, user_id: creatorId, role: 'owner', is_active: true },
        { conversation_id: existingConv.id, user_id: applicantId, role: 'applicant', is_active: true },
      ],
      { onConflict: 'conversation_id,user_id', ignoreDuplicates: true }
    );
    return { ok: true, conversationId: existingConv.id, created: false };
  }

  // New conversation creation requires unlocked status and no block
  if (!CHAT_UNLOCKED_STATUSES.includes(appRow.status as ApplicationStatus)) {
    return {
      ok: false,
      status: 403,
      error: 'Messaging unlocks once an application is Shortlisted, Interviewing, or Accepted.',
    };
  }

  const blockState = await getBlockStateBetween(creatorId, applicantId);
  if (blockState.isBlocked) {
    return {
      ok: false,
      status: 403,
      error: 'Cannot start a new thread because one of the participants has blocked the other.',
    };
  }

  const { data: createdConv, error: createErr } = await admin
    .from('conversations')
    .insert({
      application_id: applicationId,
      project_id: roleObj?.project_id ?? null,
      role_id: appRow.role_id,
      created_by: creatorId,
    })
    .select('id')
    .single();

  if (createErr || !createdConv) {
    // Handle concurrent creation race on unique(application_id)
    if (createErr?.code === '23505') {
      const { data: raced } = await admin
        .from('conversations')
        .select('id')
        .eq('application_id', applicationId)
        .maybeSingle();
      if (raced) {
        return { ok: true, conversationId: raced.id, created: false };
      }
    }
    return {
      ok: false,
      status: 500,
      error: createErr?.message || 'Could not initialize conversation.',
    };
  }

  await admin.from('conversation_participants').upsert(
    [
      { conversation_id: createdConv.id, user_id: creatorId, role: 'owner', is_active: true },
      { conversation_id: createdConv.id, user_id: applicantId, role: 'applicant', is_active: true },
    ],
    { onConflict: 'conversation_id,user_id', ignoreDuplicates: true }
  );

  // Backfill any legacy application_messages for this application (idempotent)
  const { data: legacyMsgs } = await admin
    .from('application_messages')
    .select('id, application_id, sender_id, content, created_at')
    .eq('application_id', applicationId)
    .order('created_at', { ascending: true });

  if (legacyMsgs && legacyMsgs.length > 0) {
    await admin.from('messages').upsert(
      legacyMsgs.map((m) => ({
        id: m.id,
        conversation_id: createdConv.id,
        application_id: m.application_id,
        sender_id: m.sender_id,
        message_type: 'text',
        content: m.content,
        created_at: m.created_at,
      })),
      { onConflict: 'id', ignoreDuplicates: true }
    );
  }

  return { ok: true, conversationId: createdConv.id, created: true };
}
