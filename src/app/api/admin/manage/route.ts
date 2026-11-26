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
    if (!auth.isAdmin) {
      return NextResponse.json({ error: 'Admin privileges required.' }, { status: 403 });
    }

    const admin = getSupabaseAdmin();
    const [profilesRes, projectsRes, rolesRes, logsRes] = await Promise.all([
      admin
        .from('profiles')
        .select('*, university:universities(*)')
        .order('created_at', { ascending: false }),
      admin
        .from('organizations_or_projects')
        .select('*, creator:profiles(*), university:universities(*)')
        .order('created_at', { ascending: false }),
      admin.from('roles_needed').select('*'),
      admin
        .from('moderation_logs')
        .select('*, target_user:profiles!moderation_logs_target_user_id_fkey(id, full_name, college_email)')
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

    if (profilesRes.error) {
      return NextResponse.json({ error: profilesRes.error.message }, { status: 500 });
    }
    if (projectsRes.error) {
      return NextResponse.json({ error: projectsRes.error.message }, { status: 500 });
    }

    const roles = rolesRes.data || [];
    const projects = (projectsRes.data || []).map((proj) => ({
      ...proj,
      roles: roles.filter((r) => r.project_id === proj.id),
    }));

    return NextResponse.json({
      profiles: profilesRes.data || [],
      projects,
      moderationLogs: logsRes.error ? [] : logsRes.data || [],
    });
  } catch (err) {
    console.error('Admin overview GET error:', err);
    return NextResponse.json({ error: 'Could not load admin overview.' }, { status: 500 });
  }
}

interface AdminRolePayload {
  id?: string;
  isNew?: boolean;
  role_title: string;
  required_skills: string[];
  status: 'Open' | 'Filled';
}

interface AdminManageBody {
  action:
    | 'update_project'
    | 'delete_project'
    | 'transfer_project'
    | 'update_profile'
    | 'moderate_user';
  projectId?: string;
  profileId?: string;
  newOwnerId?: string;
  projectData?: Record<string, unknown>;
  roles?: AdminRolePayload[];
  deletedRoleIds?: string[];
  profileData?: Record<string, unknown>;
  moderationAction?: 'warn' | 'restrict' | 'suspend' | 'ban' | 'restore';
  reasonCode?: string;
  reasonText?: string;
  durationHours?: number | null;
  restrictedActions?: string[];
}

export async function POST(request: Request) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    if (!auth.isAdmin) {
      return NextResponse.json({ error: 'Admin privileges required.' }, { status: 403 });
    }

    const body = (await request.json()) as AdminManageBody;
    const admin = getSupabaseAdmin();

    if (body.action === 'update_project') {
      const projectId = body.projectId?.trim();
      if (!projectId || !body.projectData) {
        return NextResponse.json({ error: 'Missing projectId or projectData.' }, { status: 400 });
      }

      const allowedProjectFields = [
        'title',
        'description',
        'category',
        'status',
        'application_deadline',
        'time_commitment',
        'team_size',
        'is_cross_campus',
        'banner_url',
        'cover_seed',
        'is_pro_highlighted',
      ] as const;

      const safeUpdate: Record<string, unknown> = {};
      for (const field of allowedProjectFields) {
        if (field in body.projectData) {
          safeUpdate[field] = body.projectData[field];
        }
      }

      const { error: updateErr } = await admin
        .from('organizations_or_projects')
        .update(safeUpdate)
        .eq('id', projectId);

      if (updateErr) {
        return NextResponse.json({ error: updateErr.message }, { status: 500 });
      }

      if (Array.isArray(body.deletedRoleIds) && body.deletedRoleIds.length > 0) {
        const { error: delErr } = await admin
          .from('roles_needed')
          .delete()
          .in('id', body.deletedRoleIds);
        if (delErr) {
          return NextResponse.json({ error: delErr.message }, { status: 500 });
        }
      }

      if (Array.isArray(body.roles)) {
        for (const role of body.roles) {
          if (role.isNew || !role.id) {
            const { error: insertErr } = await admin.from('roles_needed').insert({
              project_id: projectId,
              role_title: role.role_title,
              required_skills: role.required_skills,
              status: role.status,
            });
            if (insertErr) {
              return NextResponse.json({ error: insertErr.message }, { status: 500 });
            }
          } else {
            const { error: roleErr } = await admin
              .from('roles_needed')
              .update({
                role_title: role.role_title,
                required_skills: role.required_skills,
                status: role.status,
              })
              .eq('id', role.id);
            if (roleErr) {
              return NextResponse.json({ error: roleErr.message }, { status: 500 });
            }
          }
        }
      }

      return NextResponse.json({ success: true });
    }

    if (body.action === 'delete_project') {
      const projectId = body.projectId?.trim();
      if (!projectId) {
        return NextResponse.json({ error: 'Missing projectId.' }, { status: 400 });
      }
      const { error } = await admin
        .from('organizations_or_projects')
        .delete()
        .eq('id', projectId);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ success: true });
    }

    if (body.action === 'transfer_project') {
      const projectId = body.projectId?.trim();
      const newOwnerId = body.newOwnerId?.trim();
      if (!projectId || !newOwnerId) {
        return NextResponse.json({ error: 'Missing projectId or newOwnerId.' }, { status: 400 });
      }
      const { error } = await admin
        .from('organizations_or_projects')
        .update({ creator_id: newOwnerId })
        .eq('id', projectId);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ success: true });
    }

    if (body.action === 'update_profile') {
      const profileId = body.profileId?.trim();
      if (!profileId || !body.profileData) {
        return NextResponse.json({ error: 'Missing profileId or profileData.' }, { status: 400 });
      }

      const allowedProfileFields = [
        'full_name',
        'major',
        'faculty',
        'cohort_year',
        'bio',
        'skill_tags',
        'portfolio_url',
        'linkedin_url',
        'github_url',
        'is_available_for_workmates',
        'subscription_tier',
      ] as const;

      const safeUpdate: Record<string, unknown> = {};
      for (const field of allowedProfileFields) {
        if (field in body.profileData) {
          safeUpdate[field] = body.profileData[field];
        }
      }

      const { data: updated, error } = await admin
        .from('profiles')
        .update(safeUpdate)
        .eq('id', profileId)
        .select('*, university:universities(*)')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ success: true, profile: updated });
    }

    if (body.action === 'moderate_user') {
      const targetUserId = body.profileId?.trim();
      const modAction = body.moderationAction;
      if (!targetUserId || !modAction) {
        return NextResponse.json(
          { error: 'Missing profileId or moderationAction.' },
          { status: 400 }
        );
      }
      if (targetUserId === auth.user.id) {
        return NextResponse.json(
          { error: 'You cannot apply moderation actions to your own admin account.' },
          { status: 400 }
        );
      }

      const reasonCode = (body.reasonCode || 'custom').trim();
      const reasonText =
        (body.reasonText || '').trim() ||
        (modAction === 'restore'
          ? 'Account restored to active standing by administrator.'
          : 'Administrative moderation action applied.');

      const durationHours =
        typeof body.durationHours === 'number' && body.durationHours > 0
          ? Math.round(body.durationHours)
          : null;
      const expiresAt =
        (modAction === 'suspend' || modAction === 'restrict') && durationHours
          ? new Date(Date.now() + durationHours * 60 * 60 * 1000).toISOString()
          : null;

      const { data: existingProfile } = await admin
        .from('profiles')
        .select('warning_count')
        .eq('id', targetUserId)
        .maybeSingle();

      const currentWarnings = Number(existingProfile?.warning_count ?? 0);
      const validScopes = ['post_project', 'apply_role', 'send_message'];
      const restrictedActions =
        modAction === 'restrict' && Array.isArray(body.restrictedActions)
          ? body.restrictedActions.filter((a) => validScopes.includes(a))
          : [];

      let profileUpdate: Record<string, unknown>;
      if (modAction === 'warn') {
        profileUpdate = {
          account_status: 'warned',
          moderation_reason: reasonText,
          moderation_until: null,
          warning_count: currentWarnings + 1,
          last_warned_at: new Date().toISOString(),
          restricted_actions: [],
        };
      } else if (modAction === 'restrict') {
        profileUpdate = {
          account_status: 'restricted',
          moderation_reason: reasonText,
          moderation_until: expiresAt,
          restricted_actions:
            restrictedActions.length > 0 ? restrictedActions : ['post_project', 'apply_role'],
        };
      } else if (modAction === 'suspend') {
        profileUpdate = {
          account_status: 'suspended',
          moderation_reason: reasonText,
          moderation_until: expiresAt,
          restricted_actions: ['post_project', 'apply_role', 'send_message'],
        };
      } else if (modAction === 'ban') {
        profileUpdate = {
          account_status: 'banned',
          moderation_reason: reasonText,
          moderation_until: null,
          restricted_actions: ['post_project', 'apply_role', 'send_message'],
        };
      } else {
        profileUpdate = {
          account_status: 'active',
          moderation_reason: null,
          moderation_until: null,
          restricted_actions: [],
        };
      }

      const { data: updatedProfile, error: updateErr } = await admin
        .from('profiles')
        .update(profileUpdate)
        .eq('id', targetUserId)
        .select('*, university:universities(*)')
        .single();

      if (updateErr) {
        return NextResponse.json(
          {
            error:
              updateErr.message.includes('account_status') ||
              updateErr.code === '42703' ||
              updateErr.code === 'PGRST204'
                ? 'Moderation columns not found yet. Run the moderation SQL migration in Supabase SQL Editor first.'
                : updateErr.message,
          },
          { status: 500 }
        );
      }

      // Sync Supabase Auth ban state for hard bans / unbans
      if (modAction === 'ban') {
        await admin.auth.admin
          .updateUserById(targetUserId, { ban_duration: '876000h' })
          .catch(() => undefined);
      } else if (modAction === 'restore') {
        await admin.auth.admin
          .updateUserById(targetUserId, { ban_duration: 'none' })
          .catch(() => undefined);
      }

      // Best-effort audit log insert
      const { data: logRow } = await admin
        .from('moderation_logs')
        .insert({
          target_user_id: targetUserId,
          admin_id: auth.user.id,
          action: modAction,
          reason_code: reasonCode,
          reason_text: reasonText,
          duration_hours: durationHours,
          restricted_actions: restrictedActions,
          expires_at: expiresAt,
        })
        .select('*, target_user:profiles!moderation_logs_target_user_id_fkey(id, full_name, college_email)')
        .maybeSingle();

      return NextResponse.json({
        success: true,
        profile: updatedProfile,
        log: logRow ?? null,
      });
    }

    return NextResponse.json({ error: 'Unsupported admin action.' }, { status: 400 });
  } catch (err) {
    console.error('Admin manage API error:', err);
    return NextResponse.json({ error: 'Admin action failed.' }, { status: 500 });
  }
}
