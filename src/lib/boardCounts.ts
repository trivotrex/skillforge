import type { ProjectWithRoles } from '@/types/database';
import { isProjectExpired } from '@/lib/projectDeadline';

export interface OpenBoardCounts {
  projects: number;
  roles: number;
  campuses: number;
}

/**
 * The single definition of "open" used by the homepage hero, the board, the
 * featured closing text, campus spotlight sums and the About counters:
 * an open project is status === 'Open' with at least one open role;
 * an open role is status === 'Open' inside an open project.
 */
export function computeOpenBoardCounts(projects: ProjectWithRoles[]): OpenBoardCounts {
  let projectCount = 0;
  let roleCount = 0;
  const campusIds = new Set<string>();
  for (const project of projects) {
    if (project.status !== 'Open' || isProjectExpired(project)) continue;
    const openRoles = project.roles.filter((role) => role.status === 'Open').length;
    if (openRoles === 0) continue;
    projectCount += 1;
    roleCount += openRoles;
    if (project.university_id) {
      campusIds.add(project.university_id);
    }
  }
  return { projects: projectCount, roles: roleCount, campuses: campusIds.size };
}
