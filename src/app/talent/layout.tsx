import type { Metadata } from 'next';
import { buildSocialMetadata } from '@/lib/seo';

export const metadata: Metadata = buildSocialMetadata({
  title: 'Verified Campus Builders & Workmates | SkillForge',
  description:
    'Discover verified .ac.id and .edu student developers, designers, and operators ready to join campus squads.',
  path: '/talent',
  imagePath: '/og/talent.png?v=3',
  imageAlt: 'SkillForge Talent Directory — Recruit verified student builders across campuses',
});

export default function TalentLayout({ children }: { children: React.ReactNode }) {
  return children;
}
