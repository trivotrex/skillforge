import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const fallbackUrl = 'https://tcahgsqthimjpqwiyjan.supabase.co';

let adminClient: SupabaseClient | null = null;

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL || fallbackUrl) &&
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/**
 * Server-only Supabase client. Never import this from a Client Component.
 * The service-role key bypasses RLS and is required for payment writes.
 */
export function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || fallbackUrl;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      'Payment backend is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'
    );
  }

  if (!adminClient) {
    adminClient = createClient(url, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return adminClient;
}
