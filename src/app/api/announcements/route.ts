import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from('site_announcements')
      .select('*')
      .eq('is_active', true)
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(5);

    if (error) {
      // Gracefully return empty if migration hasn't been applied yet
      return NextResponse.json({ announcements: [] });
    }

    const now = Date.now();
    const active = (data || []).filter(
      (item) => !item.expires_at || new Date(item.expires_at).getTime() > now
    );

    return NextResponse.json({ announcements: active });
  } catch {
    return NextResponse.json({ announcements: [] });
  }
}
