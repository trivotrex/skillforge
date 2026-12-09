import type { Metadata } from 'next';
import ProfileDetailClient from './ProfileDetailClient';
import { getShareableProfileById } from '@/lib/ogData';
import { buildSocialMetadata } from '@/lib/seo';

interface ProfilePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
  const { id } = await params;
  const profile = await getShareableProfileById(id);

  if (!profile) {
    return buildSocialMetadata({
      title: 'Verified Campus Builder | SkillForge',
      description: 'View verified student skills, portfolio, and campus squad availability on SkillForge.',
      path: `/profile/${encodeURIComponent(id)}`,
      imagePath: '/og/talent.png?v=3',
      type: 'profile',
    });
  }

  const univShort = profile.university?.short_name || 'Campus';
  const univName = profile.university?.name || 'SkillForge Campus Network';
  const topSkills = (profile.skill_tags ?? []).slice(0, 5).join(', ');
  const majorPart = profile.major || 'University Student';
  const cohortPart = profile.cohort_year ? `Class of ${profile.cohort_year}` : '';
  const summaryPrefix = [majorPart, univName, cohortPart].filter(Boolean).join(' · ');

  const description = topSkills
    ? `${summaryPrefix}. Skills: ${topSkills}.`
    : profile.bio?.trim() || `${summaryPrefix} — Verified student builder on SkillForge.`;

  return buildSocialMetadata({
    title: `${profile.full_name || 'Student Builder'} (${univShort}) — ${majorPart} | SkillForge`,
    description,
    path: `/profile/${encodeURIComponent(id)}`,
    imagePath: `/api/og?type=profile&id=${encodeURIComponent(id)}`,
    imageAlt: `${profile.full_name || 'Student Builder'} (${univShort}) — ${majorPart}`,
    type: 'profile',
  });
}

export default function PublicProfilePage() {
  return <ProfileDetailClient />;
}
