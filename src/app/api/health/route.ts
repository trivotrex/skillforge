import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabaseClient';
import { isSupabaseAdminConfigured } from '@/lib/supabaseAdmin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(
    {
      status: 'ok',
      timestamp: new Date().toISOString(),
      checks: {
        supabasePublic: isSupabaseConfigured(),
        supabaseAdmin: isSupabaseAdminConfigured(),
        email: Boolean(process.env.RESEND_API_KEY),
        payments: Boolean(
          process.env.BAYARGG_API_KEY && process.env.BAYARGG_WEBHOOK_SECRET
        ),
      },
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}
