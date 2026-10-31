import { SmartMatchResult } from '@/types/database';

const SKILL_ALIASES: Record<string, string> = {
  uiux: 'uiuxdesign',
  uxdesign: 'uiuxdesign',
  uidesign: 'uiuxdesign',
};

function normalizeSkill(skill: string): string {
  const normalized = skill
    .toLowerCase()
    .trim()
    .replace(/[.\s_-]/g, '');
  return SKILL_ALIASES[normalized] ?? normalized;
}

/**
 * Calculates match percentage and identifies matched vs missing skills
 * between an applicant's profile skill tags and a role's required skills.
 */
export function calculateSkillMatch(
  userSkills: string[] = [],
  requiredSkills: string[] = [],
  userMajor?: string,
  roleTitle?: string
): SmartMatchResult {
  if (!requiredSkills || requiredSkills.length === 0) {
    return {
      scorePercentage: 100,
      matchedCount: 0,
      totalCount: 0,
      matchedSkills: [],
      missingSkills: [],
      matchLevel: 'perfect',
      majorBonus: false,
      recommendationReason: 'Open to all skill backgrounds',
    };
  }

  const normalizedUserSkills = (userSkills || []).map(normalizeSkill);
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  requiredSkills.forEach((reqSkill) => {
    const normalizedReq = normalizeSkill(reqSkill);
    // Match complete normalized skill labels so broad substrings (for example,
    // "art" inside "marketing") cannot inflate the displayed coverage score.
    const hasMatch = normalizedUserSkills.includes(normalizedReq);

    if (hasMatch) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  });

  const matchedCount = matchedSkills.length;
  const totalCount = requiredSkills.length;
  const rawSkillPercentage = Math.round((matchedCount / totalCount) * 100);

  // Major relevance check (bonus)
  let majorBonus = false;
  if (userMajor && roleTitle) {
    const m = userMajor.toLowerCase();
    const r = roleTitle.toLowerCase();
    if (
      (r.includes('developer') || r.includes('engineer') || r.includes('tech') || r.includes('software')) &&
      (m.includes('computer') || m.includes('informati') || m.includes('software') || m.includes('system'))
    ) {
      majorBonus = true;
    } else if (
      (r.includes('design') || r.includes('ui') || r.includes('creative') || r.includes('art')) &&
      (m.includes('design') || m.includes('dkv') || m.includes('visual') || m.includes('art'))
    ) {
      majorBonus = true;
    } else if (
      (r.includes('sponsor') || r.includes('marketing') || r.includes('business') || r.includes('finance')) &&
      (m.includes('business') || m.includes('management') || m.includes('econom') || m.includes('finance'))
    ) {
      majorBonus = true;
    }
  }

  // Calculate final weighted score
  let scorePercentage = rawSkillPercentage;
  if (majorBonus && scorePercentage < 100 && scorePercentage > 0) {
    scorePercentage = Math.min(100, scorePercentage + 10);
  }

  let matchLevel: SmartMatchResult['matchLevel'] = 'none';
  if (scorePercentage >= 90) {
    matchLevel = 'perfect';
  } else if (scorePercentage >= 65) {
    matchLevel = 'strong';
  } else if (scorePercentage >= 35) {
    matchLevel = 'moderate';
  } else if (scorePercentage > 0) {
    matchLevel = 'low';
  }

  let recommendationReason = `${matchedCount} of ${totalCount} required skills matched`;
  if (majorBonus) {
    recommendationReason += ' + aligned academic major';
  }

  return {
    scorePercentage,
    matchedCount,
    totalCount,
    matchedSkills,
    missingSkills,
    matchLevel,
    majorBonus,
    recommendationReason,
  };
}

/**
 * Categorized campus skills catalog
 */
export const CATEGORIZED_CAMPUS_SKILLS = {
  Engineering: [
    'React',
    'Next.js',
    'TypeScript',
    'JavaScript',
    'Tailwind CSS',
    'Node.js',
    'Python',
    'Flutter',
    'Kotlin / Android',
    'Swift / iOS',
    'Django / FastAPI',
    'Java / Spring Boot',
    'PostgreSQL / Supabase',
    'MongoDB',
    'Docker / DevOps',
    'Embedded Systems (C/C++, Arduino)',
    'ROS / Robotics',
  ],
  'UI/UX & Creative': [
    'Figma',
    'UI/UX Design',
    'Wireframing & Prototyping',
    'Design Systems',
    'Graphic Design (Photoshop/Illustrator)',
    'Video Editing (Premiere/After Effects)',
    'Motion Graphics',
    '3D Modeling (Blender)',
    'Photography & Videography',
  ],
  'Business & Events': [
    'Public Relations & Sponsorship',
    'Financial Modeling & Budgeting',
    'Pitch Deck & Presentation',
    'Event Logistics & Operations',
    'Project Management (Agile/Scrum)',
    'Partnership Outreach',
    'Vendor Management',
    'Community Organizing',
  ],
  'Marketing & Media': [
    'Social Media Management (TikTok, IG)',
    'Content Writing & Copywriting',
    'Search Engine Optimization (SEO)',
    'Performance Marketing (Meta/Google Ads)',
    'Public Speaking / MC',
    'Media Relations / Press Release',
  ],
  'Data & AI': [
    'Machine Learning / AI',
    'Computer Vision (OpenCV)',
    'Natural Language Processing (NLP)',
    'Data Analysis (SQL, Pandas)',
    'Power BI / Tableau',
    'Prompt Engineering',
  ],
};

export const POPULAR_CAMPUS_SKILLS: string[] = Object.values(CATEGORIZED_CAMPUS_SKILLS).flat();

export const POPULAR_CAMPUS_MAJORS: string[] = [
  'Computer Science / Informatics',
  'Information Systems',
  'Software Engineering',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Industrial Engineering',
  'Civil Engineering',
  'Visual Communication Design (DKV)',
  'Interior / Product Design',
  'Management & Business',
  'Accounting & Finance',
  'Communication Studies',
  'International Relations',
  'Psychology',
  'Law / Legal Studies',
  'Medicine & Health Sciences',
  'Biomedical Engineering',
  'Architecture',
];
