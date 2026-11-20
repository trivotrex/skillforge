import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  Profile,
  Project,
  RoleNeeded,
  Application,
  Invitation,
  ProjectWithRoles,
  ApplicationWithDetails,
  ProjectCategory,
  ProjectStatus,
  RoleStatus,
  ApplicationStatus,
  InvitationStatus,
  University,
  ApplicationMessage,
  SubscriptionTier,
  PaymentTransaction,
  NotificationPreferences,
  ProjectVouch,
  TrustSummary,
} from '@/types/database';
import { normalizeTier, subscriptionStorageKeyFor } from './subscription';
import { INITIAL_VOUCHES, computeTrustSummary } from './vouch';
import {
  INITIAL_PROFILES,
  INITIAL_PROJECTS,
  INITIAL_ROLES,
  INITIAL_APPLICATIONS,
  INITIAL_INVITATIONS,
  INITIAL_CREATOR_PROFILES,
} from './initialData';
import { PRESEEDED_UNIVERSITIES, resolveUniversityByEmail } from './universities';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  'https://tcahgsqthimjpqwiyjan.supabase.co';

const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRjYWhnc3F0aGltanBxd2l5amFuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE5MDAwMzAsImV4cCI6MjEwNzQ3NjAzMH0.vdbj8N7_8NXNVZhf90mLV8FK5v1I0Mzsu2N5Ba-N2cc';

export const isSupabaseConfigured = (): boolean => {
  return (
    Boolean(supabaseUrl) &&
    Boolean(supabaseAnonKey) &&
    !supabaseUrl.includes('placeholder') &&
    supabaseUrl.startsWith('https://')
  );
};

// Singleton Supabase client instance (used when configured)
export const supabase: SupabaseClient = createClient(
  supabaseUrl,
  supabaseAnonKey
);

// Helper to format WhatsApp contact link
export function getWhatsAppChatUrl(rawNumber: string, message?: string): string {
  if (!rawNumber) return '';
  // Clean non-digits
  let cleaned = rawNumber.replace(/[^0-9]/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.slice(1);
  }
  const encodedMsg = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${cleaned}${encodedMsg}`;
}

// Translate Supabase / Postgres errors from status updates into actionable copy.
export function describeApplicationError(err: unknown): string {
  const dbErr = err as { code?: string; message?: string; details?: string } | null;
  if (dbErr?.code === '23514') {
    return 'This status is not yet allowed by the database. Apply supabase/migration_application_status_and_withdraw.sql, then retry.';
  }
  return dbErr?.message || 'Something went wrong while updating this application. Please try again.';
}

/** True when the database schema has not received an optional column yet. */
function isMissingColumnError(err: unknown, column: string): boolean {
  const dbErr = err as { code?: string; message?: string; details?: string } | null;
  if (!dbErr) return false;
  const text = `${dbErr.message ?? ''} ${dbErr.details ?? ''}`;
  return (
    (dbErr.code === '42703' || dbErr.code === 'PGRST204' || /column/i.test(text)) &&
    new RegExp(column, 'i').test(text)
  );
}

/** The instant demo switch writes this locally, even before a DB migration. */
function readLocalTierFor(userId?: string | null): SubscriptionTier | null {
  if (!userId || typeof window === 'undefined') return null;
  if (process.env.NEXT_PUBLIC_ENABLE_DEMO_TIER_SWITCH !== 'true') return null;
  try {
    const raw = window.localStorage.getItem(subscriptionStorageKeyFor(userId));
    return raw ? normalizeTier(raw) : null;
  } catch {
    return null;
  }
}

/** Locally cached avatar/banner fallback when optional DB columns lag behind. */
function readLocalMediaFor(userId?: string | null): { avatar_url?: string; banner_url?: string } | null {
  if (!userId || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`skillforge_profile_media_${userId}`);
    return raw ? (JSON.parse(raw) as { avatar_url?: string; banner_url?: string }) : null;
  } catch {
    return null;
  }
}

function withProfileMedia<T extends { id?: string; avatar_url?: string; banner_url?: string } | null | undefined>(
  profile: T
): T {
  if (!profile?.id) return profile;
  const local = readLocalMediaFor(profile.id);
  if (!local) return profile;
  return {
    ...profile,
    avatar_url: profile.avatar_url || local.avatar_url || '',
    banner_url: profile.banner_url || local.banner_url || '',
  };
}

/** Resolve the effective owner tier and Pro highlight for a project row. */
function withOwnerTier<T extends { creator_id: string; owner_tier?: SubscriptionTier; is_pro_highlighted?: boolean; creator?: Profile | null }>(
  project: T
): T & { owner_tier: SubscriptionTier; is_pro_highlighted: boolean } {
  const localTier = readLocalTierFor(project.creator_id);
  const storedTier = normalizeTier(project.owner_tier ?? project.creator?.subscription_tier);
  const tier = localTier ?? storedTier;
  return {
    ...project,
    creator: project.creator ? withProfileMedia(project.creator) : project.creator,
    owner_tier: tier,
    is_pro_highlighted: localTier
      ? localTier === 'pro'
      : Boolean(project.is_pro_highlighted || storedTier === 'pro'),
  };
}

const FILLER_TITLE = /^(test\b|aaa+\b|asdf|qwerty)|qa flow|image testing/i;
const FILLER_BODY = /automated qa flow|do not apply unless you are the qa applicant/i;

function isFillerText(value?: string | null): boolean {
  return Boolean(value && FILLER_TITLE.test(value.trim()));
}

function isFillerProject(project?: Pick<Project, 'title' | 'description'> | null): boolean {
  if (!project) return false;
  return isFillerText(project.title) || FILLER_BODY.test(project.description ?? '');
}

function isFillerRole(role?: Pick<RoleNeeded, 'role_title'> | null): boolean {
  return Boolean(role && isFillerText(role.role_title));
}

function withoutFillerRoles(project: ProjectWithRoles): ProjectWithRoles {
  return { ...project, roles: project.roles.filter((role) => !isFillerRole(role)) };
}

// ============================================================================
// IN-MEMORY / LOCAL STORAGE CLIENT (FALLBACK & ZERO-CONFIG DEMO)
// ============================================================================
const STORAGE_KEY_PROFILES = 'skillforge_profiles';
const STORAGE_KEY_PROJECTS = 'skillforge_projects';
const STORAGE_KEY_ROLES = 'skillforge_roles';
const STORAGE_KEY_APPLICATIONS = 'skillforge_applications';
const STORAGE_KEY_INVITATIONS = 'skillforge_invitations';
const STORAGE_KEY_APP_MESSAGES = 'skillforge_app_messages';
const STORAGE_KEY_VOUCHES = 'skillforge_vouches';
const STORAGE_KEY_NOTIFICATION_PREFS = 'skillforge_notification_prefs';

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  email_shortlist: true,
  email_messages: true,
  email_invites: true,
  email_weekly_digest: false,
};

function enrichProfileWithVouches(profile: Profile, vouches: ProjectVouch[]): Profile {
  const userVouches = vouches.filter((v) => v.vouchee_id === profile.id);
  const summary = computeTrustSummary(userVouches, profile.skill_tags ?? []);
  return {
    ...profile,
    trust_score: summary.trustScore,
    vouch_count: summary.vouchCount,
    verified_skills: summary.verifiedSkills,
  };
}

function getLocalItem<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function setLocalItem<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.error('Error saving to localStorage', err);
  }
}

// ============================================================================
// DATA SERVICE LAYER (SUPABASE + FALLBACK)
// ============================================================================
export const dataService = {
  // Universities
  async getUniversities(): Promise<University[]> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.from('universities').select('*').order('name');
      if (!error && data && data.length > 0) return data;
    }
    return PRESEEDED_UNIVERSITIES;
  },

  // Profiles
  async getProfile(userId: string): Promise<Profile | null> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*, university:universities(*)')
        .eq('id', userId)
        .single();
      if (error && error.code !== 'PGRST116') {
        console.error('Supabase getProfile error:', error);
      }
      return data ? withProfileMedia(data as Profile) : null;
    }

    const profiles = getLocalItem<Profile[]>(STORAGE_KEY_PROFILES, INITIAL_PROFILES);
    const found = profiles.find((p) => p.id === userId) || null;
    return found ? withProfileMedia(found) : null;
  },

  async upsertProfile(profile: Partial<Profile> & { id: string }): Promise<Profile> {
    // Auto-detect university from college email if not explicitly provided
    let univ = profile.university;
    let univId = profile.university_id;
    if (!univId && profile.college_email) {
      const detected = resolveUniversityByEmail(profile.college_email);
      if (detected) {
        univ = detected;
        univId = detected.id;
      }
    }

    const enrichedProfile = {
      ...profile,
      university_id: univId,
      university: univ,
    };

    if (isSupabaseConfigured()) {
      const dbPayload: Record<string, unknown> = { ...enrichedProfile };
      delete dbPayload.university;

      // Optional columns can lag behind a deployment. Drop the missing one and
      // retry so a profile save never fails just because a migration is pending.
      const optionalColumns = ['avatar_url', 'banner_url', 'subscription_tier'];
      for (let attempt = 0; attempt <= optionalColumns.length; attempt += 1) {
        const updatePayload = { ...dbPayload };
        delete updatePayload.id;
        const { data: updatedRows, error: updateError } = await supabase
          .from('profiles')
          .update(updatePayload)
          .eq('id', profile.id)
          .select('*, university:universities(*)');

        if (!updateError && Array.isArray(updatedRows) && updatedRows.length > 0) {
          return updatedRows[0];
        }

        const primaryError = updateError;
        if (primaryError) {
          const missing = optionalColumns.find(
            (column) => column in dbPayload && isMissingColumnError(primaryError, column)
          );
          if (missing) {
            delete dbPayload[missing];
            continue;
          }
        }

        const { data, error } = await supabase
          .from('profiles')
          .upsert(dbPayload)
          .select('*, university:universities(*)')
          .single();
        if (!error) return data;

        const missing = optionalColumns.find(
          (column) => column in dbPayload && isMissingColumnError(error, column)
        );
        if (!missing) throw error;
        delete dbPayload[missing];
      }
      throw new Error('Could not save profile after removing unsupported columns.');
    }

    const profiles = getLocalItem<Profile[]>(STORAGE_KEY_PROFILES, INITIAL_PROFILES);
    const existingIndex = profiles.findIndex((p) => p.id === profile.id);
    let updated: Profile;

    if (existingIndex >= 0) {
      updated = { ...profiles[existingIndex], ...enrichedProfile };
      profiles[existingIndex] = updated;
    } else {
      updated = {
        id: profile.id,
        full_name: profile.full_name || '',
        college_email: profile.college_email || '',
        university_id: univId,
        university: univ,
        major: profile.major || '',
        faculty: profile.faculty || '',
        cohort_year: profile.cohort_year || 2024,
        skill_tags: profile.skill_tags || [],
        bio: profile.bio || '',
        portfolio_url: profile.portfolio_url || '',
        avatar_url: profile.avatar_url || '',
        banner_url: profile.banner_url || '',
        whatsapp_number: profile.whatsapp_number || '',
        telegram_handle: profile.telegram_handle || '',
        linkedin_url: profile.linkedin_url || '',
        github_url: profile.github_url || '',
        is_available_for_workmates: profile.is_available_for_workmates ?? true,
        created_at: new Date().toISOString(),
      };
      profiles.push(updated);
    }

    setLocalItem(STORAGE_KEY_PROFILES, profiles);
    return updated;
  },

  /**
   * Upload a cropped avatar/banner to Supabase Storage when the bucket exists.
   * The app always has a base64 fallback, so missing Storage setup never blocks
   * a student from saving their profile media.
   */
  async uploadProfileImage(
    userId: string,
    dataUrl: string,
    kind: 'avatar' | 'banner'
  ): Promise<string> {
    if (!dataUrl.startsWith('data:') || !isSupabaseConfigured()) return dataUrl;

    try {
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      const ext = blob.type === 'image/png' ? 'png' : 'jpg';
      const path = `${userId}/${kind}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from('profiles')
        .upload(path, blob, { upsert: true, contentType: blob.type });
      if (error) return dataUrl;
      const { data } = supabase.storage.from('profiles').getPublicUrl(path);
      return data.publicUrl || dataUrl;
    } catch {
      return dataUrl;
    }
  },

  async getPaymentTransactions(userId: string): Promise<PaymentTransaction[]> {
    if (!isSupabaseConfigured()) return [];
    const { data, error } = await supabase
      .from('payment_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) {
      if (!/payment_transactions/i.test(error.message)) {
        console.warn('Could not load payment transactions:', error.message);
      }
      return [];
    }
    return (data || []) as PaymentTransaction[];
  },

  /**
   * Persist the student's subscription tier. Safe before the SQL migration:
   * a missing column is treated as a soft failure and the caller's optimistic
   * localStorage/auth-metadata state remains authoritative.
   */
  async updateSubscriptionTier(userId: string, tier: SubscriptionTier): Promise<void> {
    const safeTier = normalizeTier(tier);

    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase
          .from('profiles')
          .update({ subscription_tier: safeTier })
          .eq('id', userId);
        if (error) {
          if (isMissingColumnError(error, 'subscription_tier')) {
            console.warn('subscription_tier column is missing; run supabase/migrations/2026_11_04_subscription_tiers.sql');
          } else {
            throw error;
          }
        }
      } catch (err) {
        console.warn('Could not persist subscription tier to profiles:', err);
      }

      // Keep the creator's project visibility in sync with their current tier.
      try {
        const { error: projectError } = await supabase
          .from('organizations_or_projects')
          .update({ owner_tier: safeTier, is_pro_highlighted: safeTier === 'pro' })
          .eq('creator_id', userId);
        if (projectError && !isMissingColumnError(projectError, 'owner_tier')) {
          console.warn('Could not sync project tier fields:', projectError);
        }
      } catch (err) {
        console.warn('Could not sync project tier fields:', err);
      }
      return;
    }

    const profiles = getLocalItem<Profile[]>(STORAGE_KEY_PROFILES, INITIAL_PROFILES);
    const index = profiles.findIndex((profile) => profile.id === userId);
    if (index >= 0) {
      profiles[index] = { ...profiles[index], subscription_tier: safeTier };
      setLocalItem(STORAGE_KEY_PROFILES, profiles);
    }

    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS);
    let projectsChanged = false;
    const nextProjects = projects.map((project) => {
      if (project.creator_id !== userId) return project;
      projectsChanged = true;
      return {
        ...project,
        owner_tier: safeTier,
        is_pro_highlighted: safeTier === 'pro',
      };
    });
    if (projectsChanged) setLocalItem(STORAGE_KEY_PROJECTS, nextProjects);

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(subscriptionStorageKeyFor(userId), safeTier);
      } catch {
        // Storage can be unavailable in private windows.
      }
    }
  },

  /** Toggle the Pro highlight on a single owned project. */
  async setProjectProHighlight(projectId: string, highlighted: boolean): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from('organizations_or_projects')
        .update({ is_pro_highlighted: highlighted })
        .eq('id', projectId);
      if (error && !isMissingColumnError(error, 'is_pro_highlighted')) throw error;
      return;
    }

    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS);
    const index = projects.findIndex((project) => project.id === projectId);
    if (index >= 0) {
      projects[index] = { ...projects[index], is_pro_highlighted: highlighted };
      setLocalItem(STORAGE_KEY_PROJECTS, projects);
    }
  },

  // Talent & Workmates Directory
  async getTalentProfiles(filter?: {
    universityId?: string;
    skill?: string;
    search?: string;
    onlyAvailable?: boolean;
  }): Promise<Profile[]> {
    const isCompletedProfile = (p: Profile) =>
      Boolean((p.full_name && p.full_name.trim().length > 0) && p.university_id && Array.isArray(p.skill_tags) && p.skill_tags.length > 0);
    const withProfileTier = (p: Profile): Profile =>
      withProfileMedia({
        ...p,
        subscription_tier: p.subscription_tier ?? readLocalTierFor(p.id) ?? 'free',
      });

    if (isSupabaseConfigured()) {
      let query = supabase.from('profiles').select('*, university:universities(*)');
      if (filter?.universityId && filter.universityId !== 'all') {
        query = query.eq('university_id', filter.universityId);
      }
      if (filter?.onlyAvailable) {
        query = query.eq('is_available_for_workmates', true);
      }
      const { data, error } = await query;
      if (!error && data) {
        let results = (data as Profile[]).filter(isCompletedProfile).map(withProfileTier);
        if (filter?.skill && filter.skill !== 'All') {
          results = results.filter((p) =>
            p.skill_tags?.some((st) => st.toLowerCase() === filter.skill?.toLowerCase())
          );
        }
        if (filter?.search) {
          const q = filter.search.toLowerCase();
          results = results.filter(
            (p) =>
              p.full_name.toLowerCase().includes(q) ||
              p.major?.toLowerCase().includes(q) ||
              p.skill_tags?.some((s) => s.toLowerCase().includes(q))
          );
        }
        const vouches = await this.getAllVouches();
        return results.map((p) => enrichProfileWithVouches(p, vouches));
      }
    }

    const vouches = await this.getAllVouches();
    let profiles = getLocalItem<Profile[]>(STORAGE_KEY_PROFILES, INITIAL_PROFILES)
      .filter(isCompletedProfile)
      .map(withProfileTier)
      .map((p) => enrichProfileWithVouches(p, vouches));

    if (filter?.universityId && filter.universityId !== 'all') {
      profiles = profiles.filter((p) => p.university_id === filter.universityId);
    }

    if (filter?.onlyAvailable) {
      profiles = profiles.filter((p) => p.is_available_for_workmates !== false);
    }

    if (filter?.skill && filter.skill !== 'All') {
      profiles = profiles.filter((p) =>
        p.skill_tags?.some((st) => st.toLowerCase() === filter.skill?.toLowerCase())
      );
    }

    if (filter?.search) {
      const q = filter.search.toLowerCase();
      profiles = profiles.filter(
        (p) =>
          p.full_name.toLowerCase().includes(q) ||
          p.major?.toLowerCase().includes(q) ||
          p.skill_tags?.some((s) => s.toLowerCase().includes(q))
      );
    }

    return profiles;
  },

  // Projects & Roles
  async getProjects(filter?: {
    universityId?: string;
    includeCrossCampus?: boolean;
  }): Promise<ProjectWithRoles[]> {
    if (isSupabaseConfigured()) {
      const { data: projectsData, error: projError } = await supabase
        .from('organizations_or_projects')
        .select('*, creator:profiles(*), university:universities(*)')
        .order('created_at', { ascending: false });

      if (projError) {
        console.error('Error fetching projects from Supabase:', projError);
        return [];
      }

      const { data: rolesData, error: rolesError } = await supabase
        .from('roles_needed')
        .select('*');

      if (rolesError) {
        console.error('Error fetching roles from Supabase:', rolesError);
        return [];
      }

      const vouches = await this.getAllVouches();
      let projects = (projectsData || []).map((proj) =>
        withOwnerTier({
          ...proj,
          creator: proj.creator ? enrichProfileWithVouches(proj.creator as Profile, vouches) : proj.creator,
          roles: (rolesData || []).filter((r) => r.project_id === proj.id),
        })
      ) as ProjectWithRoles[];

      projects = projects
        .filter((project) => !isFillerProject(project))
        .map(withoutFillerRoles);

      if (filter?.universityId && filter.universityId !== 'all') {
        projects = projects.filter((p) => {
          if (p.university_id === filter.universityId) return true;
          if (filter.includeCrossCampus && p.is_cross_campus) return true;
          return false;
        });
      }

      return projects;
    }

    const vouches = await this.getAllVouches();
    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS);
    const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
    const profiles = [
      ...getLocalItem<Profile[]>(STORAGE_KEY_PROFILES, INITIAL_PROFILES),
      ...INITIAL_CREATOR_PROFILES,
    ].map((p) => enrichProfileWithVouches(p, vouches));

    let mapped: ProjectWithRoles[] = projects.map((p) =>
      withOwnerTier({
        ...p,
        creator: profiles.find((prof) => prof.id === p.creator_id),
        roles: roles.filter((r) => r.project_id === p.id),
      })
    ) as ProjectWithRoles[];

    mapped = mapped
      .filter((project) => !isFillerProject(project))
      .map(withoutFillerRoles);

    if (filter?.universityId && filter.universityId !== 'all') {
      mapped = mapped.filter((p) => {
        if (p.university_id === filter.universityId) return true;
        if (filter.includeCrossCampus && p.is_cross_campus) return true;
        return false;
      });
    }

    return mapped;
  },

  async getProjectById(id: string): Promise<ProjectWithRoles | null> {
    if (isSupabaseConfigured()) {
      const { data: proj, error: projError } = await supabase
        .from('organizations_or_projects')
        .select('*, creator:profiles(*), university:universities(*)')
        .eq('id', id)
        .single();

      if (projError || !proj) return null;
      if (isFillerProject(proj)) return null;

      const { data: roles } = await supabase
        .from('roles_needed')
        .select('*')
        .eq('project_id', id);

      return withoutFillerRoles(
        withOwnerTier({
          ...proj,
          roles: roles || [],
        }) as ProjectWithRoles
      );
    }

    const projects = await this.getProjects();
    return projects.find((p) => p.id === id) || null;
  },

  async createProject(
    projectData: Omit<Project, 'id' | 'created_at'>,
    rolesData: Array<{ role_title: string; required_skills: string[] }>
  ): Promise<ProjectWithRoles> {
    if (isSupabaseConfigured()) {
      const basePayload = {
        creator_id: projectData.creator_id,
        university_id: projectData.university_id,
        title: projectData.title,
        description: projectData.description,
        category: projectData.category,
        status: projectData.status,
        is_cross_campus: projectData.is_cross_campus ?? false,
        application_deadline: projectData.application_deadline,
      };
      let payload: Record<string, unknown> = {
        ...basePayload,
        ...(projectData.cover_seed ? { cover_seed: projectData.cover_seed } : {}),
        owner_tier: projectData.owner_tier ?? 'free',
        is_pro_highlighted: projectData.is_pro_highlighted ?? false,
      };
      const insertProject = (nextPayload: Record<string, unknown>) =>
        supabase
          .from('organizations_or_projects')
          .insert(nextPayload)
          .select()
          .single();

      let newProject: any = null;
      let categoryFellBack = false;

      // Publish survives optional columns the live schema may not have yet
      // (cover_seed, owner_tier, is_pro_highlighted) and the legacy category
      // check constraint.
      for (let attempt = 0; attempt < 6; attempt += 1) {
        const { data, error: projError } = await insertProject(payload);
        if (!projError) {
          newProject = data;
          break;
        }

        const missingColumn = ['cover_seed', 'owner_tier', 'is_pro_highlighted'].find(
          (key) => key in payload && isMissingColumnError(projError, key)
        );
        if (missingColumn) {
          console.warn(
            `${missingColumn} column is missing; run supabase/migrations/2026_11_04_subscription_tiers.sql`
          );
          const nextPayload = { ...payload };
          delete nextPayload[missingColumn];
          payload = nextPayload;
          continue;
        }

        if (
          !categoryFellBack &&
          projError.code === '23514' &&
          (projError.message?.includes('category') ||
            projError.details?.includes('Hackathon Team') ||
            projError.details?.includes('Campus Startup'))
        ) {
          console.warn('Database has legacy category check constraint, falling back to Student Project');
          categoryFellBack = true;
          payload = { ...payload, category: 'Student Project' as ProjectCategory };
          continue;
        }

        throw projError;
      }

      if (!newProject) {
        throw new Error('Could not publish this project. Please try again.');
      }

      const rolesToInsert = rolesData.map((role) => ({
        project_id: newProject.id,
        role_title: role.role_title,
        required_skills: role.required_skills,
        status: 'Open' as RoleStatus,
      }));

      const { data: createdRoles, error: rolesError } = await supabase
        .from('roles_needed')
        .insert(rolesToInsert)
        .select();

      if (rolesError) throw rolesError;

      return {
        ...newProject,
        roles: createdRoles || [],
      };
    }

    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS);
    const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
    const profiles = getLocalItem<Profile[]>(STORAGE_KEY_PROFILES, INITIAL_PROFILES);

    const projectId = `proj-${Date.now()}`;
    const creatorProf = profiles.find((p) => p.id === projectData.creator_id);

    const newProject: Project = {
      id: projectId,
      ...projectData,
      owner_tier: projectData.owner_tier ?? 'free',
      is_pro_highlighted: projectData.is_pro_highlighted ?? false,
      university_id: projectData.university_id || creatorProf?.university_id,
      university: projectData.university || creatorProf?.university,
      created_at: new Date().toISOString(),
      creator: creatorProf,
    };

    const newRoles: RoleNeeded[] = rolesData.map((r, i) => ({
      id: `role-${Date.now()}-${i}`,
      project_id: projectId,
      role_title: r.role_title,
      required_skills: r.required_skills,
      status: 'Open',
      created_at: new Date().toISOString(),
    }));

    projects.unshift(newProject);
    roles.push(...newRoles);

    setLocalItem(STORAGE_KEY_PROJECTS, projects);
    setLocalItem(STORAGE_KEY_ROLES, roles);

    return {
      ...newProject,
      roles: newRoles,
    };
  },

  async updateProjectStatus(projectId: string, status: ProjectStatus): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from('organizations_or_projects')
        .update({ status })
        .eq('id', projectId);
      if (error) throw error;

      // Bug #1 & #2: Automatically cascade closure to child roles in Supabase
      if (status === 'Closed') {
        const { error: roleErr } = await supabase
          .from('roles_needed')
          .update({ status: 'Filled' })
          .eq('project_id', projectId);
        if (roleErr) console.error('Error cascading project closure to roles:', roleErr);
      } else if (status === 'Open') {
        // Reopening a project restores its child roles so it can recruit again.
        const { error: roleErr } = await supabase
          .from('roles_needed')
          .update({ status: 'Open' })
          .eq('project_id', projectId);
        if (roleErr) console.error('Error reopening roles for project:', roleErr);
      }
      return;
    }

    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS);
    const idx = projects.findIndex((p) => p.id === projectId);
    if (idx >= 0) {
      projects[idx].status = status;
      setLocalItem(STORAGE_KEY_PROJECTS, projects);

      if (status === 'Closed') {
        const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
        roles.forEach((r) => {
          if (r.project_id === projectId) {
            r.status = 'Filled';
          }
        });
        setLocalItem(STORAGE_KEY_ROLES, roles);
      } else if (status === 'Open') {
        const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
        roles.forEach((r) => {
          if (r.project_id === projectId) {
            r.status = 'Open';
          }
        });
        setLocalItem(STORAGE_KEY_ROLES, roles);
      }
    }
  },

  async deleteProject(projectId: string): Promise<void> {
    if (isSupabaseConfigured()) {
      // 1. Fetch child roles to clean applications first
      const { data: roles } = await supabase
        .from('roles_needed')
        .select('id')
        .eq('project_id', projectId);

      if (roles && roles.length > 0) {
        const roleIds = roles.map((r) => r.id);
        await supabase.from('applications').delete().in('role_id', roleIds);
      }

      // 2. Delete invitations
      await supabase.from('invitations').delete().eq('project_id', projectId);

      // 3. Delete roles
      await supabase.from('roles_needed').delete().eq('project_id', projectId);

      // 4. Delete the project
      const { error } = await supabase
        .from('organizations_or_projects')
        .delete()
        .eq('id', projectId);

      if (error) throw error;
      return;
    }

    // Local storage fallback
    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS).filter((p) => p.id !== projectId);
    setLocalItem(STORAGE_KEY_PROJECTS, projects);

    const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
    const deletedRoleIds = roles.filter((r) => r.project_id === projectId).map((r) => r.id);
    const remainingRoles = roles.filter((r) => r.project_id !== projectId);
    setLocalItem(STORAGE_KEY_ROLES, remainingRoles);

    const applications = getLocalItem<Application[]>(STORAGE_KEY_APPLICATIONS, INITIAL_APPLICATIONS).filter(
      (a) => !deletedRoleIds.includes(a.role_id)
    );
    setLocalItem(STORAGE_KEY_APPLICATIONS, applications);

    const invitations = getLocalItem<Invitation[]>(STORAGE_KEY_INVITATIONS, INITIAL_INVITATIONS).filter(
      (i) => i.project_id !== projectId
    );
    setLocalItem(STORAGE_KEY_INVITATIONS, invitations);
  },

  async updateRoleStatus(roleId: string, status: RoleStatus): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from('roles_needed')
        .update({ status })
        .eq('id', roleId);
      if (error) throw error;
      return;
    }

    const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
    const idx = roles.findIndex((r) => r.id === roleId);
    if (idx >= 0) {
      roles[idx].status = status;
      setLocalItem(STORAGE_KEY_ROLES, roles);
    }
  },

  async updateProject(
    projectId: string,
    updates: Partial<
      Pick<
        Project,
        | 'title'
        | 'description'
        | 'category'
        | 'status'
        | 'time_commitment'
        | 'team_size'
        | 'is_cross_campus'
      >
    > & { application_deadline?: string | null }
  ): Promise<void> {
    if (isSupabaseConfigured()) {
      const optionalColumns = [
        'application_deadline',
        'time_commitment',
        'team_size',
        'is_cross_campus',
      ];
      const allColumns = [
        'title',
        'description',
        'category',
        'status',
        ...optionalColumns,
      ];
      let payload: Record<string, unknown> = {};
      for (const key of allColumns) {
        const value = (updates as Record<string, unknown>)[key];
        if (value !== undefined) payload[key] = value;
      }
      if (Object.keys(payload).length === 0) return;

      for (let attempt = 0; attempt <= optionalColumns.length; attempt += 1) {
        const { error } = await supabase
          .from('organizations_or_projects')
          .update(payload)
          .eq('id', projectId);
        if (!error) return;

        const missing = optionalColumns.find(
          (column) => column in payload && isMissingColumnError(error, column)
        );
        if (!missing) throw error;
        delete payload[missing];
        payload = { ...payload };
      }
      return;
    }

    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS);
    const idx = projects.findIndex((project) => project.id === projectId);
    if (idx >= 0) {
      projects[idx] = { ...projects[idx], ...updates } as Project;
      setLocalItem(STORAGE_KEY_PROJECTS, projects);
    }
  },

  async addRole(
    projectId: string,
    role: Pick<RoleNeeded, 'role_title' | 'required_skills'> &
      Partial<Pick<RoleNeeded, 'status' | 'open_slots'>>
  ): Promise<RoleNeeded> {
    const basePayload = {
      project_id: projectId,
      role_title: role.role_title,
      required_skills: role.required_skills,
      status: role.status ?? 'Open',
      open_slots: role.open_slots ?? 1,
    };

    if (isSupabaseConfigured()) {
      let payload: Record<string, unknown> = { ...basePayload };
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const { data, error } = await supabase
          .from('roles_needed')
          .insert(payload)
          .select()
          .single();
        if (!error) return data as RoleNeeded;

        if (isMissingColumnError(error, 'open_slots')) {
          delete payload.open_slots;
          payload = { ...payload };
          continue;
        }
        throw error;
      }
      throw new Error('Could not add this role.');
    }

    const newRole: RoleNeeded = {
      id: `role-${Date.now()}`,
      project_id: projectId,
      role_title: role.role_title,
      required_skills: role.required_skills,
      status: role.status ?? 'Open',
      open_slots: role.open_slots ?? 1,
      created_at: new Date().toISOString(),
    };
    const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
    roles.push(newRole);
    setLocalItem(STORAGE_KEY_ROLES, roles);
    return newRole;
  },

  async updateRole(
    roleId: string,
    updates: Partial<Pick<RoleNeeded, 'role_title' | 'required_skills' | 'status' | 'open_slots'>>
  ): Promise<void> {
    if (isSupabaseConfigured()) {
      let payload: Record<string, unknown> = { ...updates };
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const { error } = await supabase
          .from('roles_needed')
          .update(payload)
          .eq('id', roleId);
        if (!error) return;

        if (isMissingColumnError(error, 'open_slots')) {
          delete payload.open_slots;
          payload = { ...payload };
          continue;
        }
        throw error;
      }
      return;
    }

    const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
    const idx = roles.findIndex((role) => role.id === roleId);
    if (idx >= 0) {
      roles[idx] = { ...roles[idx], ...updates };
      setLocalItem(STORAGE_KEY_ROLES, roles);
    }
  },

  async deleteRole(roleId: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase.from('roles_needed').delete().eq('id', roleId);
      if (error) throw error;
      return;
    }

    const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
    setLocalItem(STORAGE_KEY_ROLES, roles.filter((role) => role.id !== roleId));

    const applications = getLocalItem<Application[]>(
      STORAGE_KEY_APPLICATIONS,
      INITIAL_APPLICATIONS
    ).filter((application) => application.role_id !== roleId);
    setLocalItem(STORAGE_KEY_APPLICATIONS, applications);
  },

  async transferProjectOwnership(projectId: string, newOwnerId: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase.rpc('transfer_project_ownership', {
        p_project_id: projectId,
        p_new_owner_id: newOwnerId,
      });
      if (!error) return;

      if (error.code === 'PGRST202' || /transfer_project_ownership/i.test(error.message)) {
        // Migration not applied yet: try the direct update, which only works if
        // the live RLS policy allows changing creator_id.
        const { error: directError } = await supabase
          .from('organizations_or_projects')
          .update({ creator_id: newOwnerId })
          .eq('id', projectId);
        if (!directError) return;
      }
      throw new Error(
        'Ownership transfer is not enabled yet. Apply supabase/migrations/2026_11_11_project_editing.sql, then try again.'
      );
    }

    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS);
    const idx = projects.findIndex((project) => project.id === projectId);
    if (idx >= 0) {
      const profiles = getLocalItem<Profile[]>(STORAGE_KEY_PROFILES, INITIAL_PROFILES);
      const nextOwner = profiles.find((profile) => profile.id === newOwnerId);
      const nextTier: SubscriptionTier = normalizeTier(
        readLocalTierFor(newOwnerId) ?? nextOwner?.subscription_tier ?? 'free'
      );
      projects[idx] = {
        ...projects[idx],
        creator_id: newOwnerId,
        owner_tier: nextTier,
        is_pro_highlighted: nextTier === 'pro',
        creator: nextOwner,
      };
      setLocalItem(STORAGE_KEY_PROJECTS, projects);
    }
  },

  // Applications
  async submitApplication(
    roleId: string,
    applicantId: string,
    message: string,
    applicantTier: SubscriptionTier = 'free'
  ): Promise<Application> {
    const safeTier = normalizeTier(applicantTier);
    if (isSupabaseConfigured()) {
      // Bug #1 & #2 guard: verify role and project status
      const { data: roleData, error: roleFetchErr } = await supabase
        .from('roles_needed')
        .select('id, role_title, status, project:organizations_or_projects(id, status)')
        .eq('id', roleId)
        .single();

      if (roleFetchErr || !roleData) {
        throw new Error('This role could not be found.');
      }

      const parentProject = roleData.project as any;
      if (parentProject?.status !== 'Open') {
        throw new Error('Cannot apply: This project is closed and no longer accepting applications.');
      }
      if (roleData.status !== 'Open') {
        throw new Error('Cannot apply: This position is closed or already filled.');
      }

      // Re-applying to the same role: revive a previously withdrawn record
      // instead of creating a duplicate (unique_applicant_per_role).
      const { data: existingApp } = await supabase
        .from('applications')
        .select('id, status')
        .eq('role_id', roleId)
        .eq('applicant_id', applicantId)
        .maybeSingle();

      let applicationRecord: Application;

      if (existingApp && existingApp.status === 'Withdrawn') {
        const revivePayload = {
          message,
          status: 'Pending',
          updated_at: new Date().toISOString(),
          applicant_tier: safeTier,
        };
        let { data: revived, error: reviveError } = await supabase
          .from('applications')
          .update(revivePayload)
          .eq('id', existingApp.id)
          .select()
          .single();
        if (reviveError && isMissingColumnError(reviveError, 'applicant_tier')) {
          const { applicant_tier, ...legacyPayload } = revivePayload;
          void applicant_tier;
          ({ data: revived, error: reviveError } = await supabase
            .from('applications')
            .update(legacyPayload)
            .eq('id', existingApp.id)
            .select()
            .single());
        }
        if (reviveError) throw reviveError;
        applicationRecord = revived;
      } else if (existingApp) {
        throw new Error('You have already applied for this role.');
      } else {
        const insertPayload = {
          role_id: roleId,
          applicant_id: applicantId,
          message,
          status: 'Pending',
          applicant_tier: safeTier,
        };
        let { data, error } = await supabase
          .from('applications')
          .insert(insertPayload)
          .select()
          .single();

        if (error && isMissingColumnError(error, 'applicant_tier')) {
          const { applicant_tier, ...legacyPayload } = insertPayload;
          void applicant_tier;
          ({ data, error } = await supabase
            .from('applications')
            .insert(legacyPayload)
            .select()
            .single());
        }

        if (error) {
          if (error.code === '23505') {
            throw new Error('You have already applied for this role.');
          }
          throw error;
        }
        applicationRecord = data;
      }

      // Bug #9b: Trigger email notification to project creator
      try {
        const { data: creatorData } = await supabase
          .from('organizations_or_projects')
          .select('title, creator:profiles(full_name, college_email)')
          .eq('id', parentProject.id)
          .single();

        const { data: applicantProfile } = await supabase
          .from('profiles')
          .select('full_name, major, university:universities(name, short_name)')
          .eq('id', applicantId)
          .single();

        const cProf = (creatorData?.creator as any);
        if (cProf?.college_email) {
          fetch('/api/notifications/application', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'application_submitted',
              creatorEmail: cProf.college_email,
              creatorName: cProf.full_name,
              applicantName: applicantProfile?.full_name || 'A student',
              applicantUniversity: (Array.isArray((applicantProfile as any)?.university) ? (applicantProfile as any)?.university[0]?.name : (applicantProfile as any)?.university?.name) || 'Campus Member',
              applicantMajor: applicantProfile?.major || 'Undergraduate',
              roleTitle: roleData.role_title,
              projectTitle: creatorData?.title || 'Campus Project',
              pitchPreview: message.slice(0, 150),
              applicationId: applicationRecord.id,
            }),
          }).catch((e) => console.warn('Notification dispatch error:', e));
        }
      } catch (notifErr) {
        console.warn('Could not dispatch application notification:', notifErr);
      }

      return applicationRecord;
    }

    const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
    const targetRole = roles.find((r) => r.id === roleId);
    if (!targetRole || targetRole.status !== 'Open') {
      throw new Error('Cannot apply: This position is closed or already filled.');
    }
    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS);
    const targetProject = projects.find((p) => p.id === targetRole.project_id);
    if (!targetProject || targetProject.status !== 'Open') {
      throw new Error('Cannot apply: This project is closed and no longer accepting applications.');
    }

    const applications = getLocalItem<Application[]>(STORAGE_KEY_APPLICATIONS, INITIAL_APPLICATIONS);

    const existing = applications.find(
      (a) => a.role_id === roleId && a.applicant_id === applicantId
    );
    if (existing) {
      if (existing.status === 'Withdrawn') {
        existing.message = message;
        existing.status = 'Pending';
        existing.applicant_tier = safeTier;
        existing.updated_at = new Date().toISOString();
        setLocalItem(STORAGE_KEY_APPLICATIONS, applications);
        return existing;
      }
      throw new Error('You have already applied for this role.');
    }

    const newApp: Application = {
      id: `app-${Date.now()}`,
      role_id: roleId,
      applicant_id: applicantId,
      message,
      status: 'Pending',
      applicant_tier: safeTier,
      created_at: new Date().toISOString(),
    };

    applications.unshift(newApp);
    setLocalItem(STORAGE_KEY_APPLICATIONS, applications);
    return newApp;
  },

  async withdrawApplication(applicationId: string): Promise<void> {
    if (isSupabaseConfigured()) {
      // Soft-withdraw: keep the row as history and let the applicant revive it
      // by re-applying while the role is still open.
      const { error } = await supabase
        .from('applications')
        .update({ status: 'Withdrawn', updated_at: new Date().toISOString() })
        .eq('id', applicationId);
      if (error) throw error;
      return;
    }

    const applications = getLocalItem<Application[]>(STORAGE_KEY_APPLICATIONS, INITIAL_APPLICATIONS);
    const idx = applications.findIndex((a) => a.id === applicationId);
    if (idx >= 0) {
      applications[idx].status = 'Withdrawn';
      applications[idx].updated_at = new Date().toISOString();
      setLocalItem(STORAGE_KEY_APPLICATIONS, applications);
    }
  },

  async getUserApplications(userId: string): Promise<ApplicationWithDetails[]> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('applications')
        .select('*, role:roles_needed(*, project:organizations_or_projects(*, creator:profiles(*)))')
        .eq('applicant_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching user applications:', error);
        return [];
      }

      return (data || []).map((app) => ({
        ...app,
        applicant_tier:
          app.applicant_tier ?? readLocalTierFor(app.applicant_id) ?? 'free',
        role: app.role,
        project: app.role?.project,
      }));
    }

    const applications = getLocalItem<Application[]>(STORAGE_KEY_APPLICATIONS, INITIAL_APPLICATIONS);
    const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS);
    const profiles = [...getLocalItem<Profile[]>(STORAGE_KEY_PROFILES, INITIAL_PROFILES), ...INITIAL_CREATOR_PROFILES];

    const userApps = applications.filter((a) => a.applicant_id === userId);
    return userApps.map((a) => {
      const role = roles.find((r) => r.id === a.role_id);
      let project: Project | undefined = undefined;
      if (role) {
        const p = projects.find((proj) => proj.id === role.project_id);
        if (p) {
          project = {
            ...p,
            creator: profiles.find((prof) => prof.id === p.creator_id),
          };
        }
      }
      return {
        ...a,
        applicant_tier:
          a.applicant_tier ?? readLocalTierFor(a.applicant_id) ?? 'free',
        role,
        project,
      };
    });
  },

  async getApplicationsForCreator(creatorId: string): Promise<ApplicationWithDetails[]> {
    if (isSupabaseConfigured()) {
      const { data: myProjects } = await supabase
        .from('organizations_or_projects')
        .select('id')
        .eq('creator_id', creatorId);

      const projectIds = (myProjects || []).map((p) => p.id);
      if (projectIds.length === 0) return [];

      const { data: myRoles } = await supabase
        .from('roles_needed')
        .select('id')
        .in('project_id', projectIds);

      const roleIds = (myRoles || []).map((r) => r.id);
      if (roleIds.length === 0) return [];

      const { data: apps, error } = await supabase
        .from('applications')
        .select('*, applicant:profiles(*, university:universities(*)), role:roles_needed(*, project:organizations_or_projects(*))')
        .in('role_id', roleIds)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching creator applications:', error);
        return [];
      }

      return (apps || [])
        .map((a) => ({
          ...a,
          applicant_tier:
            a.applicant_tier ??
            (a.applicant as any)?.subscription_tier ??
            readLocalTierFor(a.applicant_id) ??
            'free',
          role: a.role,
          project: a.role?.project,
          applicant: a.applicant,
        }))
        .filter((app) => !isFillerProject(app.project) && !isFillerRole(app.role));
    }

    const applications = getLocalItem<Application[]>(STORAGE_KEY_APPLICATIONS, INITIAL_APPLICATIONS);
    const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS);
    const profiles = [...getLocalItem<Profile[]>(STORAGE_KEY_PROFILES, INITIAL_PROFILES), ...INITIAL_CREATOR_PROFILES];

    const myProjects = projects.filter((p) => p.creator_id === creatorId);
    const myProjectIds = myProjects.map((p) => p.id);
    const myRoles = roles.filter((r) => myProjectIds.includes(r.project_id));
    const myRoleIds = myRoles.map((r) => r.id);

    return applications
      .filter((a) => myRoleIds.includes(a.role_id))
      .map((a) => {
        const role = roles.find((r) => r.id === a.role_id);
        const project = role ? projects.find((p) => p.id === role.project_id) : undefined;
        const applicant = profiles.find((p) => p.id === a.applicant_id);
        return {
          ...a,
          applicant_tier:
            a.applicant_tier ??
            applicant?.subscription_tier ??
            readLocalTierFor(a.applicant_id) ??
            'free',
          role,
          project,
          applicant,
        };
      })
      .filter((app) => !isFillerProject(app.project) && !isFillerRole(app.role));
  },

  async deleteApplication(applicationId: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from('applications')
        .delete()
        .eq('id', applicationId);
      if (error) throw error;
      return;
    }

    const applications = getLocalItem<Application[]>(STORAGE_KEY_APPLICATIONS, INITIAL_APPLICATIONS);
    setLocalItem(
      STORAGE_KEY_APPLICATIONS,
      applications.filter((application) => application.id !== applicationId)
    );
  },

  async updateApplicationStatus(
    applicationId: string,
    status: ApplicationStatus
  ): Promise<void> {
    if (isSupabaseConfigured()) {
      // Read the previous status so reversing an acceptance can reopen the role.
      const { data: existingApp, error: existingError } = await supabase
        .from('applications')
        .select('role_id, status')
        .eq('id', applicationId)
        .single();
      if (existingError) throw existingError;

      const { data: updatedApp, error } = await supabase
        .from('applications')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', applicationId)
        .select('role_id')
        .single();
      if (error) throw error;

      // Bug #3: When a creator sets an application's status to 'Accepted', automatically update the parent role to 'Filled'
      if (status === 'Accepted' && updatedApp?.role_id) {
        const { error: roleErr } = await supabase
          .from('roles_needed')
          .update({ status: 'Filled' })
          .eq('id', updatedApp.role_id);
        if (roleErr) console.error('Error filling role on acceptance:', roleErr);
      } else if (
        existingApp?.status === 'Accepted' &&
        status !== 'Accepted' &&
        updatedApp?.role_id
      ) {
        // Reversing an acceptance: reopen the role only when no other accepted
        // application still holds it. Declined/withdrawn records stay untouched.
        const { data: otherAccepted } = await supabase
          .from('applications')
          .select('id')
          .eq('role_id', updatedApp.role_id)
          .eq('status', 'Accepted')
          .neq('id', applicationId);
        if (!otherAccepted || otherAccepted.length === 0) {
          const { error: roleErr } = await supabase
            .from('roles_needed')
            .update({ status: 'Open' })
            .eq('id', updatedApp.role_id);
          if (roleErr) console.error('Error reopening role after decision change:', roleErr);
        }
      }

      // Bug #9b: Trigger email notification to applicant
      try {
        const { data: appDetails } = await supabase
          .from('applications')
          .select('applicant:profiles(full_name, college_email), role:roles_needed(role_title, project:organizations_or_projects(title, creator:profiles(full_name)))')
          .eq('id', applicationId)
          .single();

        const applicant = (appDetails?.applicant as any);
        const role = (appDetails?.role as any);
        const project = role?.project;

        if (applicant?.college_email) {
          fetch('/api/notifications/application', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'status_updated',
              applicantEmail: applicant.college_email,
              applicantName: applicant.full_name,
              roleTitle: role?.role_title || 'Project Role',
              projectTitle: project?.title || 'Campus Project',
              status,
              projectLeadName: project?.creator?.full_name || 'Project Lead',
            }),
          }).catch((e) => console.warn('Status notification error:', e));
        }
      } catch (notifErr) {
        console.warn('Could not dispatch status update notification:', notifErr);
      }

      return;
    }

    const applications = getLocalItem<Application[]>(STORAGE_KEY_APPLICATIONS, INITIAL_APPLICATIONS);
    const idx = applications.findIndex((a) => a.id === applicationId);
    if (idx >= 0) {
      const previousStatus = applications[idx].status;
      applications[idx].status = status;
      applications[idx].updated_at = new Date().toISOString();
      const roleId = applications[idx].role_id;
      setLocalItem(STORAGE_KEY_APPLICATIONS, applications);

      if (status === 'Accepted' && roleId) {
        const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
        const roleIdx = roles.findIndex((r) => r.id === roleId);
        if (roleIdx >= 0) {
          roles[roleIdx].status = 'Filled';
          setLocalItem(STORAGE_KEY_ROLES, roles);
        }
      } else if (previousStatus === 'Accepted' && roleId) {
        const stillAccepted = applications.some(
          (app) => app.role_id === roleId && app.status === 'Accepted' && app.id !== applicationId
        );
        if (!stillAccepted) {
          const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
          const roleIdx = roles.findIndex((r) => r.id === roleId);
          if (roleIdx >= 0) {
            roles[roleIdx].status = 'Open';
            setLocalItem(STORAGE_KEY_ROLES, roles);
          }
        }
      }
    }
  },

  // --- APPLICATION MESSAGING METHODS ---
  async getApplicationMessages(applicationId: string): Promise<ApplicationMessage[]> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('application_messages')
        .select('*, sender:profiles(id, full_name, college_email)')
        .eq('application_id', applicationId)
        .order('created_at', { ascending: true });
      if (error) {
        throw new Error(
          error.code === '42P01' ||
          error.code === 'PGRST205' ||
          error.message?.includes('does not exist') ||
          error.message?.includes('Could not find the table')
            ? 'Messages are not enabled yet. Run supabase/migration_application_messages.sql.'
            : `Could not load messages: ${error.message}`
        );
      }
      return (data || []) as ApplicationMessage[];
    }

    const all = getLocalItem<ApplicationMessage[]>(STORAGE_KEY_APP_MESSAGES, []);
    return all
      .filter((m) => m.application_id === applicationId)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  },

  async sendApplicationMessage(
    applicationId: string,
    senderId: string,
    content: string
  ): Promise<ApplicationMessage> {
    const newMsg: ApplicationMessage = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `msg-${Date.now()}`,
      application_id: applicationId,
      sender_id: senderId,
      content,
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('application_messages')
        .insert({
          application_id: applicationId,
          sender_id: senderId,
          content,
        })
        .select('*, sender:profiles(id, full_name, college_email)')
        .single();

      if (error) {
        throw new Error(
          error.code === '42P01'
            ? 'Messages are not enabled yet. Run supabase/migration_application_messages.sql.'
            : `Could not send message: ${error.message}`
        );
      }
      return data as ApplicationMessage;
    }

    const all = getLocalItem<ApplicationMessage[]>(STORAGE_KEY_APP_MESSAGES, []);
    all.push(newMsg);
    setLocalItem(STORAGE_KEY_APP_MESSAGES, all);
    return newMsg;
  },

  // Invitations (Talent Matching Flow)
  async sendInvitation(invitationData: {
    projectId: string;
    roleId: string;
    candidateId: string;
    inviterId: string;
    customMessage?: string;
  }): Promise<Invitation> {
    if (isSupabaseConfigured()) {
      // The invitations table has a unique constraint per project/candidate.
      // Reuse an existing row instead of inserting a duplicate.
      const { data: existingRows, error: existingError } = await supabase
        .from('invitations')
        .select('id, status, role_id')
        .eq('project_id', invitationData.projectId)
        .eq('candidate_id', invitationData.candidateId)
        .order('created_at', { ascending: false })
        .limit(1);
      if (existingError) throw existingError;

      const existing = existingRows?.[0];
      if (existing) {
        if (existing.status === 'Accepted') {
          throw new Error('This student is already on your team for this project.');
        }
        const { data, error } = await supabase
          .from('invitations')
          .update({
            role_id: invitationData.roleId,
            inviter_id: invitationData.inviterId,
            custom_message: invitationData.customMessage,
            status: 'Pending',
          })
          .eq('id', existing.id)
          .select()
          .single();
        if (error) throw error;
        return data;
      }

      const { data, error } = await supabase
        .from('invitations')
        .insert({
          project_id: invitationData.projectId,
          role_id: invitationData.roleId,
          candidate_id: invitationData.candidateId,
          inviter_id: invitationData.inviterId,
          custom_message: invitationData.customMessage,
          status: 'Pending',
        })
        .select()
        .single();
      if (error) {
        if (error.code === '23505') {
          // A concurrent invite won the race; revive/update that row instead.
          const { data: racedRows } = await supabase
            .from('invitations')
            .select('id, status')
            .eq('project_id', invitationData.projectId)
            .eq('candidate_id', invitationData.candidateId)
            .limit(1);
          const raced = racedRows?.[0];
          if (raced) {
            const { data: updated, error: updateError } = await supabase
              .from('invitations')
              .update({
                role_id: invitationData.roleId,
                inviter_id: invitationData.inviterId,
                custom_message: invitationData.customMessage,
                status: 'Pending',
              })
              .eq('id', raced.id)
              .select()
              .single();
            if (updateError) throw updateError;
            return updated;
          }
        }
        throw error;
      }
      return data;
    }

    const invitations = getLocalItem<Invitation[]>(STORAGE_KEY_INVITATIONS, INITIAL_INVITATIONS);
    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS);
    const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
    const profiles = getLocalItem<Profile[]>(STORAGE_KEY_PROFILES, INITIAL_PROFILES);

    const existingIndex = invitations.findIndex(
      (invitation) =>
        invitation.project_id === invitationData.projectId &&
        invitation.candidate_id === invitationData.candidateId
    );
    if (existingIndex >= 0) {
      const existing = invitations[existingIndex];
      if (existing.status === 'Accepted') {
        throw new Error('This student is already on your team for this project.');
      }
      invitations[existingIndex] = {
        ...existing,
        role_id: invitationData.roleId,
        inviter_id: invitationData.inviterId,
        custom_message: invitationData.customMessage,
        status: 'Pending',
      };
      setLocalItem(STORAGE_KEY_INVITATIONS, invitations);
      return invitations[existingIndex];
    }

    const newInv: Invitation = {
      id: `inv-${Date.now()}`,
      project_id: invitationData.projectId,
      role_id: invitationData.roleId,
      candidate_id: invitationData.candidateId,
      inviter_id: invitationData.inviterId,
      custom_message: invitationData.customMessage,
      status: 'Pending',
      created_at: new Date().toISOString(),
      project: projects.find((p) => p.id === invitationData.projectId),
      role: roles.find((r) => r.id === invitationData.roleId),
      candidate: profiles.find((p) => p.id === invitationData.candidateId),
      inviter: profiles.find((p) => p.id === invitationData.inviterId),
    };

    invitations.unshift(newInv);
    setLocalItem(STORAGE_KEY_INVITATIONS, invitations);
    return newInv;
  },

  async getUserInvitations(userId: string): Promise<Invitation[]> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('invitations')
        .select(
          '*, project:organizations_or_projects(*), role:roles_needed(*), inviter:profiles(*)'
        )
        .eq('candidate_id', userId)
        .order('created_at', { ascending: false });
      if (!error && data) return data;
    }

    const invitations = getLocalItem<Invitation[]>(STORAGE_KEY_INVITATIONS, INITIAL_INVITATIONS);
    return invitations.filter((i) => i.candidate_id === userId);
  },

  async updateInvitationStatus(invitationId: string, status: InvitationStatus): Promise<void> {
    if (isSupabaseConfigured()) {
      await supabase.from('invitations').update({ status }).eq('id', invitationId);
      return;
    }

    const invitations = getLocalItem<Invitation[]>(STORAGE_KEY_INVITATIONS, INITIAL_INVITATIONS);
    const idx = invitations.findIndex((i) => i.id === invitationId);
    if (idx >= 0) {
      invitations[idx].status = status;
      setLocalItem(STORAGE_KEY_INVITATIONS, invitations);
    }
  },

  // Peer Vouches & Trust Scores
  async getAllVouches(): Promise<ProjectVouch[]> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('project_vouches')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && data) {
          const localExtra = getLocalItem<ProjectVouch[]>(STORAGE_KEY_VOUCHES, []);
          const seen = new Set((data as ProjectVouch[]).map((v) => v.id));
          return [...(data as ProjectVouch[]), ...localExtra.filter((v) => !seen.has(v.id))];
        }
      } catch {
        // Table may not be migrated yet; fall back cleanly to local/seeded vouches.
      }
    }
    return getLocalItem<ProjectVouch[]>(STORAGE_KEY_VOUCHES, INITIAL_VOUCHES);
  },

  async getTrustSummaryForUser(userId: string, skillTags: string[] = []): Promise<TrustSummary> {
    const all = await this.getAllVouches();
    return computeTrustSummary(
      all.filter((v) => v.vouchee_id === userId),
      skillTags
    );
  },

  async submitVouch(payload: {
    projectId: string;
    roleId?: string | null;
    voucherId: string;
    voucheeId: string;
    vouchedSkills: string[];
    reliabilityRating: number;
    comment?: string;
  }): Promise<ProjectVouch> {
    if (payload.voucherId === payload.voucheeId) {
      throw new Error('You cannot vouch for yourself.');
    }

    const record: ProjectVouch = {
      id: `vouch-${Date.now()}`,
      project_id: payload.projectId,
      role_id: payload.roleId ?? null,
      voucher_id: payload.voucherId,
      vouchee_id: payload.voucheeId,
      vouched_skills: payload.vouchedSkills,
      reliability_rating: Math.max(1, Math.min(5, Math.round(payload.reliabilityRating))),
      comment: payload.comment ?? null,
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('project_vouches')
          .insert({
            project_id: record.project_id,
            role_id: record.role_id,
            voucher_id: record.voucher_id,
            vouchee_id: record.vouchee_id,
            vouched_skills: record.vouched_skills,
            reliability_rating: record.reliability_rating,
            comment: record.comment,
          })
          .select()
          .single();
        if (!error && data) {
          return data as ProjectVouch;
        }
        if (error && error.code === '23505') {
          throw new Error('You have already vouched for this teammate on this project.');
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('already vouched')) throw err;
        // Fall back to local persistence if the remote migration hasn't been applied yet.
      }
    }

    const existing = getLocalItem<ProjectVouch[]>(STORAGE_KEY_VOUCHES, INITIAL_VOUCHES);
    const duplicate = existing.some(
      (v) =>
        v.project_id === record.project_id &&
        v.voucher_id === record.voucher_id &&
        v.vouchee_id === record.vouchee_id
    );
    if (duplicate) {
      throw new Error('You have already vouched for this teammate on this project.');
    }
    const next = [record, ...existing];
    setLocalItem(STORAGE_KEY_VOUCHES, next);
    return record;
  },

  // Notification Preferences
  async getNotificationPreferences(userId: string): Promise<NotificationPreferences> {
    const localKey = `${STORAGE_KEY_NOTIFICATION_PREFS}:${userId}`;
    const localSaved = getLocalItem<Partial<NotificationPreferences> | null>(localKey, null);

    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('notification_preferences')
          .eq('id', userId)
          .single();
        if (!error && data && (data as { notification_preferences?: Partial<NotificationPreferences> }).notification_preferences) {
          const merged: NotificationPreferences = {
            ...DEFAULT_NOTIFICATION_PREFERENCES,
            ...(data as { notification_preferences: Partial<NotificationPreferences> }).notification_preferences,
          };
          setLocalItem(localKey, merged);
          return merged;
        }
      } catch {
        // Ignore if column not yet migrated; fall through to auth metadata / localStorage.
      }

      try {
        const { data: userData } = await supabase.auth.getUser();
        const metaPrefs = userData?.user?.user_metadata?.notification_preferences as
          | Partial<NotificationPreferences>
          | undefined;
        if (metaPrefs) {
          return { ...DEFAULT_NOTIFICATION_PREFERENCES, ...metaPrefs };
        }
      } catch {
        // Ignore auth lookup failure.
      }
    }

    return { ...DEFAULT_NOTIFICATION_PREFERENCES, ...(localSaved ?? {}) };
  },

  async saveNotificationPreferences(
    userId: string,
    prefs: NotificationPreferences
  ): Promise<NotificationPreferences> {
    const normalized: NotificationPreferences = {
      email_shortlist: Boolean(prefs.email_shortlist),
      email_messages: Boolean(prefs.email_messages),
      email_invites: Boolean(prefs.email_invites),
      email_weekly_digest: Boolean(prefs.email_weekly_digest),
    };
    const localKey = `${STORAGE_KEY_NOTIFICATION_PREFS}:${userId}`;
    setLocalItem(localKey, normalized);

    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('profiles')
          .update({ notification_preferences: normalized })
          .eq('id', userId);
      } catch {
        // Column may not exist yet; auth metadata + localStorage still persist.
      }
      try {
        await supabase.auth.updateUser({
          data: { notification_preferences: normalized },
        });
      } catch {
        // Best-effort mirror to auth metadata.
      }
    }

    return normalized;
  },

  // Reset demo storage to fresh state if needed
  resetDemoData(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(STORAGE_KEY_PROFILES);
    localStorage.removeItem(STORAGE_KEY_PROJECTS);
    localStorage.removeItem(STORAGE_KEY_ROLES);
    localStorage.removeItem(STORAGE_KEY_APPLICATIONS);
    localStorage.removeItem(STORAGE_KEY_INVITATIONS);
    localStorage.removeItem(STORAGE_KEY_VOUCHES);
  },
};
