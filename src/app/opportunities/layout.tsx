import type { Metadata } from 'next';
import { buildSocialMetadata } from '@/lib/seo';

export const metadata: Metadata = buildSocialMetadata({
  title: 'Open Campus Roles & Projects | SkillForge',
  description:
    'Browse open roles across campus committees (kepanitiaan), UKM/organizations, competitions, hackathons, and student projects — ranked by your real skill compatibility.',
  path: '/opportunities',
  imagePath: '/og/opportunities.png?v=3',
  imageAlt: 'SkillForge Open Roles Board — Browse open campus roles built for your skills',
});

export default function OpportunitiesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
