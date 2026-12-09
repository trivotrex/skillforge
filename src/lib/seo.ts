import type { Metadata } from 'next';

export const CANONICAL_SITE_URL = (() => {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.skillforge.my.id').replace(
    /\/+$/,
    ''
  );
  // Vercel redirects apex skillforge.my.id -> www.skillforge.my.id (308);
  // keep OG tags on the canonical www origin so WhatsApp/social scrapers never hit a redirect.
  return raw === 'https://skillforge.my.id' ? 'https://www.skillforge.my.id' : raw;
})();

export interface SocialMetadataOptions {
  title: string;
  description: string;
  path?: string;
  imagePath?: string;
  imageAlt?: string;
  type?: 'website' | 'profile' | 'article';
}

export function resolveAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${CANONICAL_SITE_URL}${normalizedPath}`;
}

function inferOgImageMimeType(imagePath: string): 'image/jpeg' | 'image/png' {
  const pathWithoutQuery = imagePath.split('?')[0]?.toLowerCase() ?? '';
  if (
    pathWithoutQuery.endsWith('.jpg') ||
    pathWithoutQuery.endsWith('.jpeg') ||
    pathWithoutQuery.startsWith('/api/og') ||
    /\/api\/og$/i.test(pathWithoutQuery)
  ) {
    return 'image/jpeg';
  }
  return 'image/png';
}

/**
 * Builds canonical, Open Graph, and Twitter Card metadata tailored to a route
 * so WhatsApp, Discord, Telegram, Slack, and X show rich topic-accurate previews.
 */
export function buildSocialMetadata({
  title,
  description,
  path = '/',
  imagePath = '/og-preview-v4.jpg',
  imageAlt,
  type = 'website',
}: SocialMetadataOptions): Metadata {
  const canonicalUrl = resolveAbsoluteUrl(path);
  const imageUrl = resolveAbsoluteUrl(imagePath);
  const imageType = inferOgImageMimeType(imagePath);
  const alt = imageAlt || title;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type,
      locale: 'en_US',
      url: canonicalUrl,
      siteName: 'SkillForge',
      title,
      description,
      images: [
        {
          url: imageUrl,
          secureUrl: imageUrl,
          width: 1200,
          height: 630,
          type: imageType,
          alt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt,
        },
      ],
    },
  };
}
