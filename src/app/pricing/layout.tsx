import type { Metadata } from 'next';
import { buildSocialMetadata } from '@/lib/seo';

export const metadata: Metadata = buildSocialMetadata({
  title: 'Campus Plans, Project Boosts & Card FX | SkillForge',
  description:
    'Start free as a campus explorer, or upgrade to Plus, Pro Builder, Project Boosts, and custom Card Themes via instant QRIS.',
  path: '/pricing',
  imagePath: '/og/pricing.png?v=3',
  imageAlt: 'SkillForge Pricing & Card Studio — Boost recruitment and customize your project card',
});

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
