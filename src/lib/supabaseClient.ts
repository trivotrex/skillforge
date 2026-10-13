import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  Profile,
  Project,
  RoleNeeded,
  Application,
  ProjectWithRoles,
  ApplicationWithDetails,
  ProjectStatus,
  RoleStatus,
  ApplicationStatus,
} from '@/types/database';
import {
  INITIAL_PROFILES,
  INITIAL_PROJECTS,
  INITIAL_ROLES,
  INITIAL_APPLICATIONS,
} from './initialData';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = (): boolean => {
  return (
    Boolean(supabaseUrl) &&
    Boolean(supabaseAnonKey) &&
    !supabaseUrl.includes('your-project-ref') &&
    supabaseUrl.startsWith('https://')
  );
};

// Singleton Supabase client instance (used when configured)
export const supabase: SupabaseClient = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
);

// ============================================================================
// IN-MEMORY / LOCAL STORAGE CLIENT (FALLBACK & ZERO-CONFIG DEMO)
// ============================================================================
const STORAGE_KEY_PROFILES = 'skillforge_profiles';
const STORAGE_KEY_PROJECTS = 'skillforge_projects';
const STORAGE_KEY_ROLES = 'skillforge_roles';
const STORAGE_KEY_APPLICATIONS = 'skillforge_applications';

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
  // Profiles
  async getProfile(userId: string): Promise<Profile | null> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      if (error && error.code !== 'PGRST116') {
        console.error('Supabase getProfile error:', error);
      }
      return data || null;
    }

    const profiles = getLocalItem<Profile[]>(STORAGE_KEY_PROFILES, INITIAL_PROFILES);
    return profiles.find((p) => p.id === userId) || null;
  },

  async upsertProfile(profile: Partial<Profile> & { id: string }): Promise<Profile> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('profiles')
        .upsert(profile)
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const profiles = getLocalItem<Profile[]>(STORAGE_KEY_PROFILES, INITIAL_PROFILES);
    const existingIndex = profiles.findIndex((p) => p.id === profile.id);
    let updated: Profile;

    if (existingIndex >= 0) {
      updated = { ...profiles[existingIndex], ...profile };
      profiles[existingIndex] = updated;
    } else {
      updated = {
        id: profile.id,
        full_name: profile.full_name || '',
        major: profile.major || '',
        cohort_year: profile.cohort_year || 2024,
        skill_tags: profile.skill_tags || [],
        bio: profile.bio || '',
        portfolio_url: profile.portfolio_url || '',
        created_at: new Date().toISOString(),
      };
      profiles.push(updated);
    }

    setLocalItem(STORAGE_KEY_PROFILES, profiles);
    return updated;
  },

  // Projects & Roles
  async getProjects(): Promise<ProjectWithRoles[]> {
    if (isSupabaseConfigured()) {
      const { data: projectsData, error: projError } = await supabase
        .from('organizations_or_projects')
        .select('*, creator:profiles(*)')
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

      return (projectsData || []).map((proj) => ({
        ...proj,
        roles: (rolesData || []).filter((r) => r.project_id === proj.id),
      }));
    }

    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS);
    const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
    const profiles = getLocalItem<Profile[]>(STORAGE_KEY_PROFILES, INITIAL_PROFILES);

    return projects.map((p) => ({
      ...p,
      creator: profiles.find((prof) => prof.id === p.creator_id),
      roles: roles.filter((r) => r.project_id === p.id),
    }));
  },

  async getProjectById(id: string): Promise<ProjectWithRoles | null> {
    if (isSupabaseConfigured()) {
      const { data: proj, error: projError } = await supabase
        .from('organizations_or_projects')
        .select('*, creator:profiles(*)')
        .eq('id', id)
        .single();

      if (projError || !proj) return null;

      const { data: roles } = await supabase
        .from('roles_needed')
        .select('*')
        .eq('project_id', id);

      return {
        ...proj,
        roles: roles || [],
      };
    }

    const projects = await this.getProjects();
    return projects.find((p) => p.id === id) || null;
  },

  async createProject(
    projectData: Omit<Project, 'id' | 'created_at'>,
    rolesData: Array<{ role_title: string; required_skills: string[] }>
  ): Promise<ProjectWithRoles> {
    if (isSupabaseConfigured()) {
      const { data: newProject, error: projError } = await supabase
        .from('organizations_or_projects')
        .insert({
          creator_id: projectData.creator_id,
          title: projectData.title,
          description: projectData.description,
          category: projectData.category,
          status: projectData.status,
        })
        .select()
        .single();

      if (projError) throw projError;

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
    const newProject: Project = {
      id: projectId,
      ...projectData,
      created_at: new Date().toISOString(),
      creator: profiles.find((p) => p.id === projectData.creator_id),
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
      return;
    }

    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS);
    const idx = projects.findIndex((p) => p.id === projectId);
    if (idx >= 0) {
      projects[idx].status = status;
      setLocalItem(STORAGE_KEY_PROJECTS, projects);
    }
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

  // Applications
  async submitApplication(
    roleId: string,
    applicantId: string,
    message: string
  ): Promise<Application> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('applications')
        .insert({
          role_id: roleId,
          applicant_id: applicantId,
          message,
          status: 'Pending',
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    }

    const applications = getLocalItem<Application[]>(STORAGE_KEY_APPLICATIONS, INITIAL_APPLICATIONS);
    
    // Check if duplicate
    const existing = applications.find(
      (a) => a.role_id === roleId && a.applicant_id === applicantId
    );
    if (existing) {
      throw new Error('You have already applied for this role.');
    }

    const newApp: Application = {
      id: `app-${Date.now()}`,
      role_id: roleId,
      applicant_id: applicantId,
      message,
      status: 'Pending',
      created_at: new Date().toISOString(),
    };

    applications.unshift(newApp);
    setLocalItem(STORAGE_KEY_APPLICATIONS, applications);
    return newApp;
  },

  async getUserApplications(userId: string): Promise<ApplicationWithDetails[]> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('applications')
        .select('*, role:roles_needed(*, project:organizations_or_projects(*))')
        .eq('applicant_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching user applications:', error);
        return [];
      }

      return (data || []).map((app) => ({
        ...app,
        role: app.role,
        project: app.role?.project,
      }));
    }

    const applications = getLocalItem<Application[]>(STORAGE_KEY_APPLICATIONS, INITIAL_APPLICATIONS);
    const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS);

    const userApps = applications.filter((a) => a.applicant_id === userId);
    return userApps.map((a) => {
      const role = roles.find((r) => r.id === a.role_id);
      const project = role ? projects.find((p) => p.id === role.project_id) : undefined;
      return {
        ...a,
        role,
        project,
      };
    });
  },

  async getApplicationsForCreator(creatorId: string): Promise<ApplicationWithDetails[]> {
    if (isSupabaseConfigured()) {
      // Get all projects owned by creator
      const { data: myProjects } = await supabase
        .from('organizations_or_projects')
        .select('id')
        .eq('creator_id', creatorId);

      const projectIds = (myProjects || []).map((p) => p.id);
      if (projectIds.length === 0) return [];

      // Get roles in these projects
      const { data: myRoles } = await supabase
        .from('roles_needed')
        .select('id')
        .in('project_id', projectIds);

      const roleIds = (myRoles || []).map((r) => r.id);
      if (roleIds.length === 0) return [];

      const { data: apps, error } = await supabase
        .from('applications')
        .select('*, applicant:profiles(*), role:roles_needed(*, project:organizations_or_projects(*))')
        .in('role_id', roleIds)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching creator applications:', error);
        return [];
      }

      return (apps || []).map((a) => ({
        ...a,
        role: a.role,
        project: a.role?.project,
        applicant: a.applicant,
      }));
    }

    const applications = getLocalItem<Application[]>(STORAGE_KEY_APPLICATIONS, INITIAL_APPLICATIONS);
    const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
    const projects = getLocalItem<Project[]>(STORAGE_KEY_PROJECTS, INITIAL_PROJECTS);
    const profiles = getLocalItem<Profile[]>(STORAGE_KEY_PROFILES, INITIAL_PROFILES);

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
          role,
          project,
          applicant,
        };
      });
  },

  async updateApplicationStatus(
    applicationId: string,
    status: ApplicationStatus
  ): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from('applications')
        .update({ status })
        .eq('id', applicationId);
      if (error) throw error;
      return;
    }

    const applications = getLocalItem<Application[]>(STORAGE_KEY_APPLICATIONS, INITIAL_APPLICATIONS);
    const idx = applications.findIndex((a) => a.id === applicationId);
    if (idx >= 0) {
      applications[idx].status = status;
      setLocalItem(STORAGE_KEY_APPLICATIONS, applications);
    }
  },

  // Reset demo storage to fresh state if needed
  resetDemoData(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(STORAGE_KEY_PROFILES);
    localStorage.removeItem(STORAGE_KEY_PROJECTS);
    localStorage.removeItem(STORAGE_KEY_ROLES);
    localStorage.removeItem(STORAGE_KEY_APPLICATIONS);
  },
};
