import type { Metadata } from 'next';
import { buildSocialMetadata } from '@/lib/seo';

export const metadata: Metadata = buildSocialMetadata({
  title: 'How SkillForge Works — Campus Squad Assembly | SkillForge',
  description:
    'Verified .ac.id and .edu campus identity, transparent skill-overlap scoring, and direct E2EE team coordination.',
  path: '/about',
  imagePath: '/og/about.png?v=3',
  imageAlt: 'How SkillForge Works — From campus email to shipped student teams',
});

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
