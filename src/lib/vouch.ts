import type { ProjectVouch, TrustSummary } from '@/types/database';

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString();

/**
 * Seeded real vouch records for demo/sandbox mode so Trust Scores are always
 * computed from actual vouch records rather than hardcoded marketing strings.
 */
export const INITIAL_VOUCHES: ProjectVouch[] = [
  {
    id: 'vouch-1',
    project_id: 'proj-1',
    voucher_id: 'user-demo-2',
    vouchee_id: 'user-demo-1',
    vouched_skills: ['Next.js', 'TypeScript', 'Tailwind CSS'],
    reliability_rating: 5,
    comment: 'Shipped the entire frontend ahead of demo day and helped debug API auth.',
    created_at: daysAgo(18),
  },
  {
    id: 'vouch-2',
    project_id: 'proj-2',
    voucher_id: 'creator-1',
    vouchee_id: 'user-demo-1',
    vouched_skills: ['TypeScript', 'PostgreSQL / Supabase'],
    reliability_rating: 5,
    comment: 'Reliable communicator, zero missed standups.',
    created_at: daysAgo(11),
  },
  {
    id: 'vouch-3',
    project_id: 'proj-1',
    voucher_id: 'user-demo-1',
    vouchee_id: 'user-demo-2',
    vouched_skills: ['Figma', 'UI/UX Design'],
    reliability_rating: 5,
    comment: 'Delivered a clean component system in 48 hours.',
    created_at: daysAgo(17),
  },
  {
    id: 'vouch-4',
    project_id: 'proj-3',
    voucher_id: 'user-demo-5',
    vouchee_id: 'user-demo-2',
    vouched_skills: ['Figma', 'UI/UX Design', 'Graphic Design (Photoshop/Illustrator)'],
    reliability_rating: 4,
    comment: 'Great eye for layout and responsive polish.',
    created_at: daysAgo(9),
  },
  {
    id: 'vouch-5',
    project_id: 'proj-2',
    voucher_id: 'user-demo-1',
    vouchee_id: 'user-demo-3',
    vouched_skills: ['Financial Modeling & Budgeting', 'Public Relations & Sponsorship'],
    reliability_rating: 5,
    comment: 'Closed two campus sponsors before our pitch.',
    created_at: daysAgo(14),
  },
  {
    id: 'vouch-6',
    project_id: 'proj-1',
    voucher_id: 'user-demo-3',
    vouchee_id: 'creator-1',
    vouched_skills: ['Product Strategy', 'Next.js'],
    reliability_rating: 5,
    comment: 'Clear scope, fast feedback, and organized sprint board.',
    created_at: daysAgo(21),
  },
  {
    id: 'vouch-7',
    project_id: 'proj-2',
    voucher_id: 'user-demo-2',
    vouchee_id: 'creator-1',
    vouched_skills: ['Project Management', 'Product Strategy'],
    reliability_rating: 4,
    comment: 'Kept the whole cross-campus team aligned.',
    created_at: daysAgo(12),
  },
  {
    id: 'vouch-8',
    project_id: 'proj-3',
    voucher_id: 'user-demo-1',
    vouchee_id: 'user-demo-5',
    vouched_skills: ['Figma', 'UI/UX Design', 'React'],
    reliability_rating: 5,
    comment: 'Turned rough wireframes into interactive prototypes quickly.',
    created_at: daysAgo(7),
  },
  {
    id: 'vouch-9',
    project_id: 'proj-2',
    voucher_id: 'user-demo-3',
    vouchee_id: 'user-demo-6',
    vouched_skills: ['Python', 'Data Analysis (SQL, Pandas)'],
    reliability_rating: 5,
    comment: 'Clean SQL pipelines and clear explanations for non-technical judges.',
    created_at: daysAgo(6),
  },
];

/**
 * Compute Trust Score and verified skill summary from real ProjectVouch rows.
 * Returns null trustScore ("New Builder") when vouchCount === 0.
 */
export function computeTrustSummary(
  vouches: ProjectVouch[],
  profileSkills: string[] = []
): TrustSummary {
  if (!vouches || vouches.length === 0) {
    return {
      trustScore: null,
      vouchCount: 0,
      verifiedSkills: [],
      skillAccuracyPct: 0,
    };
  }

  const avgRating =
    vouches.reduce((sum, item) => sum + Math.max(1, Math.min(5, item.reliability_rating || 5)), 0) /
    vouches.length;

  // Weighted score: average rating (out of 5) mapped to 60–100%, with slight confidence ramp for 1 vouch.
  const rawPct = (avgRating / 5) * 100;
  const confidenceFactor = vouches.length === 1 ? 0.94 : Math.min(1, 0.95 + vouches.length * 0.015);
  const trustScore = Math.max(60, Math.min(100, Math.round(rawPct * confidenceFactor)));

  const skillCounts = new Map<string, number>();
  vouches.forEach((v) => {
    (v.vouched_skills ?? []).forEach((skill) => {
      skillCounts.set(skill, (skillCounts.get(skill) ?? 0) + 1);
    });
  });

  const verifiedSkills = Array.from(skillCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([skill, count]) => ({ skill, count }));

  const normalizedProfileSkills = new Set(profileSkills.map((s) => s.toLowerCase()));
  const matchedProfileSkills =
    normalizedProfileSkills.size > 0
      ? verifiedSkills.filter((item) => normalizedProfileSkills.has(item.skill.toLowerCase())).length
      : verifiedSkills.length;

  const skillAccuracyPct =
    normalizedProfileSkills.size > 0
      ? Math.min(100, Math.round((matchedProfileSkills / normalizedProfileSkills.size) * 100))
      : verifiedSkills.length > 0
        ? 100
        : 0;

  return {
    trustScore,
    vouchCount: vouches.length,
    verifiedSkills,
    skillAccuracyPct,
  };
}
