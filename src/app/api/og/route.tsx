import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ReactElement } from 'react';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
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

type OgFontConfig = {
  name: string;
  data: ArrayBuffer;
  weight: 500 | 600 | 700;
  style: 'normal';
};

let backdropPromise: Promise<string | undefined> | null = null;
let fontsPromise: Promise<OgFontConfig[] | undefined> | null = null;

function toArrayBuffer(buf: Buffer): ArrayBuffer {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

function loadBackdropDataUrl(): Promise<string | undefined> {
  if (!backdropPromise) {
    backdropPromise = readFile(join(process.cwd(), 'public/images/hero-campus-studio.jpg'))
      .then((buf) => `data:image/jpeg;base64,${buf.toString('base64')}`)
      .catch(() => undefined);
  }
  return backdropPromise;
}

function loadOgFonts(): Promise<OgFontConfig[] | undefined> {
  if (!fontsPromise) {
    const fontDir = join(process.cwd(), 'src/assets/og-fonts');
    fontsPromise = Promise.all([
      readFile(join(fontDir, 'BricolageGrotesque-Bold.ttf')),
      readFile(join(fontDir, 'PlusJakartaSans-Medium.ttf')),
      readFile(join(fontDir, 'PlusJakartaSans-SemiBold.ttf')),
      readFile(join(fontDir, 'PlusJakartaSans-Bold.ttf')),
    ])
      .then(([bricolageBold, jakartaMedium, jakartaSemiBold, jakartaBold]) => [
        {
          name: 'Bricolage Grotesque',
          data: toArrayBuffer(bricolageBold),
          weight: 700 as const,
          style: 'normal' as const,
        },
        {
          name: 'Plus Jakarta Sans',
          data: toArrayBuffer(jakartaMedium),
          weight: 500 as const,
          style: 'normal' as const,
        },
        {
          name: 'Plus Jakarta Sans',
          data: toArrayBuffer(jakartaSemiBold),
          weight: 600 as const,
          style: 'normal' as const,
        },
        {
          name: 'Plus Jakarta Sans',
          data: toArrayBuffer(jakartaBold),
          weight: 700 as const,
          style: 'normal' as const,
        },
      ])
      .catch(() => undefined);
  }
  return fontsPromise;
}

async function toOptimizedOgResponse(
  element: ReactElement,
  fonts: OgFontConfig[] | undefined
): Promise<Response> {
  const pngRes = new ImageResponse(element, {
    ...OG_IMAGE_SIZE,
    fonts,
    headers: CACHE_HEADERS,
  });

  try {
    const pngBuffer = Buffer.from(await pngRes.arrayBuffer());
    const jpegBuffer = await sharp(pngBuffer)
      .jpeg({ quality: 86, mozjpeg: true, progressive: true })
      .toBuffer();

    return new Response(new Uint8Array(jpegBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        ...CACHE_HEADERS,
      },
    });
  } catch {
    return pngRes;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = (searchParams.get('type') || 'home').toLowerCase();
  const id = (searchParams.get('id') || '').trim();

  const [backdropDataUrl, fonts] = await Promise.all([loadBackdropDataUrl(), loadOgFonts()]);

  try {
    if (type === 'project' && id) {
      const project = await getShareableProjectById(id);
      if (project) {
        return await toOptimizedOgResponse(
          renderProjectOgTemplate(
            {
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
            },
            backdropDataUrl
          ),
          fonts
        );
      }
    }

    if (type === 'profile' && id) {
      const profile = await getShareableProfileById(id);
      if (profile) {
        return await toOptimizedOgResponse(
          renderProfileOgTemplate(
            {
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
            },
            backdropDataUrl
          ),
          fonts
        );
      }
    }

    const topic: StaticOgTopic = VALID_TOPICS.has(type as StaticOgTopic)
      ? (type as StaticOgTopic)
      : 'home';

    return await toOptimizedOgResponse(renderStaticOgTemplate(topic, backdropDataUrl), fonts);
  } catch (err) {
    console.warn('Dynamic OG generation fallback:', err);
    return await toOptimizedOgResponse(renderStaticOgTemplate('home', backdropDataUrl), fonts);
  }
}
