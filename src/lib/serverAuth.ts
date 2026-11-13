import type { User } from '@supabase/supabase-js';
import type { Profile } from '@/types/database';
import { getSupabaseAdmin } from './supabaseAdmin';

export interface RequestUser {
  user: User;
  profile: Profile | null;
}

export async function getRequestUser(request: Request): Promise<RequestUser | null> {
  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;

  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) return null;

    const { data: profile } = await admin
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    return {
      user: data.user,
      profile: (profile as Profile | null) ?? null,
    };
  } catch {
    return null;
  }
}
