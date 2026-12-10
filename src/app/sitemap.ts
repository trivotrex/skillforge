import type { MetadataRoute } from 'next';
import { CANONICAL_SITE_URL } from '@/lib/seo';
import { isSupabaseConfigured, supabase } from '@/lib/supabaseClient';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${CANONICAL_SITE_URL}/`, lastModified: now, changeFrequency: 'hourly', priority: 1 },
    {
      url: `${CANONICAL_SITE_URL}/opportunities`,
      lastModified: now,
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    {
      url: `${CANONICAL_SITE_URL}/talent`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.85,
    },
    {
      url: `${CANONICAL_SITE_URL}/pricing`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${CANONICAL_SITE_URL}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${CANONICAL_SITE_URL}/help`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${CANONICAL_SITE_URL}/contact`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${CANONICAL_SITE_URL}/privacy`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${CANONICAL_SITE_URL}/terms`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];

  if (!isSupabaseConfigured()) {
    return staticRoutes;
  }

  try {
    const [projectsRes, profilesRes] = await Promise.all([
      supabase
        .from('organizations_or_projects')
        .select('id, created_at')
        .eq('status', 'Open')
        .order('created_at', { ascending: false })
        .limit(200),
      supabase
        .from('profiles')
        .select('id, created_at')
        .neq('full_name', '')
        .order('created_at', { ascending: false })
        .limit(200),
    ]);

    const projectEntries: MetadataRoute.Sitemap = (projectsRes.data ?? []).map((p) => ({
      url: `${CANONICAL_SITE_URL}/projects/${encodeURIComponent(p.id)}`,
      lastModified: p.created_at ? new Date(p.created_at) : now,
      changeFrequency: 'daily',
      priority: 0.75,
    }));

    const profileEntries: MetadataRoute.Sitemap = (profilesRes.data ?? []).map((pr) => ({
      url: `${CANONICAL_SITE_URL}/profile/${encodeURIComponent(pr.id)}`,
      lastModified: pr.created_at ? new Date(pr.created_at) : now,
      changeFrequency: 'weekly',
      priority: 0.6,
    }));

    return [...staticRoutes, ...projectEntries, ...profileEntries];
  } catch (err) {
    console.warn('Sitemap dynamic fetch skipped:', err);
    return staticRoutes;
  }
}
