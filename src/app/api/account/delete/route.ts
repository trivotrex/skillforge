import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin, isSupabaseAdminConfigured } from '@/lib/supabaseAdmin';
import { MEDIA_BUCKET } from '@/lib/mediaUpload';

export const runtime = 'nodejs';

interface DeleteAccountBody {
  confirmation?: string;
}

async function clearStoragePrefix(
  admin: ReturnType<typeof getSupabaseAdmin>,
  bucket: string,
  prefix: string
) {
  try {
    const { data: files, error } = await admin.storage.from(bucket).list(prefix, { limit: 100 });
    if (error || !files || files.length === 0) return;
    const paths = files
      .filter((f) => Boolean(f.name))
      .map((f) => `${prefix}/${f.name}`);
    if (paths.length > 0) {
      await admin.storage.from(bucket).remove(paths);
    }
  } catch {
    // Best-effort storage cleanup
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json(
        { error: 'Account deletion service is not configured.' },
        { status: 503 }
      );
    }

    const body = (await request.json().catch(() => null)) as DeleteAccountBody | null;
    if (body?.confirmation?.trim().toUpperCase() !== 'DELETE') {
      return NextResponse.json(
        { error: 'Please type DELETE to confirm permanent account removal.' },
        { status: 400 }
      );
    }

    const uid = auth.user.id;
    const admin = getSupabaseAdmin();

    // 1. Best-effort cleanup of uploaded user media in skillforge-media
    await Promise.all([
      clearStoragePrefix(admin, MEDIA_BUCKET, uid),
      clearStoragePrefix(admin, MEDIA_BUCKET, `avatars/${uid}`),
      clearStoragePrefix(admin, MEDIA_BUCKET, `banners/${uid}`),
      clearStoragePrefix(admin, MEDIA_BUCKET, `cvs/${uid}`),
    ]);

    // 2. Delete profile row (cascades user-owned projects, applications, invitations, etc.)
    const { error: profileErr } = await admin.from('profiles').delete().eq('id', uid);
    if (profileErr) {
      return NextResponse.json(
        { error: profileErr.message || 'Could not delete profile record.' },
        { status: 500 }
      );
    }

    // 3. Delete Supabase Auth user
    const { error: authErr } = await admin.auth.admin.deleteUser(uid);
    if (authErr) {
      return NextResponse.json(
        { error: authErr.message || 'Could not remove authentication account.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error('Account deletion error:', err);
    return NextResponse.json(
      { error: 'Failed to delete account. Please contact support.' },
      { status: 500 }
    );
  }
}
