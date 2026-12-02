import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { isValidUuid } from '@/lib/chatServer';

export const runtime = 'nodejs';

/**
 * GET /api/admin/chat-reports
 * - Without query params: lists reported chat incidents & recent audit logs (admin only).
 * - With `?conversationId=<uuid>&reportId=<uuid>`: logs moderator access in `admin_audit_logs`
 *   BEFORE returning the reported conversation's messages for dispute review.
 */
export async function GET(request: Request) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    if (!auth.isAdmin) {
      return NextResponse.json({ error: 'Admin privileges required.' }, { status: 403 });
    }

    const admin = getSupabaseAdmin();
    const url = new URL(request.url);
    const conversationId = url.searchParams.get('conversationId');
    const reportId = url.searchParams.get('reportId');

    if (conversationId) {
      if (!isValidUuid(conversationId)) {
        return NextResponse.json({ error: 'Invalid conversationId.' }, { status: 400 });
      }
      if (reportId && !isValidUuid(reportId)) {
        return NextResponse.json({ error: 'Invalid reportId.' }, { status: 400 });
      }

      // Mandatory audit trail entry before reading a reported thread
      const { error: auditErr } = await admin.from('admin_audit_logs').insert({
        admin_id: auth.user.id,
        conversation_id: conversationId,
        report_id: reportId || null,
        action: 'view_reported_thread',
      });

      if (auditErr) {
        return NextResponse.json(
          { error: `Failed to record admin audit log: ${auditErr.message}` },
          { status: 500 }
        );
      }

      const { data: messages, error: msgErr } = await admin
        .from('messages')
        .select(
          'id, conversation_id, sender_id, message_type, content, attachment_path, attachment_name, attachment_mime, attachment_size, created_at, sender:profiles(id, full_name, college_email)'
        )
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
        .limit(200);

      if (msgErr) {
        return NextResponse.json({ error: msgErr.message }, { status: 500 });
      }

      return NextResponse.json({
        conversationId,
        reportId: reportId || null,
        auditLogged: true,
        messages: messages || [],
      });
    }

    const [reportsRes, auditRes] = await Promise.all([
      admin
        .from('chat_reports')
        .select(
          '*, reporter:profiles!chat_reports_reporter_id_fkey(id, full_name, college_email), reported_user:profiles!chat_reports_reported_user_id_fkey(id, full_name, college_email)'
        )
        .order('created_at', { ascending: false })
        .limit(100),
      admin
        .from('admin_audit_logs')
        .select('*, admin:profiles!admin_audit_logs_admin_id_fkey(id, full_name, college_email)')
        .order('accessed_at', { ascending: false })
        .limit(100),
    ]);

    return NextResponse.json({
      reports: reportsRes.error ? [] : reportsRes.data || [],
      auditLogs: auditRes.error ? [] : auditRes.data || [],
    });
  } catch (err) {
    console.error('GET /api/admin/chat-reports error:', err);
    return NextResponse.json({ error: 'Could not load chat reports.' }, { status: 500 });
  }
}
