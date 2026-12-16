import { dataService } from '@/lib/supabaseClient';
import { computeOpenBoardCounts, type OpenBoardCounts } from '@/lib/boardCounts';
import { isProjectExpired } from '@/lib/projectDeadline';
import type { ProjectWithRoles } from '@/types/database';
import HomePageClient from './HomePageClient';

export const revalidate = 60;

export default async function Page() {
  let initialCounts: OpenBoardCounts | null = null;
  let initialProjects: ProjectWithRoles[] | null = null;
  try {
    const projects = (await dataService.getProjects()).filter(
      (project) => !isProjectExpired(project)
    );
    initialProjects = projects;
    initialCounts = computeOpenBoardCounts(projects);
  } catch (error) {
    console.error('Could not load initial board counts', error);
  }

  return <HomePageClient initialCounts={initialCounts} initialProjects={initialProjects} />;
}
