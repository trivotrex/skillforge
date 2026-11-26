import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from('committee_requests')
      .select('*, university:universities(*)')
      .eq('user_id', auth.user.id)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ requests: [] });
    }

    return NextResponse.json({ requests: data || [] });
  } catch {
    return NextResponse.json({ requests: [] });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const body = (await request.json()) as {
      committeeName?: string;
      organizationType?: string;
      universityId?: string | null;
      description?: string;
      proofUrl?: string | null;
    };

    const committeeName = (body.committeeName || '').trim();
    const organizationType = (body.organizationType || 'Committee').trim();
    const description = (body.description || '').trim();
    const proofUrl = (body.proofUrl || '').trim() || null;
    const universityId =
      (body.universityId || auth.profile?.university_id || '').trim() || null;

    if (!committeeName || committeeName.length < 2) {
      return NextResponse.json(
        { error: 'Please enter the official committee or organization name.' },
        { status: 400 }
      );
    }
    if (!description || description.length < 15) {
      return NextResponse.json(
        { error: 'Please describe your committee and its campus activities (min. 15 characters).' },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdmin();

    // Prevent duplicate pending requests
    const { data: existingPending } = await admin
      .from('committee_requests')
      .select('id')
      .eq('user_id', auth.user.id)
      .eq('status', 'pending')
      .maybeSingle();

    if (existingPending) {
      return NextResponse.json(
        { error: 'You already have a pending committee admission request under review.' },
        { status: 409 }
      );
    }

    const { data: created, error } = await admin
      .from('committee_requests')
      .insert({
        user_id: auth.user.id,
        committee_name: committeeName,
        organization_type: organizationType,
        university_id: universityId,
        description,
        proof_url: proofUrl,
        status: 'pending',
      })
      .select('*, university:universities(*)')
      .single();

    if (error) {
      return NextResponse.json(
        {
          error:
            error.code === '42P01' || error.message.includes('committee_requests')
              ? 'Committee requests table is not set up yet. Run the latest SQL migration in Supabase.'
              : error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, request: created }, { status: 201 });
  } catch (err) {
    console.error('Committee request POST error:', err);
    return NextResponse.json({ error: 'Could not submit committee request.' }, { status: 500 });
  }
}
