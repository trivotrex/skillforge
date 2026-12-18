import { NextResponse } from 'next/server';
import {
  curatedIdToUuid,
  getCuratedCompetitionById,
  isUuid,
} from '@/lib/curatedCompetitions';
import { PROJECT_DESCRIPTION_MAX_LENGTH, PROJECT_TITLE_MAX_LENGTH } from '@/lib/projectLimits';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

export const runtime = 'nodejs';

async function upsertCuratedProject(
  admin: ReturnType<typeof getSupabaseAdmin>,
  curatedId: string,
  fallbackCreatorId: string,
  overrides: Record<string, unknown>
): Promise<{ dbId: string; error: string | null }> {
  const curated = getCuratedCompetitionById(curatedId);
  if (!curated) {
    return { dbId: curatedId, error: 'Project not found.' };
  }
  const dbId = curatedIdToUuid(curated.id);

  const basePayload: Record<string, unknown> = {
    id: dbId,
    creator_id: fallbackCreatorId,
    university_id: curated.university_id ?? null,
    title: curated.title,
    description: curated.description,
    category: curated.category,
    status: curated.status,
    application_deadline: curated.application_deadline ?? null,
    time_commitment: curated.time_commitment ?? '',
    team_size: curated.team_size ?? 4,
    is_cross_campus: curated.is_cross_campus ?? true,
    poster_url: curated.poster_url ?? null,
    cta_label: curated.cta_label ?? null,
    cta_url: curated.cta_url ?? curated.competition_meta?.registration_url ?? null,
    is_official: Boolean(curated.is_official),
    official_label: curated.official_label ?? null,
    is_pinned: Boolean(curated.is_pinned),
    ...overrides,
  };

  const attemptPayload: Record<string, unknown> = { ...basePayload };
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const { error } = await admin
      .from('organizations_or_projects')
      .upsert(attemptPayload, { onConflict: 'id' });
    if (!error) {
      return { dbId, error: null };
    }
    const msg = error.message || '';
    if (/cta_label|cta_url/i.test(msg)) {
      delete attemptPayload.cta_label;
      delete attemptPayload.cta_url;
      continue;
    }
    if (/poster_url/i.test(msg)) {
      delete attemptPayload.poster_url;
      continue;
    }
    if (/card_theme|card_effects/i.test(msg)) {
      delete attemptPayload.card_theme;
      delete attemptPayload.card_effects;
      continue;
    }
    if (/required_applicant_fields/i.test(msg)) {
      delete attemptPayload.required_applicant_fields;
      continue;
    }
    return { dbId, error: msg };
  }

  return { dbId, error: 'Could not save curated project.' };
}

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
    const [profilesRes, projectsRes, rolesRes, logsRes, committeeRes, announcementsRes] =
      await Promise.all([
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
          .select(
            '*, target_user:profiles!moderation_logs_target_user_id_fkey(id, full_name, college_email)'
          )
          .order('created_at', { ascending: false })
          .limit(100),
        admin
          .from('committee_requests')
          .select(
            '*, requester:profiles!committee_requests_user_id_fkey(id, full_name, college_email, avatar_url), university:universities(*)'
          )
          .order('created_at', { ascending: false }),
        admin
          .from('site_announcements')
          .select('*')
          .order('is_pinned', { ascending: false })
          .order('created_at', { ascending: false }),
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
      committeeRequests: committeeRes.error ? [] : committeeRes.data || [],
      announcements: announcementsRes.error ? [] : announcementsRes.data || [],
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
    | 'moderate_user'
    | 'create_official_project'
    | 'toggle_project_pin'
    | 'toggle_project_official'
    | 'review_committee_request'
    | 'create_announcement'
    | 'toggle_announcement'
    | 'delete_announcement';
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
  isPinned?: boolean;
  isOfficial?: boolean;
  officialLabel?: string | null;
  requestId?: string;
  decision?: 'approved' | 'declined';
  adminReason?: string;
  announcementId?: string;
  announcementData?: {
    title?: string;
    body?: string;
    tone?: 'info' | 'warning' | 'success' | 'urgent';
    link_label?: string | null;
    link_href?: string | null;
    is_pinned?: boolean;
    is_active?: boolean;
    expires_at?: string | null;
  };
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
        'poster_url',
        'cta_label',
        'cta_url',
        'cover_seed',
        'is_pro_highlighted',
        'is_official',
        'official_label',
        'is_pinned',
        'card_theme',
        'card_effects',
        'required_applicant_fields',
        'creator_id',
      ] as const;

      const safeUpdate: Record<string, unknown> = {};
      for (const field of allowedProjectFields) {
        if (field in body.projectData) {
          safeUpdate[field] = body.projectData[field];
        }
      }

      if (
        typeof safeUpdate.title === 'string' &&
        safeUpdate.title.trim().length > PROJECT_TITLE_MAX_LENGTH
      ) {
        return NextResponse.json(
          { error: `Project title must be ${PROJECT_TITLE_MAX_LENGTH} characters or fewer.` },
          { status: 400 }
        );
      }
      if (
        typeof safeUpdate.description === 'string' &&
        safeUpdate.description.trim().length > PROJECT_DESCRIPTION_MAX_LENGTH
      ) {
        return NextResponse.json(
          {
            error: `Project description must be ${PROJECT_DESCRIPTION_MAX_LENGTH} characters or fewer.`,
          },
          { status: 400 }
        );
      }

      let resolvedProjectId = projectId;
      if (!isUuid(projectId)) {
        const { dbId, error: curatedErr } = await upsertCuratedProject(
          admin,
          projectId,
          auth.user.id,
          safeUpdate
        );
        if (curatedErr) {
          return NextResponse.json({ error: curatedErr }, { status: 500 });
        }
        resolvedProjectId = dbId;
      } else {
        const attemptUpdate: Record<string, unknown> = { ...safeUpdate };
        let updateErr: { message?: string } | null = null;
        for (let attempt = 0; attempt < 5; attempt += 1) {
          const { error } = await admin
            .from('organizations_or_projects')
            .update(attemptUpdate)
            .eq('id', projectId);
          if (!error) {
            updateErr = null;
            break;
          }
          updateErr = error;
          const msg = error.message || '';
          if (/cta_label|cta_url/i.test(msg)) {
            delete attemptUpdate.cta_label;
            delete attemptUpdate.cta_url;
            continue;
          }
          if (/poster_url/i.test(msg)) {
            delete attemptUpdate.poster_url;
            continue;
          }
          if (/card_theme|card_effects/i.test(msg)) {
            delete attemptUpdate.card_theme;
            delete attemptUpdate.card_effects;
            continue;
          }
          if (/required_applicant_fields/i.test(msg)) {
            delete attemptUpdate.required_applicant_fields;
            continue;
          }
          break;
        }
        if (updateErr) {
          return NextResponse.json({ error: updateErr.message }, { status: 500 });
        }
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
              project_id: resolvedProjectId,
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

      return NextResponse.json({ success: true, projectId: resolvedProjectId });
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

    if (body.action === 'create_official_project') {
      const data = body.projectData;
      if (!data || !String(data.title || '').trim() || !String(data.description || '').trim()) {
        return NextResponse.json(
          { error: 'Title and description are required.' },
          { status: 400 }
        );
      }

      const creatorId = String(data.creator_id || auth.user.id).trim();
      const insertPayload = {
        creator_id: creatorId,
        university_id: data.university_id ? String(data.university_id) : null,
        title: String(data.title).trim(),
        description: String(data.description).trim(),
        category: String(data.category || 'Official Committee').trim(),
        status: 'Open',
        is_cross_campus: Boolean(data.is_cross_campus ?? true),
        time_commitment: String(data.time_commitment || 'Flexible').trim(),
        team_size: Math.max(1, Number(data.team_size) || 4),
        owner_tier: 'pro',
        is_pro_highlighted: true,
        is_official: Boolean(data.is_official ?? true),
        official_label: data.official_label ? String(data.official_label).trim() : 'Official',
        is_pinned: Boolean(data.is_pinned ?? false),
        ...(typeof data.banner_url === 'string' && data.banner_url.trim()
          ? { banner_url: data.banner_url.trim(), cover_seed: data.banner_url.trim() }
          : {}),
        ...(typeof data.poster_url === 'string' && data.poster_url.trim()
          ? { poster_url: data.poster_url.trim() }
          : {}),
        ...(typeof data.card_theme === 'string' ? { card_theme: data.card_theme } : {}),
        ...(Array.isArray(data.card_effects) ? { card_effects: data.card_effects } : {}),
      };

      let createdProject: Record<string, unknown> | null = null;
      let projErr: { message?: string } | null = null;
      const attemptPayload: Record<string, unknown> = { ...insertPayload };

      for (let attempt = 0; attempt < 4; attempt += 1) {
        const res = await admin
          .from('organizations_or_projects')
          .insert(attemptPayload)
          .select('*, creator:profiles(*), university:universities(*)')
          .single();
        if (!res.error) {
          createdProject = res.data;
          projErr = null;
          break;
        }
        projErr = res.error;
        if (/card_theme|card_effects/i.test(res.error.message || '')) {
          delete attemptPayload.card_theme;
          delete attemptPayload.card_effects;
          continue;
        }
        if (/poster_url/i.test(res.error.message || '')) {
          delete attemptPayload.poster_url;
          continue;
        }
        break;
      }

      if (projErr || !createdProject) {
        return NextResponse.json({ error: projErr?.message || 'Failed to create official project.' }, { status: 500 });
      }

      const rolesToInsert = Array.isArray(body.roles) && body.roles.length > 0
        ? body.roles.filter((r) => r.role_title?.trim())
        : [];

      let insertedRoles: unknown[] = [];
      if (rolesToInsert.length > 0) {
        const { data: rolesData, error: roleErr } = await admin
          .from('roles_needed')
          .insert(
            rolesToInsert.map((r) => ({
              project_id: createdProject.id,
              role_title: r.role_title.trim(),
              required_skills: Array.isArray(r.required_skills) ? r.required_skills : [],
              status: 'Open',
            }))
          )
          .select('*');
        if (roleErr) {
          return NextResponse.json({ error: roleErr.message }, { status: 500 });
        }
        insertedRoles = rolesData || [];
      }

      return NextResponse.json({
        success: true,
        project: { ...createdProject, roles: insertedRoles },
      });
    }

    if (body.action === 'toggle_project_pin') {
      const projectId = body.projectId?.trim();
      if (!projectId) {
        return NextResponse.json({ error: 'Missing projectId.' }, { status: 400 });
      }
      if (!isUuid(projectId)) {
        const { error } = await upsertCuratedProject(admin, projectId, auth.user.id, {
          is_pinned: Boolean(body.isPinned),
        });
        if (error) {
          return NextResponse.json({ error }, { status: 500 });
        }
        return NextResponse.json({ success: true, is_pinned: Boolean(body.isPinned), promoted: true });
      }
      const { error } = await admin
        .from('organizations_or_projects')
        .update({ is_pinned: Boolean(body.isPinned) })
        .eq('id', projectId);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ success: true, is_pinned: Boolean(body.isPinned) });
    }

    if (body.action === 'toggle_project_official') {
      const projectId = body.projectId?.trim();
      if (!projectId) {
        return NextResponse.json({ error: 'Missing projectId.' }, { status: 400 });
      }
      const nextOfficial = Boolean(body.isOfficial);
      const nextOfficialLabel = nextOfficial ? (body.officialLabel || 'Official').trim() : null;
      if (!isUuid(projectId)) {
        const { error } = await upsertCuratedProject(admin, projectId, auth.user.id, {
          is_official: nextOfficial,
          official_label: nextOfficialLabel,
        });
        if (error) {
          return NextResponse.json({ error }, { status: 500 });
        }
        return NextResponse.json({ success: true, is_official: nextOfficial, promoted: true });
      }
      const { error } = await admin
        .from('organizations_or_projects')
        .update({
          is_official: nextOfficial,
          official_label: nextOfficialLabel,
        })
        .eq('id', projectId);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ success: true, is_official: nextOfficial });
    }

    if (body.action === 'review_committee_request') {
      const requestId = body.requestId?.trim();
      const decision = body.decision;
      if (!requestId || (decision !== 'approved' && decision !== 'declined')) {
        return NextResponse.json({ error: 'Missing requestId or valid decision.' }, { status: 400 });
      }

      const { data: reqRow, error: lookupErr } = await admin
        .from('committee_requests')
        .select('*')
        .eq('id', requestId)
        .maybeSingle();

      if (lookupErr) {
        return NextResponse.json({ error: lookupErr.message }, { status: 500 });
      }
      if (!reqRow) {
        return NextResponse.json({ error: 'Committee request not found.' }, { status: 404 });
      }

      const reason =
        (body.adminReason || '').trim() ||
        (decision === 'approved'
          ? 'Approved as an official SkillForge committee.'
          : 'Declined by platform administrator.');

      const { data: updatedReq, error: updateReqErr } = await admin
        .from('committee_requests')
        .update({
          status: decision,
          admin_reason: reason,
          reviewed_by: auth.user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', requestId)
        .select(
          '*, requester:profiles!committee_requests_user_id_fkey(id, full_name, college_email, avatar_url), university:universities(*)'
        )
        .single();

      if (updateReqErr) {
        return NextResponse.json({ error: updateReqErr.message }, { status: 500 });
      }

      if (decision === 'approved') {
        await admin
          .from('profiles')
          .update({
            is_verified_committee: true,
            committee_name: reqRow.committee_name,
          })
          .eq('id', reqRow.user_id);
      }

      return NextResponse.json({ success: true, request: updatedReq });
    }

    if (body.action === 'create_announcement') {
      const ann = body.announcementData;
      if (!ann?.title?.trim() || !ann?.body?.trim()) {
        return NextResponse.json(
          { error: 'Announcement title and message are required.' },
          { status: 400 }
        );
      }

      const { data: created, error } = await admin
        .from('site_announcements')
        .insert({
          title: ann.title.trim(),
          body: ann.body.trim(),
          tone: ann.tone || 'info',
          link_label: ann.link_label?.trim() || null,
          link_href: ann.link_href?.trim() || null,
          is_pinned: Boolean(ann.is_pinned),
          is_active: ann.is_active !== false,
          expires_at: ann.expires_at || null,
          created_by: auth.user.id,
        })
        .select('*')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ success: true, announcement: created });
    }

    if (body.action === 'toggle_announcement') {
      const announcementId = body.announcementId?.trim();
      if (!announcementId || !body.announcementData) {
        return NextResponse.json({ error: 'Missing announcementId.' }, { status: 400 });
      }
      const patch: Record<string, unknown> = {};
      if ('is_active' in body.announcementData) patch.is_active = Boolean(body.announcementData.is_active);
      if ('is_pinned' in body.announcementData) patch.is_pinned = Boolean(body.announcementData.is_pinned);

      const { data: updated, error } = await admin
        .from('site_announcements')
        .update(patch)
        .eq('id', announcementId)
        .select('*')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ success: true, announcement: updated });
    }

    if (body.action === 'delete_announcement') {
      const announcementId = body.announcementId?.trim();
      if (!announcementId) {
        return NextResponse.json({ error: 'Missing announcementId.' }, { status: 400 });
      }
      const { error } = await admin
        .from('site_announcements')
        .delete()
        .eq('id', announcementId);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Unsupported admin action.' }, { status: 400 });
  } catch (err) {
    console.error('Admin manage API error:', err);
    return NextResponse.json({ error: 'Admin action failed.' }, { status: 500 });
  }
}
