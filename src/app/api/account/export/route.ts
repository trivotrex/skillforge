import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin, isSupabaseAdminConfigured } from '@/lib/supabaseAdmin';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json(
        { error: 'Data export requires server database configuration.' },
        { status: 503 }
      );
    }

    const uid = auth.user.id;
    const admin = getSupabaseAdmin();

    const [
      profileRes,
      projectsRes,
      applicationsRes,
      invitationsRes,
      paymentsRes,
      vouchesRes,
      messagesRes,
    ] = await Promise.all([
      admin.from('profiles').select('*, university:universities(*)').eq('id', uid).maybeSingle(),
      admin.from('organizations_or_projects').select('*, roles:roles_needed(*)').eq('creator_id', uid),
      admin.from('applications').select('*').eq('applicant_id', uid),
      admin
        .from('invitations')
        .select('*')
        .or(`candidate_id.eq.${uid},inviter_id.eq.${uid}`),
      admin.from('payment_transactions').select('*').eq('user_id', uid),
      admin
        .from('project_vouches')
        .select('*')
        .or(`voucher_id.eq.${uid},vouchee_id.eq.${uid}`),
      admin.from('messages').select('id, conversation_id, message_type, content, attachment_name, created_at').eq('sender_id', uid),
    ]);

    const exportPayload = {
      exported_at: new Date().toISOString(),
      service: 'SkillForge (skillforge.my.id)',
      regulation: 'UU PDP Personal Data Portability Export',
      user: {
        id: auth.user.id,
        email: auth.user.email ?? null,
      },
      profile: profileRes.data ?? null,
      projects: projectsRes.data ?? [],
      applications: applicationsRes.data ?? [],
      invitations: invitationsRes.data ?? [],
      payment_transactions: paymentsRes.data ?? [],
      vouches: vouchesRes.error ? [] : vouchesRes.data ?? [],
      sent_messages: messagesRes.error ? [] : messagesRes.data ?? [],
    };

    return new NextResponse(JSON.stringify(exportPayload, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': 'attachment; filename="skillforge-data-export.json"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('Data export error:', err);
    return NextResponse.json(
      { error: 'Failed to export personal data.' },
      { status: 500 }
    );
  }
}
