import type { ProjectWithRoles } from '@/types/database';
import { parseProjectDeadlineMs } from './projectDeadline';
import { calculateSkillMatch } from './matchmaking';
import { isProjectBoosted, isProjectPro } from './subscription';

export type BoardSort = 'recommended' | 'match' | 'newest' | 'roles' | 'closing';

function openRoleCount(project: ProjectWithRoles): number {
  if (project.status !== 'Open') return 0;
  return project.roles.filter((role) => role.status === 'Open').length;
}

function bestMatch(project: ProjectWithRoles, skills: string[]): number {
  return Math.max(
    0,
    ...project.roles
      .filter((role) => role.status === 'Open')
      .map((role) => calculateSkillMatch(skills, role.required_skills).scorePercentage)
  );
}

/**
 * One ordering rule for the home board and /opportunities:
 * active hiring projects (open roles > 0) first, then Pro highlighted →
 * best skill match → newest.
 */
export function sortProjectsForBoard(
  projects: ProjectWithRoles[],
  sortBy: BoardSort,
  userSkills: string[]
): ProjectWithRoles[] {
  return [...projects].sort((a, b) => {
    const pinDiff = Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned));
    if (pinDiff !== 0) return pinDiff;

    const aHasOpen = openRoleCount(a) > 0;
    const bHasOpen = openRoleCount(b) > 0;
    if (aHasOpen !== bHasOpen) return bHasOpen ? 1 : -1;

    if (sortBy === 'recommended') {
      const boostDiff = Number(isProjectBoosted(b)) - Number(isProjectBoosted(a));
      if (boostDiff !== 0) return boostDiff;
      const proDiff = Number(isProjectPro(b)) - Number(isProjectPro(a));
      if (proDiff !== 0) return proDiff;
      const scoreDiff = bestMatch(b, userSkills) - bestMatch(a, userSkills);
      if (scoreDiff !== 0) return scoreDiff;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }

    if (sortBy === 'newest') {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }

    if (sortBy === 'roles') {
      return openRoleCount(b) - openRoleCount(a);
    }

    if (sortBy === 'closing') {
      const aDate = parseProjectDeadlineMs(a.application_deadline) ?? Number.POSITIVE_INFINITY;
      const bDate = parseProjectDeadlineMs(b.application_deadline) ?? Number.POSITIVE_INFINITY;
      if (aDate === bDate) return 0;
      return aDate < bDate ? -1 : 1;
    }

    return bestMatch(b, userSkills) - bestMatch(a, userSkills);
  });
}
