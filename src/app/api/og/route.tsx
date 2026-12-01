import { ImageResponse } from 'next/og';
import {
  OG_IMAGE_SIZE,
  renderProfileOgTemplate,
  renderProjectOgTemplate,
  renderStaticOgTemplate,
  type StaticOgTopic,
} from '@/lib/ogTemplates';
import { getShareableProfileById, getShareableProjectById } from '@/lib/ogData';
import { isProjectPro } from '@/lib/subscription';

export const runtime = 'nodejs';

const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
};

const VALID_TOPICS = new Set<StaticOgTopic>([
  'home',
  'opportunities',
  'talent',
  'pricing',
  'about',
  'login',
]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = (searchParams.get('type') || 'home').toLowerCase();
  const id = (searchParams.get('id') || '').trim();

  try {
    if (type === 'project' && id) {
      const project = await getShareableProjectById(id);
      if (project) {
        return new ImageResponse(
          renderProjectOgTemplate({
            title: project.title,
            description: project.description,
            category: project.category || 'Campus Project',
            universityName: project.university?.name || 'SkillForge Campus Network',
            universityShort: project.university?.short_name || 'CAMPUS',
            status: project.status,
            isCrossCampus: project.is_cross_campus,
            isPro: isProjectPro(project),
            roles: (project.roles ?? []).map((role) => ({
              roleTitle: role.role_title,
              status: role.status,
              skills: role.required_skills ?? [],
            })),
          }),
          {
            ...OG_IMAGE_SIZE,
            headers: CACHE_HEADERS,
          }
        );
      }
    }

    if (type === 'profile' && id) {
      const profile = await getShareableProfileById(id);
      if (profile) {
        return new ImageResponse(
          renderProfileOgTemplate({
            fullName: profile.full_name || 'Verified Student',
            universityName: profile.university?.name || 'SkillForge Campus Network',
            universityShort: profile.university?.short_name || 'CAMPUS',
            major: profile.major || 'University Student',
            cohortYear: profile.cohort_year || new Date().getFullYear(),
            bio: profile.bio || '',
            skills: profile.skill_tags ?? [],
            trustScore: profile.trust_score ?? null,
            vouchCount: profile.vouch_count ?? 0,
            isAvailable: profile.is_available_for_workmates !== false,
          }),
          {
            ...OG_IMAGE_SIZE,
            headers: CACHE_HEADERS,
          }
        );
      }
    }

    const topic: StaticOgTopic = VALID_TOPICS.has(type as StaticOgTopic)
      ? (type as StaticOgTopic)
      : 'home';

    return new ImageResponse(renderStaticOgTemplate(topic), {
      ...OG_IMAGE_SIZE,
      headers: CACHE_HEADERS,
    });
  } catch (err) {
    console.warn('Dynamic OG generation fallback:', err);
    return new ImageResponse(renderStaticOgTemplate('home'), {
      ...OG_IMAGE_SIZE,
      headers: CACHE_HEADERS,
    });
  }
}
