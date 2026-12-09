import type { Metadata } from 'next';
import { buildSocialMetadata } from '@/lib/seo';

export const metadata: Metadata = buildSocialMetadata({
  title: 'Sign In with University Google or Campus Email | SkillForge',
  description:
    'Campus-only access for .ac.id and .edu students via Google OAuth or OTP, with optional smart profile autofill.',
  path: '/login',
  imagePath: '/og/login.png?v=3',
  imageAlt: 'SkillForge University Portal — Sign in with your university Google account',
});

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
