import type { ApplicationRequirementKey, Profile } from '@/types/database';

export const APPLICATION_REQUIREMENT_KEYS: ApplicationRequirementKey[] = [
  'cv',
  'portfolio',
  'github',
  'linkedin',
];

export interface ApplicationRequirementMeta {
  key: ApplicationRequirementKey;
  profileField: 'cv_url' | 'portfolio_url' | 'github_url' | 'linkedin_url';
  labelEn: string;
  labelId: string;
  shortLabelEn: string;
  shortLabelId: string;
  placeholder: string;
}

export const APPLICATION_REQUIREMENT_META: Record<
  ApplicationRequirementKey,
  ApplicationRequirementMeta
> = {
  cv: {
    key: 'cv',
    profileField: 'cv_url',
    labelEn: 'CV / Resume URL',
    labelId: 'URL CV / Resume',
    shortLabelEn: 'CV / Resume',
    shortLabelId: 'CV / Resume',
    placeholder: 'https://drive.google.com/...',
  },
  portfolio: {
    key: 'portfolio',
    profileField: 'portfolio_url',
    labelEn: 'Portfolio URL',
    labelId: 'URL Portofolio',
    shortLabelEn: 'Portfolio',
    shortLabelId: 'Portofolio',
    placeholder: 'https://your-portfolio.com',
  },
  github: {
    key: 'github',
    profileField: 'github_url',
    labelEn: 'GitHub URL',
    labelId: 'URL GitHub',
    shortLabelEn: 'GitHub',
    shortLabelId: 'GitHub',
    placeholder: 'https://github.com/username',
  },
  linkedin: {
    key: 'linkedin',
    profileField: 'linkedin_url',
    labelEn: 'LinkedIn URL',
    labelId: 'URL LinkedIn',
    shortLabelEn: 'LinkedIn',
    shortLabelId: 'LinkedIn',
    placeholder: 'https://linkedin.com/in/...',
  },
};

const REQUIREMENT_KEY_SET = new Set<string>(APPLICATION_REQUIREMENT_KEYS);

export function normalizeApplicantRequirements(
  values?: readonly string[] | null
): ApplicationRequirementKey[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<ApplicationRequirementKey>();
  const result: ApplicationRequirementKey[] = [];
  for (const raw of values) {
    const normalized = String(raw || '').trim().toLowerCase();
    if (REQUIREMENT_KEY_SET.has(normalized)) {
      const key = normalized as ApplicationRequirementKey;
      if (!seen.has(key)) {
        seen.add(key);
        result.push(key);
      }
    }
  }
  return result;
}

/**
 * Core profile completion requirements:
 * 1. Full Name
 * 2. Class of (cohort_year)
 * 3. Major
 * 4. Skills (at least 1 skill tag)
 */
export function isProfileComplete(profile?: Partial<Profile> | null): boolean {
  if (!profile) return false;
  const hasName = Boolean(profile.full_name && profile.full_name.trim().length > 0);
  const hasCohort =
    typeof profile.cohort_year === 'number' &&
    Number.isFinite(profile.cohort_year) &&
    profile.cohort_year >= 2000;
  const hasMajor = Boolean(profile.major && profile.major.trim().length > 0);
  const hasSkills = Array.isArray(profile.skill_tags) && profile.skill_tags.length > 0;
  return hasName && hasCohort && hasMajor && hasSkills;
}

export function getMissingProfileFields(
  profile: Partial<Profile> | null | undefined,
  isId: boolean
): string[] {
  const missing: string[] = [];
  if (!profile?.full_name || !profile.full_name.trim()) {
    missing.push(isId ? 'nama lengkap' : 'full name');
  }
  if (
    typeof profile?.cohort_year !== 'number' ||
    !Number.isFinite(profile.cohort_year) ||
    profile.cohort_year < 2000
  ) {
    missing.push(isId ? 'angkatan' : 'class of');
  }
  if (!profile?.major || !profile.major.trim()) {
    missing.push(isId ? 'jurusan' : 'major');
  }
  if (!Array.isArray(profile?.skill_tags) || profile.skill_tags.length === 0) {
    missing.push(isId ? 'skill' : 'skills');
  }
  return missing;
}

export function isValidPhoneNumber(value?: string | null): boolean {
  if (!value) return false;
  const digits = value.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 16;
}

export function isValidRequirementUrl(value?: string | null): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
