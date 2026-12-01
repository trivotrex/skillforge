import { University } from '@/types/database';
import { isAdminEmail } from './admin';

export const DISPOSABLE_EMAIL_DOMAINS = [
  'guerrillamail.com',
  'guerrillamailblock.com',
  'sharklasers.com',
  'grr.la',
  'guerrillamail.biz',
  'guerrillamail.org',
  'guerrillamail.de',
  'spam4.me',
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'yopmail.com',
  'dispostable.com',
  'throwawaymail.com',
  'fakeinbox.com',
  'trashmail.com',
  'temp-mail.org',
];

export function isDisposableEmail(domainOrEmail: string): boolean {
  if (!domainOrEmail) return false;
  const domain = domainOrEmail.includes('@')
    ? domainOrEmail.split('@')[1].toLowerCase().trim()
    : domainOrEmail.toLowerCase().trim();
  return DISPOSABLE_EMAIL_DOMAINS.some(
    (d) => domain === d || domain.endsWith(`.${d}`)
  );
}

export function validateCampusEmail(email: string): {
  isValid: boolean;
  error?: string;
  university?: University | null;
} {
  if (!email || !email.includes('@')) {
    return { isValid: false, error: 'Please enter a valid email address.' };
  }
  if (isAdminEmail(email)) {
    return { isValid: true, university: null };
  }
  const parts = email.split('@');
  const domain = parts[1]?.toLowerCase().trim();
  if (!domain) {
    return { isValid: false, error: 'Invalid email domain.' };
  }

  if (isDisposableEmail(domain)) {
    return {
      isValid: false,
      error: 'Disposable email providers (e.g., guerrillamail.com, sharklasers.com) are strictly prohibited. Please use your official university or academic email.',
    };
  }

  const univ = resolveUniversityByEmail(email);
  const hasAcademic = hasAcademicTLD(domain);

  if (!univ && !hasAcademic) {
    return {
      isValid: false,
      error: 'Please register with an authorized campus email domain (e.g. .ac.id, .edu, or a recognized university address).',
    };
  }

  return { isValid: true, university: univ };
}


export interface UniversityVerificationResult {
  isReal: boolean;
  institutionName: string;
  domain: string;
  country?: string;
  confidence: 'verified_directory' | 'verified_academic_tld' | 'unverified_commercial';
  message: string;
}

export const PRESEEDED_UNIVERSITIES: University[] = [
  // --- INDONESIAN PUBLIC UNIVERSITIES (PTN) ---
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
    id: 'univ-unair',
    name: 'Universitas Airlangga',
    short_name: 'UNAIR',
    domains: ['unair.ac.id', 'alumni.unair.ac.id'],
    city: 'Surabaya, Jawa Timur',
    badge_color: 'bg-amber-600 text-white border-amber-700',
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
    id: 'univ-ub',
    name: 'Universitas Brawijaya',
    short_name: 'UB',
    domains: ['ub.ac.id', 'student.ub.ac.id'],
    city: 'Malang, Jawa Timur',
    badge_color: 'bg-indigo-700 text-white border-indigo-800',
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
    id: 'univ-undip',
    name: 'Universitas Diponegoro',
    short_name: 'UNDIP',
    domains: ['undip.ac.id', 'students.undip.ac.id'],
    city: 'Semarang, Jawa Tengah',
    badge_color: 'bg-cyan-700 text-white border-cyan-800',
  },
  {
    id: 'univ-uns',
    name: 'Universitas Sebelas Maret',
    short_name: 'UNS',
    domains: ['uns.ac.id', 'student.uns.ac.id'],
    city: 'Surakarta, Jawa Tengah',
    badge_color: 'bg-teal-700 text-white border-teal-800',
  },
  {
    id: 'univ-ipb',
    name: 'IPB University',
    short_name: 'IPB',
    domains: ['ipb.ac.id', 'apps.ipb.ac.id'],
    city: 'Bogor, Jawa Barat',
    badge_color: 'bg-blue-700 text-white border-blue-800',
  },
  {
    id: 'univ-unhas',
    name: 'Universitas Hasanuddin',
    short_name: 'UNHAS',
    domains: ['unhas.ac.id', 'student.unhas.ac.id'],
    city: 'Makassar, Sulawesi Selatan',
    badge_color: 'bg-red-700 text-white border-red-800',
  },
  {
    id: 'univ-usu',
    name: 'Universitas Sumatera Utara',
    short_name: 'USU',
    domains: ['usu.ac.id', 'students.usu.ac.id'],
    city: 'Medan, Sumatera Utara',
    badge_color: 'bg-emerald-700 text-white border-emerald-800',
  },
  {
    id: 'univ-unud',
    name: 'Universitas Udayana',
    short_name: 'UNUD',
    domains: ['unud.ac.id', 'student.unud.ac.id'],
    city: 'Denpasar, Bali',
    badge_color: 'bg-purple-700 text-white border-purple-800',
  },
  {
    id: 'univ-uny',
    name: 'Universitas Negeri Yogyakarta',
    short_name: 'UNY',
    domains: ['uny.ac.id', 'student.uny.ac.id'],
    city: 'Yogyakarta',
    badge_color: 'bg-blue-800 text-white border-blue-900',
  },
  {
    id: 'univ-unj',
    name: 'Universitas Negeri Jakarta',
    short_name: 'UNJ',
    domains: ['unj.ac.id', 'mhs.unj.ac.id'],
    city: 'Jakarta Timur',
    badge_color: 'bg-green-700 text-white border-green-800',
  },

  // --- INDONESIAN PRIVATE UNIVERSITIES (PTS) ---
  {
    id: 'univ-ciputra',
    name: 'Universitas Ciputra',
    short_name: 'UC',
    domains: ['ciputra.ac.id', 'student.ciputra.ac.id'],
    city: 'Surabaya, Jawa Timur',
    badge_color: 'bg-emerald-600 text-white border-emerald-700',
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
    id: 'univ-telkom',
    name: 'Telkom University',
    short_name: 'Tel-U',
    domains: ['telkomuniversity.ac.id', 'student.telkomuniversity.ac.id'],
    city: 'Bandung, Jawa Barat',
    badge_color: 'bg-red-600 text-white border-red-700',
  },
  {
    id: 'univ-uph',
    name: 'Universitas Pelita Harapan',
    short_name: 'UPH',
    domains: ['uph.edu', 'student.uph.edu'],
    city: 'Tangerang, Banten',
    badge_color: 'bg-blue-900 text-white border-blue-950',
  },
  {
    id: 'univ-trisakti',
    name: 'Universitas Trisakti',
    short_name: 'Trisakti',
    domains: ['trisakti.ac.id', 'student.trisakti.ac.id'],
    city: 'Jakarta Barat',
    badge_color: 'bg-cyan-600 text-white border-cyan-700',
  },
  {
    id: 'univ-untar',
    name: 'Universitas Tarumanagara',
    short_name: 'UNTAR',
    domains: ['untar.ac.id', 'stu.untar.ac.id'],
    city: 'Jakarta Barat',
    badge_color: 'bg-red-800 text-white border-red-900',
  },
  {
    id: 'univ-atmajaya',
    name: 'Universitas Katolik Indonesia Atma Jaya',
    short_name: 'Atma Jaya',
    domains: ['atmajaya.ac.id', 'student.atmajaya.ac.id'],
    city: 'Jakarta Selatan',
    badge_color: 'bg-blue-800 text-white border-blue-900',
  },
  {
    id: 'univ-unpar',
    name: 'Universitas Katolik Parahyangan',
    short_name: 'UNPAR',
    domains: ['unpar.ac.id', 'student.unpar.ac.id'],
    city: 'Bandung, Jawa Barat',
    badge_color: 'bg-amber-600 text-white border-amber-700',
  },
  {
    id: 'univ-petra',
    name: 'Universitas Kristen Petra',
    short_name: 'UK Petra',
    domains: ['petra.ac.id', 'john.petra.ac.id'],
    city: 'Surabaya, Jawa Timur',
    badge_color: 'bg-blue-700 text-white border-blue-800',
  },
  {
    id: 'univ-umn',
    name: 'Universitas Multimedia Nusantara',
    short_name: 'UMN',
    domains: ['umn.ac.id', 'student.umn.ac.id'],
    city: 'Tangerang, Banten',
    badge_color: 'bg-sky-500 text-white border-sky-600',
  },
  {
    id: 'univ-president',
    name: 'President University',
    short_name: 'PresUniv',
    domains: ['president.ac.id', 'student.president.ac.id'],
    city: 'Cikarang, Jawa Barat',
    badge_color: 'bg-indigo-600 text-white border-indigo-700',
  },
  {
    id: 'univ-ubaya',
    name: 'Universitas Surabaya',
    short_name: 'UBAYA',
    domains: ['ubaya.ac.id', 'student.ubaya.ac.id'],
    city: 'Surabaya, Jawa Timur',
    badge_color: 'bg-emerald-800 text-white border-emerald-900',
  },
  {
    id: 'univ-uii',
    name: 'Universitas Islam Indonesia',
    short_name: 'UII',
    domains: ['uii.ac.id', 'students.uii.ac.id'],
    city: 'Yogyakarta',
    badge_color: 'bg-blue-700 text-white border-blue-800',
  },

  // --- TOP INTERNATIONAL UNIVERSITIES ---
  {
    id: 'univ-nus',
    name: 'National University of Singapore',
    short_name: 'NUS',
    domains: ['nus.edu.sg', 'u.nus.edu'],
    city: 'Singapore',
    badge_color: 'bg-orange-600 text-white border-orange-700',
  },
  {
    id: 'univ-ntu',
    name: 'Nanyang Technological University',
    short_name: 'NTU',
    domains: ['ntu.edu.sg', 'e.ntu.edu.sg'],
    city: 'Singapore',
    badge_color: 'bg-red-700 text-white border-red-800',
  },
  {
    id: 'univ-um',
    name: 'Universiti Malaya',
    short_name: 'UM',
    domains: ['um.edu.my', 'siswa.um.edu.my'],
    city: 'Kuala Lumpur, Malaysia',
    badge_color: 'bg-blue-800 text-white border-blue-900',
  },
  {
    id: 'univ-unimelb',
    name: 'University of Melbourne',
    short_name: 'UniMelb',
    domains: ['unimelb.edu.au', 'student.unimelb.edu.au'],
    city: 'Melbourne, Australia',
    badge_color: 'bg-blue-900 text-white border-blue-950',
  },
  {
    id: 'univ-sydney',
    name: 'University of Sydney',
    short_name: 'USYD',
    domains: ['sydney.edu.au', 'uni.sydney.edu.au'],
    city: 'Sydney, Australia',
    badge_color: 'bg-amber-600 text-white border-amber-700',
  },
  {
    id: 'univ-monash',
    name: 'Monash University',
    short_name: 'Monash',
    domains: ['monash.edu', 'student.monash.edu'],
    city: 'Melbourne / Global',
    badge_color: 'bg-cyan-800 text-white border-cyan-900',
  },
  {
    id: 'univ-harvard',
    name: 'Harvard University',
    short_name: 'Harvard',
    domains: ['harvard.edu', 'college.harvard.edu'],
    city: 'Cambridge, MA, USA',
    badge_color: 'bg-rose-900 text-white border-rose-950',
  },
  {
    id: 'univ-mit',
    name: 'Massachusetts Institute of Technology',
    short_name: 'MIT',
    domains: ['mit.edu'],
    city: 'Cambridge, MA, USA',
    badge_color: 'bg-red-700 text-white border-red-800',
  },
  {
    id: 'univ-stanford',
    name: 'Stanford University',
    short_name: 'Stanford',
    domains: ['stanford.edu'],
    city: 'Stanford, CA, USA',
    badge_color: 'bg-rose-800 text-white border-rose-900',
  },
  {
    id: 'univ-oxford',
    name: 'University of Oxford',
    short_name: 'Oxford',
    domains: ['ox.ac.uk'],
    city: 'Oxford, United Kingdom',
    badge_color: 'bg-blue-950 text-white border-blue-900',
  },
  {
    id: 'univ-cambridge',
    name: 'University of Cambridge',
    short_name: 'Cambridge',
    domains: ['cam.ac.uk'],
    city: 'Cambridge, United Kingdom',
    badge_color: 'bg-red-900 text-white border-red-950',
  },
  {
    id: 'univ-tokyo',
    name: 'University of Tokyo',
    short_name: 'UTokyo',
    domains: ['u-tokyo.ac.jp'],
    city: 'Tokyo, Japan',
    badge_color: 'bg-sky-700 text-white border-sky-800',
  },
  {
    id: 'univ-tsinghua',
    name: 'Tsinghua University',
    short_name: 'Tsinghua',
    domains: ['tsinghua.edu.cn'],
    city: 'Beijing, China',
    badge_color: 'bg-purple-800 text-white border-purple-900',
  },
];

/**
 * Recognizes academic top-level domains worldwide
 */
export function hasAcademicTLD(domain: string): boolean {
  if (!domain) return false;
  const d = domain.toLowerCase().trim();
  const academicTLDs = [
    '.ac.id',
    '.edu',
    '.ac.uk',
    '.edu.sg',
    '.edu.my',
    '.edu.au',
    '.edu.ph',
    '.edu.cn',
    '.ac.jp',
    '.ac.kr',
    '.edu.tw',
    '.edu.hk',
    '.edu.vn',
    '.ac.nz',
    '.edu.pk',
    '.edu.in',
    '.sch.id',
  ];
  return academicTLDs.some((tld) => d.endsWith(tld));
}

/**
 * Checks whether an email domain belongs to generic commercial personal providers
 */
export function isCommercialPersonalDomain(domain: string): boolean {
  if (!domain) return false;
  const d = domain.toLowerCase().trim();
  const commercial = [
    'gmail.com',
    'googlemail.com',
    'yahoo.com',
    'yahoo.co.id',
    'hotmail.com',
    'outlook.com',
    'live.com',
    'icloud.com',
    'proton.me',
    'protonmail.com',
    'aol.com',
  ];
  return commercial.includes(d);
}

/**
 * Resolves a university by a given email address.
 * Matches exact domain or subdomains (e.g. student@student.ciputra.ac.id matches ciputra.ac.id).
 */
export function resolveUniversityByEmail(email: string): University | null {
  if (!email || !email.includes('@')) return null;
  const domain = email.trim().toLowerCase().split('@')[1];
  if (!domain) return null;

  // 1. Direct domain match or subdomain suffix match in preseeded catalog
  for (const univ of PRESEEDED_UNIVERSITIES) {
    for (const d of univ.domains) {
      if (domain === d || domain.endsWith(`.${d}`)) {
        return univ;
      }
    }
  }

  // 2. Generic academic TLD fallback (.ac.id, .edu, .ac.uk, etc.)
  if (hasAcademicTLD(domain)) {
    const parts = domain.split('.');
    const mainName = parts[0].toUpperCase();
    return {
      id: `univ-${domain.replace(/[^a-z0-9]/gi, '-')}`,
      name: `College (${domain})`,
      short_name: mainName.slice(0, 8),
      domains: [domain],
      city: 'Verified Academic Institution',
      badge_color: 'bg-indigo-600 text-white border-indigo-700',
    };
  }

  return null;
}

/**
 * Asynchronously verifies whether a custom domain or custom university name is a legitimate institution.
 * Uses academic TLD analysis and the free public global Hipo Universities database.
 */
export async function verifyUniversityLive(
  domainOrEmail: string,
  customName?: string
): Promise<UniversityVerificationResult> {
  const cleanInput = (domainOrEmail || '').trim().toLowerCase();
  if (isAdminEmail(cleanInput)) {
    return {
      isReal: true,
      institutionName: customName || 'SkillForge Admin',
      domain: cleanInput.includes('@') ? cleanInput.split('@')[1] : cleanInput,
      confidence: 'verified_directory',
      message: 'Verified Platform Admin Account (campus domain check bypassed).',
    };
  }
  const domain = cleanInput.includes('@') ? cleanInput.split('@')[1] : cleanInput;

  // 1. Check against preseeded database
  for (const u of PRESEEDED_UNIVERSITIES) {
    if (u.domains.some((d) => domain === d || domain.endsWith(`.${d}`))) {
      return {
        isReal: true,
        institutionName: u.name,
        domain,
        country: u.city,
        confidence: 'verified_directory',
        message: `Verified Institution: ${u.name} (${u.short_name})`,
      };
    }
  }

  // 2. Check academic TLD
  if (hasAcademicTLD(domain)) {
    // Attempt lookup on worldwide database for official name
    try {
      const res = await fetch(`http://universities.hipolabs.com/search?domain=${encodeURIComponent(domain)}`, {
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          return {
            isReal: true,
            institutionName: data[0].name || customName || `College (${domain})`,
            domain,
            country: data[0].country,
            confidence: 'verified_directory',
            message: `Verified Accredited Institution: ${data[0].name} (${data[0].country})`,
          };
        }
      }
    } catch {
      // Fallback to TLD verification
    }

    return {
      isReal: true,
      institutionName: customName || `College (${domain})`,
      domain,
      confidence: 'verified_academic_tld',
      message: `Verified Academic Higher-Education Domain (${domain})`,
    };
  }

  // 3. Search by custom name on worldwide database
  if (customName && customName.trim().length >= 3) {
    try {
      const res = await fetch(`http://universities.hipolabs.com/search?name=${encodeURIComponent(customName.trim())}`, {
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          return {
            isReal: true,
            institutionName: data[0].name,
            domain: data[0].domains?.[0] || domain,
            country: data[0].country,
            confidence: 'verified_directory',
            message: `Verified Accredited Institution: ${data[0].name} (${data[0].country})`,
          };
        }
      }
    } catch {
      // Ignore network timeout
    }
  }

  // 4. Commercial / personal domain
  if (isCommercialPersonalDomain(domain)) {
    return {
      isReal: false,
      institutionName: customName || 'Independent Student',
      domain,
      confidence: 'unverified_commercial',
      message: 'Personal email domain (e.g. @gmail.com) — you can participate as an Independent Campus Student.',
    };
  }

  return {
    isReal: false,
    institutionName: customName || 'Unverified Campus',
    domain,
    confidence: 'unverified_commercial',
    message: 'Could not verify institution against global higher-education registry.',
  };
}

export function isCollegeEmail(email: string): boolean {
  return isAdminEmail(email) || resolveUniversityByEmail(email) !== null;
}

export function getAllUniversities(): University[] {
  return PRESEEDED_UNIVERSITIES;
}

export async function verifyUniversity(
  domainOrEmail: string,
  customName?: string
): Promise<UniversityVerificationResult & { university?: University }> {
  if (typeof window !== 'undefined') {
    try {
      const params = new URLSearchParams();
      if (domainOrEmail) params.set('domain', domainOrEmail);
      if (customName) params.set('name', customName);
      const res = await fetch(`/api/verify-university?${params.toString()}`);
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Fallback
    }
  }
  return verifyUniversityLive(domainOrEmail, customName);
}

export interface CampusAccountVerification {
  allowed: boolean;
  isAdmin: boolean;
  university: University | null;
  error?: string;
}

/**
 * Shared university-only verification algorithm used by OAuth callbacks,
 * AuthContext session guards, and API cleanup routes.
 */
export async function verifyCampusAccountEmail(
  email?: string | null
): Promise<CampusAccountVerification> {
  const normalized = (email || '').trim().toLowerCase();
  if (!normalized || !normalized.includes('@')) {
    return {
      allowed: false,
      isAdmin: false,
      university: null,
      error: 'A valid university email address is required.',
    };
  }

  if (isAdminEmail(normalized)) {
    return {
      allowed: true,
      isAdmin: true,
      university: null,
    };
  }

  const domain = normalized.split('@')[1]?.trim() || '';
  if (!domain) {
    return {
      allowed: false,
      isAdmin: false,
      university: null,
      error: 'Invalid email domain.',
    };
  }

  if (isDisposableEmail(domain)) {
    return {
      allowed: false,
      isAdmin: false,
      university: null,
      error:
        'Disposable email providers are not permitted on SkillForge. Sign in with your official university Google account.',
    };
  }

  if (isCommercialPersonalDomain(domain)) {
    return {
      allowed: false,
      isAdmin: false,
      university: null,
      error: `Personal email accounts (@${domain}) are not allowed. SkillForge Google Login only accepts university accounts (e.g. .ac.id or .edu).`,
    };
  }

  const syncValidation = validateCampusEmail(normalized);
  const preseededMatch = PRESEEDED_UNIVERSITIES.find((u) =>
    u.domains.some((d) => domain === d || domain.endsWith(`.${d}`))
  );

  if (preseededMatch) {
    return {
      allowed: true,
      isAdmin: false,
      university: preseededMatch,
    };
  }

  // For unlisted academic TLDs or international campus domains, resolve via
  // /api/verify-university (Hipo Labs global higher-ed registry + DB upsert).
  try {
    const liveResult = await verifyUniversity(normalized);
    if (liveResult.isReal) {
      return {
        allowed: true,
        isAdmin: false,
        university: liveResult.university ?? syncValidation.university ?? null,
      };
    }
  } catch {
    // Fall back to synchronous TLD validation below if network lookup fails.
  }

  if (syncValidation.isValid) {
    return {
      allowed: true,
      isAdmin: false,
      university: syncValidation.university ?? null,
    };
  }

  return {
    allowed: false,
    isAdmin: false,
    university: null,
    error:
      syncValidation.error ||
      `The domain @${domain} is not recognized as an accredited university. Sign in with your university Google account.`,
  };
}
