const fs = require('fs');

let code = fs.readFileSync('src/lib/supabaseClient.ts', 'utf8');

// Normalize line endings to LF for consistent matching
const isCRLF = code.includes('\r\n');
if (isCRLF) {
  code = code.replace(/\r\n/g, '\n');
}

// 1. Replace updateProjectStatus and add deleteProject
const oldProjectStatus = `  async updateProjectStatus(projectId: string, status: ProjectStatus): Promise<void> {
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
  },`;

const newProjectStatus = `  async updateProjectStatus(projectId: string, status: ProjectStatus): Promise<void> {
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
          .update({ status: 'Closed' })
          .eq('project_id', projectId);
        if (roleErr) console.error('Error cascading project closure to roles:', roleErr);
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
            r.status = 'Closed';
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
  },`;

if (!code.includes(oldProjectStatus)) {
  console.error('Could not find oldProjectStatus');
  process.exit(1);
}
code = code.replace(oldProjectStatus, newProjectStatus);

// 2. Replace submitApplication with closed role/project guard
const oldSubmitApp = `  // Applications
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

    const existing = applications.find(
      (a) => a.role_id === roleId && a.applicant_id === applicantId
    );
    if (existing) {
      throw new Error('You have already applied for this role.');
    }

    const newApp: Application = {
      id: \`app-\${Date.now()}\`,
      role_id: roleId,
      applicant_id: applicantId,
      message,
      status: 'Pending',
      created_at: new Date().toISOString(),
    };

    applications.unshift(newApp);
    setLocalItem(STORAGE_KEY_APPLICATIONS, applications);
    return newApp;
  },`;

const newSubmitApp = `  // Applications
  async submitApplication(
    roleId: string,
    applicantId: string,
    message: string
  ): Promise<Application> {
    if (isSupabaseConfigured()) {
      // Bug #1 & #2 guard: verify role and project status
      const { data: roleData, error: roleFetchErr } = await supabase
        .from('roles_needed')
        .select('id, status, project:organizations_or_projects(id, status)')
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

      if (error) {
        if (error.code === '23505') {
          throw new Error('You have already applied for this role.');
        }
        throw error;
      }
      return data;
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
      throw new Error('You have already applied for this role.');
    }

    const newApp: Application = {
      id: \`app-\${Date.now()}\`,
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

  async withdrawApplication(applicationId: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from('applications')
        .delete()
        .eq('id', applicationId);
      if (error) throw error;
      return;
    }

    const applications = getLocalItem<Application[]>(STORAGE_KEY_APPLICATIONS, INITIAL_APPLICATIONS).filter(
      (a) => a.id !== applicationId
    );
    setLocalItem(STORAGE_KEY_APPLICATIONS, applications);
  },`;

if (!code.includes(oldSubmitApp)) {
  console.error('Could not find oldSubmitApp');
  process.exit(1);
}
code = code.replace(oldSubmitApp, newSubmitApp);

// 3. Replace updateApplicationStatus to auto-close/fill role on Accepted
const oldAppStatus = `  async updateApplicationStatus(
    applicationId: string,
    status: ApplicationStatus
  ): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from('applications')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', applicationId);
      if (error) throw error;
      return;
    }

    const applications = getLocalItem<Application[]>(STORAGE_KEY_APPLICATIONS, INITIAL_APPLICATIONS);
    const idx = applications.findIndex((a) => a.id === applicationId);
    if (idx >= 0) {
      applications[idx].status = status;
      applications[idx].updated_at = new Date().toISOString();
      setLocalItem(STORAGE_KEY_APPLICATIONS, applications);
    }
  },`;

const newAppStatus = `  async updateApplicationStatus(
    applicationId: string,
    status: ApplicationStatus
  ): Promise<void> {
    if (isSupabaseConfigured()) {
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
      }
      return;
    }

    const applications = getLocalItem<Application[]>(STORAGE_KEY_APPLICATIONS, INITIAL_APPLICATIONS);
    const idx = applications.findIndex((a) => a.id === applicationId);
    if (idx >= 0) {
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
      }
    }
  },`;

if (!code.includes(oldAppStatus)) {
  console.error('Could not find oldAppStatus');
  process.exit(1);
}
code = code.replace(oldAppStatus, newAppStatus);

if (isCRLF) {
  code = code.replace(/\n/g, '\r\n');
}

fs.writeFileSync('src/lib/supabaseClient.ts', code, 'utf8');
console.log('Successfully updated src/lib/supabaseClient.ts!');
