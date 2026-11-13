import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { normalizeTier } from '@/lib/subscription';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  if (process.env.NEXT_PUBLIC_ENABLE_DEMO_TIER_SWITCH !== 'true') {
    return NextResponse.json({ error: 'Demo tier switching is disabled.' }, { status: 404 });
  }

  const auth = await getRequestUser(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { tier?: string };
  const tier = normalizeTier(body.tier);
  const admin = getSupabaseAdmin();

  const { error } = await admin
    .from('profiles')
    .update({
      subscription_tier: tier,
      subscription_updated_at: new Date().toISOString(),
      subscription_expires_at: tier === 'free' ? null : null,
    })
    .eq('id', auth.user.id);

  if (error) throw error;

  await admin
    .from('organizations_or_projects')
    .update({ owner_tier: tier, is_pro_highlighted: tier === 'pro' })
    .eq('creator_id', auth.user.id);

  return NextResponse.json({ ok: true, tier });
}
