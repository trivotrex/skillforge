import type { University } from '@/types/database';
import { CATEGORIZED_CAMPUS_SKILLS, POPULAR_CAMPUS_MAJORS } from './matchmaking';
import { resolveUniversityByEmail } from './universities';

export interface AuthUserMetadata {
  fullName?: string;
  avatarUrl?: string;
  provider?: string;
  hostedDomain?: string;
}

export type AutofillFieldKey =
  | 'fullName'
  | 'university'
  | 'major'
  | 'faculty'
  | 'cohortYear'
  | 'avatarUrl'
  | 'starterSkills';

export interface EmailAutofillSuggestion {
  key: AutofillFieldKey;
  label: string;
  value: string | number | string[] | University;
  displayValue: string;
  source: string;
  confidence: 'high' | 'medium';
  defaultSelected: boolean;
}

export interface EmailAutofillResult {
  email: string;
  university: University | null;
  fullName: string | null;
  major: string | null;
  faculty: string | null;
  cohortYear: number | null;
  avatarUrl: string | null;
  starterSkills: string[];
  suggestions: EmailAutofillSuggestion[];
}

const VALID_COHORT_YEARS = new Set([2021, 2022, 2023, 2024, 2025, 2026, 2027]);

const GENERIC_LOCAL_PARTS = new Set([
  'student',
  'students',
  'mahasiswa',
  'mhs',
  'admin',
  'info',
  'hello',
  'contact',
  'support',
  'noreply',
  'user',
  'test',
]);

interface MajorRule {
  tokens: string[];
  major: string;
  faculty?: string;
}

const MAJOR_SUBDOMAIN_RULES: MajorRule[] = [
  {
    tokens: ['fasilkom', 'filkom', 'stei', 'informatika', 'informatics', 'ilkomp', 'cs', 'if', 'ftif'],
    major: 'Computer Science / Informatics',
    faculty: 'Faculty of Computer Science',
  },
  {
    tokens: ['sisfo', 'si', 'is', 'infosys', 'information-systems'],
    major: 'Information Systems',
    faculty: 'Faculty of Computer Science',
  },
  {
    tokens: ['rpl', 'se', 'software'],
    major: 'Software Engineering',
    faculty: 'Faculty of Computing',
  },
  {
    tokens: ['elektro', 'ee', 'elte', 'electrical'],
    major: 'Electrical Engineering',
    faculty: 'Faculty of Engineering',
  },
  {
    tokens: ['mesin', 'me', 'mechanical'],
    major: 'Mechanical Engineering',
    faculty: 'Faculty of Engineering',
  },
  {
    tokens: ['industri', 'ie', 'ti', 'industrial'],
    major: 'Industrial Engineering',
    faculty: 'Faculty of Industrial Technology',
  },
  {
    tokens: ['sipil', 'civil'],
    major: 'Civil Engineering',
    faculty: 'Faculty of Civil & Environmental Engineering',
  },
  {
    tokens: ['dkv', 'fsrd', 'vcd', 'desain', 'design', 'art'],
    major: 'Visual Communication Design (DKV)',
    faculty: 'Faculty of Art and Design',
  },
  {
    tokens: ['interior', 'productdesign', 'produk'],
    major: 'Interior / Product Design',
    faculty: 'Faculty of Art and Design',
  },
  {
    tokens: ['feb', 'sbm', 'fe', 'bm', 'manajemen', 'business', 'mgmt', 'management'],
    major: 'Management & Business',
    faculty: 'Faculty of Economics and Business',
  },
  {
    tokens: ['akuntansi', 'accounting', 'finance', 'fin'],
    major: 'Accounting & Finance',
    faculty: 'Faculty of Economics and Business',
  },
  {
    tokens: ['fikom', 'ilkom', 'comm', 'communication'],
    major: 'Communication Studies',
    faculty: 'Faculty of Communication Sciences',
  },
  {
    tokens: ['hi', 'ir', 'fisip'],
    major: 'International Relations',
    faculty: 'Faculty of Social and Political Sciences',
  },
  {
    tokens: ['psi', 'psikologi', 'psych', 'psychology'],
    major: 'Psychology',
    faculty: 'Faculty of Psychology',
  },
  {
    tokens: ['fh', 'hukum', 'law'],
    major: 'Law / Legal Studies',
    faculty: 'Faculty of Law',
  },
  {
    tokens: ['fk', 'kedokteran', 'med', 'medicine', 'health'],
    major: 'Medicine & Health Sciences',
    faculty: 'Faculty of Medicine',
  },
  {
    tokens: ['biomed', 'biomedical'],
    major: 'Biomedical Engineering',
    faculty: 'Faculty of Engineering',
  },
  {
    tokens: ['arsitektur', 'ars', 'arch', 'architecture'],
    major: 'Architecture',
    faculty: 'School of Architecture',
  },
];

// High-confidence ITB 3-digit program prefixes in 8-digit student NIMs (e.g. 13522045)
const ITB_PRODI_MAP: Record<string, { major: string; faculty: string }> = {
  '135': { major: 'Computer Science / Informatics', faculty: 'STEI ITB' },
  '182': { major: 'Information Systems', faculty: 'STEI ITB' },
  '132': { major: 'Electrical Engineering', faculty: 'STEI ITB' },
  '180': { major: 'Electrical Engineering', faculty: 'STEI ITB' },
  '181': { major: 'Electrical Engineering', faculty: 'STEI ITB' },
  '183': { major: 'Biomedical Engineering', faculty: 'STEI ITB' },
  '131': { major: 'Mechanical Engineering', faculty: 'FTMD ITB' },
  '134': { major: 'Industrial Engineering', faculty: 'FTI ITB' },
  '150': { major: 'Civil Engineering', faculty: 'FTSL ITB' },
  '152': { major: 'Architecture', faculty: 'SAPPK ITB' },
  '174': { major: 'Visual Communication Design (DKV)', faculty: 'FSRD ITB' },
  '175': { major: 'Interior / Product Design', faculty: 'FSRD ITB' },
  '190': { major: 'Management & Business', faculty: 'SBM ITB' },
};

const MAJOR_STARTER_SKILLS: Record<string, string[]> = {
  'Computer Science / Informatics': ['TypeScript', 'React', 'Python', 'PostgreSQL / Supabase'],
  'Information Systems': ['Data Analysis (SQL, Pandas)', 'UI/UX Design', 'Project Management (Agile/Scrum)', 'React'],
  'Software Engineering': ['TypeScript', 'Next.js', 'Node.js', 'Docker / DevOps'],
  'Electrical Engineering': ['Embedded Systems (C/C++, Arduino)', 'Python', 'ROS / Robotics'],
  'Mechanical Engineering': ['Embedded Systems (C/C++, Arduino)', '3D Modeling (Blender)', 'ROS / Robotics'],
  'Industrial Engineering': ['Data Analysis (SQL, Pandas)', 'Project Management (Agile/Scrum)', 'Power BI / Tableau'],
  'Civil Engineering': ['3D Modeling (Blender)', 'Project Management (Agile/Scrum)', 'Data Analysis (SQL, Pandas)'],
  'Visual Communication Design (DKV)': ['Figma', 'UI/UX Design', 'Graphic Design (Photoshop/Illustrator)', 'Motion Graphics'],
  'Interior / Product Design': ['Figma', '3D Modeling (Blender)', 'Wireframing & Prototyping'],
  'Management & Business': ['Financial Modeling & Budgeting', 'Pitch Deck & Presentation', 'Project Management (Agile/Scrum)'],
  'Accounting & Finance': ['Financial Modeling & Budgeting', 'Data Analysis (SQL, Pandas)', 'Power BI / Tableau'],
  'Communication Studies': ['Content Writing & Copywriting', 'Public Relations & Sponsorship', 'Social Media Management (TikTok, IG)'],
  'International Relations': ['Content Writing & Copywriting', 'Public Speaking / MC', 'Public Relations & Sponsorship'],
  Psychology: ['Content Writing & Copywriting', 'UI/UX Design', 'Community Organizing'],
  'Law / Legal Studies': ['Content Writing & Copywriting', 'Public Speaking / MC', 'Media Relations / Press Release'],
  'Medicine & Health Sciences': ['Content Writing & Copywriting', 'Community Organizing', 'Data Analysis (SQL, Pandas)'],
  'Biomedical Engineering': ['Python', 'Embedded Systems (C/C++, Arduino)', 'Machine Learning / AI'],
  Architecture: ['3D Modeling (Blender)', 'Graphic Design (Photoshop/Illustrator)', 'Wireframing & Prototyping'],
};

const ALL_VALID_SKILLS = new Set(Object.values(CATEGORIZED_CAMPUS_SKILLS).flat());

/**
 * Returns true if the stored profile name is just an unconfirmed email local-part
 * placeholder created automatically before the student finished onboarding.
 */
export function isPlaceholderNameFromEmail(name?: string | null, email?: string | null): boolean {
  if (!name || !email || !email.includes('@')) return false;
  const trimmedName = name.trim().toLowerCase();
  const local = email.split('@')[0].trim().toLowerCase();
  return trimmedName === local;
}

function toTitleCase(word: string): string {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/**
 * Extracts a clean display name from an email local-part when it looks like a human name.
 * Returns null for numeric student IDs (NIM) or generic role mailboxes.
 */
export function extractFullNameFromEmail(email: string): string | null {
  if (!email || !email.includes('@')) return null;
  const local = email.split('@')[0].trim();
  if (!local || /^\d+$/.test(local)) return null;

  const rawTokens = local
    .replace(/\+.*$/, '')
    .split(/[._-]+/)
    .map((token) => token.replace(/(?:20)?2[1-7]$/, '').replace(/\d+$/, '').trim())
    .filter((token) => token.length > 0 && /^[a-zA-Z]+$/.test(token));

  if (rawTokens.length === 0) return null;

  const meaningful = rawTokens.filter((token) => !GENERIC_LOCAL_PARTS.has(token.toLowerCase()));
  if (meaningful.length === 0) return null;

  const formatted = meaningful.map(toTitleCase).join(' ');
  return formatted.length >= 2 ? formatted : null;
}

/**
 * Extracts a plausible cohort intake year (2021-2027) from email local-part or NIM patterns.
 */
export function extractCohortYearFromEmail(email: string): number | null {
  if (!email || !email.includes('@')) return null;
  const local = email.split('@')[0].trim().toLowerCase();
  if (!local) return null;

  // 1. Explicit 4-digit cohort year (e.g. adrian2024, budi.2023)
  const fourDigitMatch = local.match(/(?:^|[^0-9])(202[1-7])(?:$|[^0-9])/);
  if (fourDigitMatch) {
    const yr = Number(fourDigitMatch[1]);
    if (VALID_COHORT_YEARS.has(yr)) return yr;
  }

  // 2. Trailing 2-digit year attached to a name (e.g. adrian.pratama24, nadia_23)
  const trailingTwoDigit = local.match(/[a-z][._-]?(2[1-7])$/);
  if (trailingTwoDigit) {
    const yr = 2000 + Number(trailingTwoDigit[1]);
    if (VALID_COHORT_YEARS.has(yr)) return yr;
  }

  // 3. Indonesian numeric student ID (NIM) patterns
  if (/^\d+$/.test(local)) {
    // ITB 8-digit NIM: XXXYYNNN where YY is intake year (e.g. 13522045 -> 2022)
    const itbMatch = local.match(/^\d{3}(2[1-7])\d{3}$/);
    if (itbMatch) {
      const yr = 2000 + Number(itbMatch[1]);
      if (VALID_COHORT_YEARS.has(yr)) return yr;
    }

    // Universitas Ciputra 13-digit NIM: 070601YYNNNNN (e.g. 0706012310045 -> 2023)
    const ucMatch = local.match(/^070601(2[1-7])\d{5}$/);
    if (ucMatch) {
      const yr = 2000 + Number(ucMatch[1]);
      if (VALID_COHORT_YEARS.has(yr)) return yr;
    }

    // Standard 9-15 digit Indonesian NIM starting with 2-digit intake year (e.g. 2410511001 -> 2024)
    const prefixNimMatch = local.match(/^(2[1-7])\d{7,13}$/);
    if (prefixNimMatch) {
      const yr = 2000 + Number(prefixNimMatch[1]);
      if (VALID_COHORT_YEARS.has(yr)) return yr;
    }
  }

  return null;
}

/**
 * Infers academic major and faculty strictly from explicit campus subdomains or ITB prodi codes.
 */
export function extractAcademicInfoFromEmail(email: string): {
  major: string | null;
  faculty: string | null;
  source: string | null;
} {
  if (!email || !email.includes('@')) {
    return { major: null, faculty: null, source: null };
  }

  const [rawLocal, rawDomain] = email.trim().toLowerCase().split('@');
  if (!rawDomain) return { major: null, faculty: null, source: null };

  // 1. Check ITB prodi prefix if domain belongs to itb.ac.id
  if ((rawDomain === 'itb.ac.id' || rawDomain.endsWith('.itb.ac.id')) && /^\d{8}$/.test(rawLocal)) {
    const prodiCode = rawLocal.slice(0, 3);
    const matchedProdi = ITB_PRODI_MAP[prodiCode];
    if (matchedProdi && POPULAR_CAMPUS_MAJORS.includes(matchedProdi.major)) {
      return {
        major: matchedProdi.major,
        faculty: matchedProdi.faculty,
        source: `Matched ITB program code (${prodiCode}) from student ID`,
      };
    }
  }

  // 2. Check subdomain labels (ignore common non-academic routing prefixes)
  const subdomainTokens = rawDomain
    .split('.')
    .filter((seg) => !['student', 'students', 'mhs', 'mahasiswa', 'std', 'mail', 'apps', 'ac', 'id', 'edu'].includes(seg));

  for (const token of subdomainTokens) {
    for (const rule of MAJOR_SUBDOMAIN_RULES) {
      if (rule.tokens.includes(token) && POPULAR_CAMPUS_MAJORS.includes(rule.major)) {
        return {
          major: rule.major,
          faculty: rule.faculty ?? null,
          source: `Inferred from @${rawDomain} subdomain`,
        };
      }
    }
  }

  return { major: null, faculty: null, source: null };
}

export function getStarterSkillsForMajor(major?: string | null): string[] {
  if (!major) return [];
  const skills = MAJOR_STARTER_SKILLS[major] ?? [];
  return skills.filter((skill) => ALL_VALID_SKILLS.has(skill));
}

/**
 * Builds structured autofill recommendations from an authenticated campus email
 * and optional Google OAuth metadata. Every suggestion carries its source and can
 * be accepted or declined by the student during onboarding.
 */
export function extractProfileSuggestionsFromEmail(
  email?: string | null,
  authMetadata?: AuthUserMetadata | null,
  verifiedUniversity?: University | null
): EmailAutofillResult {
  const normalizedEmail = (email || '').trim().toLowerCase();
  const suggestions: EmailAutofillSuggestion[] = [];

  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    return {
      email: normalizedEmail,
      university: null,
      fullName: null,
      major: null,
      faculty: null,
      cohortYear: null,
      avatarUrl: null,
      starterSkills: [],
      suggestions: [],
    };
  }

  const domain = normalizedEmail.split('@')[1] || '';

  // 1. Full name (Google profile first, otherwise parsed email local-part)
  const googleName = authMetadata?.fullName?.trim();
  const validGoogleName =
    googleName && !googleName.includes('@') && !/^\d+$/.test(googleName) ? googleName : null;
  const parsedEmailName = validGoogleName ? null : extractFullNameFromEmail(normalizedEmail);
  const fullName = validGoogleName || parsedEmailName;

  if (fullName) {
    suggestions.push({
      key: 'fullName',
      label: 'Full Name',
      value: fullName,
      displayValue: fullName,
      source: validGoogleName ? 'From Google account profile' : `Parsed from ${normalizedEmail}`,
      confidence: validGoogleName ? 'high' : 'medium',
      defaultSelected: true,
    });
  }

  // 2. University affiliation
  const university = verifiedUniversity ?? resolveUniversityByEmail(normalizedEmail);
  if (university) {
    suggestions.push({
      key: 'university',
      label: 'Affiliated University',
      value: university,
      displayValue: `${university.name} (${university.short_name})`,
      source: `Matched from @${domain}`,
      confidence: 'high',
      defaultSelected: true,
    });
  }

  // 3. Cohort year
  const cohortYear = extractCohortYearFromEmail(normalizedEmail);
  if (cohortYear) {
    suggestions.push({
      key: 'cohortYear',
      label: 'Cohort Year',
      value: cohortYear,
      displayValue: `Class of ${cohortYear}`,
      source: 'Detected from student email ID',
      confidence: 'medium',
      defaultSelected: true,
    });
  }

  // 4. Major & Faculty
  const { major, faculty, source: majorSource } = extractAcademicInfoFromEmail(normalizedEmail);
  if (major && majorSource) {
    suggestions.push({
      key: 'major',
      label: 'University Major',
      value: major,
      displayValue: faculty ? `${major} (${faculty})` : major,
      source: majorSource,
      confidence: 'medium',
      defaultSelected: true,
    });
  }

  // 5. Google account avatar (optional)
  const avatarUrl = authMetadata?.avatarUrl?.trim() || null;
  if (avatarUrl) {
    suggestions.push({
      key: 'avatarUrl',
      label: 'Profile Photo',
      value: avatarUrl,
      displayValue: 'Use Google account photo',
      source: 'From Google account profile',
      confidence: 'high',
      defaultSelected: true,
    });
  }

  // 6. Optional starter skills aligned with inferred major (unchecked by default)
  const starterSkills = getStarterSkillsForMajor(major);
  if (starterSkills.length > 0 && major) {
    suggestions.push({
      key: 'starterSkills',
      label: 'Starter Skill Tags',
      value: starterSkills,
      displayValue: starterSkills.join(', '),
      source: `Suggested for ${major}`,
      confidence: 'medium',
      defaultSelected: false,
    });
  }

  return {
    email: normalizedEmail,
    university,
    fullName,
    major,
    faculty,
    cohortYear,
    avatarUrl,
    starterSkills,
    suggestions,
  };
}
