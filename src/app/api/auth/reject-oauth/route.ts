import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isSupabaseAdminConfigured } from '@/lib/supabaseAdmin';
import { isAdminEmail } from '@/lib/admin';
import {
  isCommercialPersonalDomain,
  isDisposableEmail,
  validateCampusEmail,
  verifyUniversityLive,
} from '@/lib/universities';

export const runtime = 'nodejs';

/**
 * Cleans up newly created non-university OAuth accounts (e.g. personal @gmail.com)
 * so rejected logins cannot remain active in auth.users or public.profiles.
 */
export async function POST(request: Request) {
  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return NextResponse.json({ error: 'Authorization token required.' }, { status: 401 });
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ rejected: true, deleted: false });
  }

  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) {
      return NextResponse.json({ error: 'Invalid session token.' }, { status: 401 });
    }

    const email = (data.user.email || '').trim().toLowerCase();
    if (isAdminEmail(email)) {
      return NextResponse.json({ rejected: false, deleted: false });
    }

    const domain = email.includes('@') ? email.split('@')[1] : '';
    const syncValid = validateCampusEmail(email).isValid;
    const clearlyCommercialOrDisposable =
      isDisposableEmail(domain) || isCommercialPersonalDomain(domain);

    if (syncValid && !clearlyCommercialOrDisposable) {
      return NextResponse.json({ rejected: false, deleted: false });
    }

    if (!clearlyCommercialOrDisposable && domain) {
      const liveCheck = await verifyUniversityLive(email);
      if (liveCheck.isReal) {
        return NextResponse.json({ rejected: false, deleted: false });
      }
    }

    // Only delete accounts that have no authored campus projects or applications.
    const [projectsRes, appsRes] = await Promise.all([
      admin
        .from('organizations_or_projects')
        .select('id', { count: 'exact', head: true })
        .eq('creator_id', data.user.id),
      admin
        .from('applications')
        .select('id', { count: 'exact', head: true })
        .eq('applicant_id', data.user.id),
    ]);

    if ((projectsRes.count ?? 0) > 0 || (appsRes.count ?? 0) > 0) {
      return NextResponse.json({ rejected: true, deleted: false });
    }

    await admin.from('profiles').delete().eq('id', data.user.id);
    const { error: deleteErr } = await admin.auth.admin.deleteUser(data.user.id);
    if (deleteErr) {
      console.warn('Could not delete rejected OAuth user:', deleteErr.message);
      return NextResponse.json({ rejected: true, deleted: false });
    }

    return NextResponse.json({ rejected: true, deleted: true });
  } catch (err) {
    console.warn('reject-oauth error:', err);
    return NextResponse.json({ rejected: true, deleted: false });
  }
}
