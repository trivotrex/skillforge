import type { Metadata } from 'next';
import { buildSocialMetadata } from '@/lib/seo';

export const metadata: Metadata = buildSocialMetadata({
  title: 'Open Campus Roles & Projects | SkillForge',
  description:
    'Browse open roles across hackathons, student startups, and UKM oprec — ranked by your real skill compatibility.',
  path: '/opportunities',
  imagePath: '/og/opportunities.png',
  imageAlt: 'SkillForge Open Roles Board — Browse open campus roles built for your stack',
});

export default function OpportunitiesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
