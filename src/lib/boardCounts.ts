import type { ProjectWithRoles } from '@/types/database';

export interface OpenBoardCounts {
  projects: number;
  roles: number;
}

/**
 * The single definition of "open" used by the homepage hero, the board, the
 * featured closing text, campus spotlight sums and the About counters:
 * an open project is status === 'Open'; an open role is status === 'Open'
 * inside an open project.
 */
export function computeOpenBoardCounts(projects: ProjectWithRoles[]): OpenBoardCounts {
  let projectCount = 0;
  let roleCount = 0;
  for (const project of projects) {
    if (project.status !== 'Open') continue;
    projectCount += 1;
    for (const role of project.roles) {
      if (role.status === 'Open') roleCount += 1;
    }
  }
  return { projects: projectCount, roles: roleCount };
}
