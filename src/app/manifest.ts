import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SkillForge — Campus Skill-Matching & Project Recruitment',
    short_name: 'SkillForge',
    description:
      'Discover hackathons, student startups, and UKM teams across Indonesian universities with live skill-compatibility scores.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0b0c14',
    theme_color: '#d94826',
    icons: [
      {
        src: '/icon.svg?v=4',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/apple-icon.png?v=4',
        sizes: '180x180',
        type: 'image/png',
      },
      {
        src: '/favicon.ico?v=4',
        sizes: 'any',
        type: 'image/x-icon',
      },
    ],
  };
}
