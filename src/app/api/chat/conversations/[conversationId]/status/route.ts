import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { requireActiveParticipant } from '@/lib/chatServer';
import type { ApplicationStatus } from '@/types/database';

export const runtime = 'nodejs';

const ALLOWED_OWNER_STATUSES: ApplicationStatus[] = [
  'Pending',
  'Shortlisted',
  'Interviewing',
  'Accepted',
  'Declined',
];

/**
 * POST /api/chat/conversations/[conversationId]/status
 * Allows the project owner to update the linked application's status directly
 * from the pinned chat header and inserts a clean system timeline message.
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
    if (!participant || !participant.applicationId) {
      return NextResponse.json(
        { error: 'Conversation or linked application not found.' },
        { status: 404 }
      );
    }

    const body = (await request.json().catch(() => null)) as { status?: string } | null;
    const nextStatus = body?.status as ApplicationStatus | undefined;

    if (!nextStatus || !ALLOWED_OWNER_STATUSES.includes(nextStatus)) {
      return NextResponse.json(
        { error: 'Invalid status. Allowed: Pending, Shortlisted, Interviewing, Accepted, Declined.' },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdmin();
    const { data: appRow, error: appErr } = await admin
      .from('applications')
      .select('id, role_id, status, role:roles_needed(id, project_id, project:organizations_or_projects(id, creator_id))')
      .eq('id', participant.applicationId)
      .single();

    if (appErr || !appRow) {
      return NextResponse.json({ error: 'Linked application not found.' }, { status: 404 });
    }

    const roleObj = appRow.role as unknown as {
      id: string;
      project_id: string;
      project: { id: string; creator_id: string } | null;
    } | null;

    if (roleObj?.project?.creator_id !== auth.user.id && !auth.isAdmin) {
      return NextResponse.json(
        { error: 'Only the project owner can update application status.' },
        { status: 403 }
      );
    }

    const previousStatus = appRow.status as ApplicationStatus;
    if (previousStatus === nextStatus) {
      return NextResponse.json({ status: nextStatus, systemMessage: null });
    }

    const { error: updateErr } = await admin
      .from('applications')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', appRow.id);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    // Cascade role Filled/Open status consistently with dashboard review actions
    if (nextStatus === 'Accepted' && appRow.role_id) {
      await admin.from('roles_needed').update({ status: 'Filled' }).eq('id', appRow.role_id);
    } else if (previousStatus === 'Accepted' && appRow.role_id) {
      const { data: stillAccepted } = await admin
        .from('applications')
        .select('id')
        .eq('role_id', appRow.role_id)
        .eq('status', 'Accepted')
        .limit(1);
      if (!stillAccepted || stillAccepted.length === 0) {
        await admin.from('roles_needed').update({ status: 'Open' }).eq('id', appRow.role_id);
      }
    }

    // Insert clean system message into the chat timeline
    const systemContent = `Status updated to ${nextStatus}`;
    const { data: systemMessage, error: msgErr } = await admin
      .from('messages')
      .insert({
        conversation_id: conversationId,
        application_id: appRow.id,
        sender_id: auth.user.id,
        message_type: 'system',
        content: systemContent,
        metadata: {
          event: 'status_updated',
          previous_status: previousStatus,
          new_status: nextStatus,
        },
      })
      .select(
        'id, conversation_id, application_id, sender_id, message_type, content, attachment_path, attachment_name, attachment_mime, attachment_size, metadata, created_at, sender:profiles(id, full_name, avatar_url, college_email)'
      )
      .single();

    if (msgErr) {
      console.error('Failed to insert status system message:', msgErr);
    }

    return NextResponse.json({
      status: nextStatus,
      systemMessage: systemMessage ?? null,
    });
  } catch (err) {
    console.error('POST status update error:', err);
    return NextResponse.json({ error: 'Could not update status.' }, { status: 500 });
  }
}
