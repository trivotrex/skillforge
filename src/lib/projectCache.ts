import type { ProjectWithRoles } from '@/types/database';

// A just-published project is cached for the client-side redirect so the
// detail page can render it immediately instead of flashing a skeleton or a
// transient 404 while the database read catches up.
let cachedProject: ProjectWithRoles | null = null;

export function cacheProject(project: ProjectWithRoles) {
  cachedProject = project;
}

export function getCachedProject(id: string) {
  return cachedProject?.id === id ? cachedProject : null;
}

export function clearCachedProject(id?: string) {
  if (!id || cachedProject?.id === id) cachedProject = null;
}
