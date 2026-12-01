import { cache } from 'react';
import { dataService } from './supabaseClient';
import { INITIAL_PROFILES, INITIAL_PROJECTS, INITIAL_ROLES } from './initialData';
import { PRESEEDED_UNIVERSITIES } from './universities';
import { isProjectPro } from './subscription';
import type { Profile, ProjectWithRoles, University } from '@/types/database';

function findUniversity(universityId?: string | null, existing?: University | null): University | undefined {
  if (existing) return existing;
  if (!universityId) return undefined;
  return PRESEEDED_UNIVERSITIES.find((u) => u.id === universityId);
}

/**
 * Deduplicated server/route lookup for a project with its roles and university.
 * Falls back to seeded prototype projects when running without live DB rows.
 */
export const getShareableProjectById = cache(async (id: string): Promise<ProjectWithRoles | null> => {
  if (!id) return null;
  try {
    const live = await dataService.getProjectById(id);
    if (live) {
      return {
        ...live,
        university: findUniversity(live.university_id, live.university),
        is_pro_highlighted: isProjectPro(live),
      };
    }
  } catch {
    // Fall back to seeded demo project below.
  }

  const demoProj = INITIAL_PROJECTS.find((p) => p.id === id);
  if (!demoProj) return null;

  const roles = INITIAL_ROLES.filter((r) => r.project_id === demoProj.id);
  const creator = INITIAL_PROFILES.find((p) => p.id === demoProj.creator_id);
  return {
    ...demoProj,
    university: findUniversity(demoProj.university_id, demoProj.university),
    creator,
    roles,
  };
});

/**
 * Deduplicated server/route lookup for a public student profile.
 * Falls back to seeded prototype profiles when running without live DB rows.
 */
export const getShareableProfileById = cache(async (id: string): Promise<Profile | null> => {
  if (!id) return null;
  try {
    const live = await dataService.getProfile(id);
    if (live) {
      return {
        ...live,
        university: findUniversity(live.university_id, live.university),
      };
    }
  } catch {
    // Fall back to seeded demo profile below.
  }

  const demoProf = INITIAL_PROFILES.find((p) => p.id === id);
  if (!demoProf) return null;

  return {
    ...demoProf,
    university: findUniversity(demoProf.university_id, demoProf.university),
  };
});
