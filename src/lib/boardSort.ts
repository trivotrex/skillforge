import type { ProjectWithRoles } from '@/types/database';
import { calculateSkillMatch } from './matchmaking';
import { isProjectPro } from './subscription';

export type BoardSort = 'recommended' | 'match' | 'newest' | 'roles';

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
 * Pro highlighted → best skill match → newest.
 */
export function sortProjectsForBoard(
  projects: ProjectWithRoles[],
  sortBy: BoardSort,
  userSkills: string[]
): ProjectWithRoles[] {
  return [...projects].sort((a, b) => {
    if (sortBy === 'recommended') {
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
      const aOpen = a.status === 'Open' ? a.roles.filter((role) => role.status === 'Open').length : 0;
      const bOpen = b.status === 'Open' ? b.roles.filter((role) => role.status === 'Open').length : 0;
      return bOpen - aOpen;
    }

    return bestMatch(b, userSkills) - bestMatch(a, userSkills);
  });
}
