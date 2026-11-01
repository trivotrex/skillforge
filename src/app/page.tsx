import { dataService } from '@/lib/supabaseClient';
import { computeOpenBoardCounts, type OpenBoardCounts } from '@/lib/boardCounts';
import HomePageClient from './HomePageClient';

export const dynamic = 'force-dynamic';

export default async function Page() {
  let initialCounts: OpenBoardCounts | null = null;
  try {
    const projects = await dataService.getProjects();
    initialCounts = computeOpenBoardCounts(projects);
  } catch (error) {
    console.error('Could not load initial board counts', error);
  }

  return <HomePageClient initialCounts={initialCounts} />;
}
