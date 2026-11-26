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
    const [profilesRes, projectsRes, rolesRes] = await Promise.all([
      admin
        .from('profiles')
        .select('*, university:universities(*)')
        .order('created_at', { ascending: false }),
      admin
        .from('organizations_or_projects')
        .select('*, creator:profiles(*), university:universities(*)')
        .order('created_at', { ascending: false }),
      admin.from('roles_needed').select('*'),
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
    | 'update_profile';
  projectId?: string;
  profileId?: string;
  newOwnerId?: string;
  projectData?: Record<string, unknown>;
  roles?: AdminRolePayload[];
  deletedRoleIds?: string[];
  profileData?: Record<string, unknown>;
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

    return NextResponse.json({ error: 'Unsupported admin action.' }, { status: 400 });
  } catch (err) {
    console.error('Admin manage API error:', err);
    return NextResponse.json({ error: 'Admin action failed.' }, { status: 500 });
  }
}
