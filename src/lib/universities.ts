import { University } from '@/types/database';

export const PRESEEDED_UNIVERSITIES: University[] = [
  {
    id: 'univ-ui',
    name: 'Universitas Indonesia',
    short_name: 'UI',
    domains: ['ui.ac.id', 'mhs.ui.ac.id', 'alumni.ui.ac.id'],
    city: 'Depok, Jawa Barat',
    badge_color: 'bg-yellow-500 text-yellow-950 border-yellow-600',
  },
  {
    id: 'univ-itb',
    name: 'Institut Teknologi Bandung',
    short_name: 'ITB',
    domains: ['itb.ac.id', 'mahasiswa.itb.ac.id'],
    city: 'Bandung, Jawa Barat',
    badge_color: 'bg-sky-600 text-white border-sky-700',
  },
  {
    id: 'univ-ugm',
    name: 'Universitas Gadjah Mada',
    short_name: 'UGM',
    domains: ['ugm.ac.id', 'mail.ugm.ac.id'],
    city: 'Yogyakarta, D.I. Yogyakarta',
    badge_color: 'bg-amber-700 text-white border-amber-800',
  },
  {
    id: 'univ-binus',
    name: 'Bina Nusantara University',
    short_name: 'BINUS',
    domains: ['binus.ac.id', 'binus.edu'],
    city: 'Jakarta Barat, DKI Jakarta',
    badge_color: 'bg-orange-500 text-white border-orange-600',
  },
  {
    id: 'univ-ub',
    name: 'Universitas Brawijaya',
    short_name: 'UB',
    domains: ['ub.ac.id', 'student.ub.ac.id'],
    city: 'Malang, Jawa Timur',
    badge_color: 'bg-indigo-700 text-white border-indigo-800',
  },
  {
    id: 'univ-its',
    name: 'Institut Teknologi Sepuluh Nopember',
    short_name: 'ITS',
    domains: ['its.ac.id', 'student.its.ac.id'],
    city: 'Surabaya, Jawa Timur',
    badge_color: 'bg-blue-600 text-white border-blue-700',
  },
  {
    id: 'univ-unpad',
    name: 'Universitas Padjadjaran',
    short_name: 'UNPAD',
    domains: ['unpad.ac.id', 'mail.unpad.ac.id'],
    city: 'Sumedang, Jawa Barat',
    badge_color: 'bg-yellow-600 text-white border-yellow-700',
  },
  {
    id: 'univ-unair',
    name: 'Universitas Airlangga',
    short_name: 'UNAIR',
    domains: ['unair.ac.id', 'alumni.unair.ac.id'],
    city: 'Surabaya, Jawa Timur',
    badge_color: 'bg-amber-600 text-white border-amber-700',
  },
  {
    id: 'univ-telkom',
    name: 'Telkom University',
    short_name: 'Tel-U',
    domains: ['telkomuniversity.ac.id', 'student.telkomuniversity.ac.id'],
    city: 'Bandung, Jawa Barat',
    badge_color: 'bg-red-600 text-white border-red-700',
  },
  {
    id: 'univ-campus',
    name: 'National Campus Network (Demo & Sandbox)',
    short_name: 'Campus',
    domains: ['campus.ac.id', 'skillforge.edu'],
    city: 'Indonesia',
    badge_color: 'bg-emerald-600 text-white border-emerald-700',
  },
];

/**
 * Resolves a university by a given email address.
 * Matches exact domain or subdomains (e.g. adrian@student.ub.ac.id matches ub.ac.id).
 */
export function resolveUniversityByEmail(email: string): University | null {
  if (!email || !email.includes('@')) return null;
  const domain = email.trim().toLowerCase().split('@')[1];
  if (!domain) return null;

  // 1. Direct domain match or subdomain suffix match
  for (const univ of PRESEEDED_UNIVERSITIES) {
    for (const d of univ.domains) {
      if (domain === d || domain.endsWith(`.${d}`)) {
        return univ;
      }
    }
  }

  // 2. Generic academic TLD fallback (.ac.id, .edu, .ac.uk, etc.)
  if (
    domain.endsWith('.ac.id') ||
    domain.endsWith('.edu') ||
    domain.endsWith('.ac.uk') ||
    domain.endsWith('.edu.sg') ||
    domain.endsWith('.edu.au')
  ) {
    const mainName = domain.split('.')[0].toUpperCase();
    return {
      id: `univ-${domain.replace(/[^a-z0-9]/gi, '-')}`,
      name: `College (${domain})`,
      short_name: mainName.slice(0, 8),
      domains: [domain],
      city: 'Verified Academic Domain',
      badge_color: 'bg-indigo-600 text-white border-indigo-700',
    };
  }

  return null;
}

/**
 * Checks whether an email looks like an official college/university email
 */
export function isCollegeEmail(email: string): boolean {
  return resolveUniversityByEmail(email) !== null;
}

export function getAllUniversities(): University[] {
  return PRESEEDED_UNIVERSITIES;
}
