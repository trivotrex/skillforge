import { SmartMatchResult } from '@/types/database';

function normalizeSkill(skill: string): string {
  return skill
    .toLowerCase()
    .trim()
    .replace(/[.\s_-]/g, '');
}

/**
 * Calculates match percentage and identifies matched vs missing skills
 * between an applicant's profile skill tags and a role's required skills.
 */
export function calculateSkillMatch(
  userSkills: string[] = [],
  requiredSkills: string[] = []
): SmartMatchResult {
  if (!requiredSkills || requiredSkills.length === 0) {
    return {
      scorePercentage: 100,
      matchedCount: 0,
      totalCount: 0,
      matchedSkills: [],
      missingSkills: [],
      matchLevel: 'perfect',
    };
  }

  const normalizedUserSkills = (userSkills || []).map(normalizeSkill);
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  requiredSkills.forEach((reqSkill) => {
    const normalizedReq = normalizeSkill(reqSkill);
    const hasMatch = normalizedUserSkills.some(
      (userSkill) =>
        userSkill === normalizedReq ||
        userSkill.includes(normalizedReq) ||
        normalizedReq.includes(userSkill)
    );

    if (hasMatch) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  });

  const matchedCount = matchedSkills.length;
  const totalCount = requiredSkills.length;
  const scorePercentage = Math.round((matchedCount / totalCount) * 100);

  let matchLevel: SmartMatchResult['matchLevel'] = 'none';
  if (scorePercentage === 100) {
    matchLevel = 'perfect';
  } else if (scorePercentage >= 66) {
    matchLevel = 'strong';
  } else if (scorePercentage >= 33) {
    matchLevel = 'moderate';
  } else if (scorePercentage > 0) {
    matchLevel = 'low';
  }

  return {
    scorePercentage,
    matchedCount,
    totalCount,
    matchedSkills,
    missingSkills,
    matchLevel,
  };
}

/**
 * Common campus skills catalog to assist users during onboarding and role creation
 */
export const POPULAR_CAMPUS_SKILLS = [
  'React',
  'Next.js',
  'TypeScript',
  'JavaScript',
  'Tailwind CSS',
  'Node.js',
  'Python',
  'Django / FastAPI',
  'Java / Spring',
  'PostgreSQL / Supabase',
  'UI/UX Design',
  'Figma',
  'Graphic Design (Photoshop/Illustrator)',
  'Video Editing (Premiere/After Effects)',
  'Machine Learning / AI',
  'Computer Vision (OpenCV)',
  'Embedded Systems (C/C++, Arduino)',
  'Financial Modeling',
  'Project Management (Agile/Scrum)',
  'Public Relations & Sponsorship',
  'Event Logistics & Operations',
  'Social Media & Marketing',
  'Data Analysis (SQL, Pandas)',
];

export const POPULAR_CAMPUS_MAJORS = [
  'Computer Science / Informatics',
  'Information Systems',
  'Software Engineering',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Industrial Engineering',
  'Visual Communication Design (DKV)',
  'Management & Business',
  'Accounting & Finance',
  'Communication Studies',
  'International Relations',
  'Psychology',
  'Architecture',
  'Biomedical Engineering',
];
