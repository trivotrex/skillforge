import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const auth = await getRequestUser(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('profiles')
    .update({
      subscription_tier: 'free',
      subscription_expires_at: null,
      subscription_updated_at: new Date().toISOString(),
    })
    .eq('id', auth.user.id);

  if (error) throw error;

  await admin
    .from('organizations_or_projects')
    .update({ owner_tier: 'free', is_pro_highlighted: false })
    .eq('creator_id', auth.user.id);

  return NextResponse.json({ ok: true, tier: 'free' });
}
