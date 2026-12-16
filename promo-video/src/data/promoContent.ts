/**
 * Exact Dual-Theme Design Tokens matching `src/app/globals.css`:
 * - Light Theme: "Warm Campus Press" (#f7f4ee paper, #fdfbf7 surfaces, #1f1b16 ink, #d94826 coral, #dc2626 crimson)
 * - Dark Theme: "Warm Charcoal" (#161513 canvas, #1c1a18 surfaces, #efe9de ivory, #ff5e3a coral, #e5484d crimson)
 */

export type ThemeMode = 'light' | 'dark';

export interface ThemeTokens {
  mode: ThemeMode;
  canvas: string;
  barBg: string;
  surface: string;
  surfaceTranslucent: string;
  elevated: string;
  inset: string;
  border: string;
  borderStrong: string;
  borderAccent: string;
  borderCrimson: string;
  fg: string;
  muted: string;
  subtle: string;
  accent: string;
  accentSoft: string;
  accentRgb: string;
  accentBg: string;
  crimson: string;
  crimsonSoft: string;
  crimsonRgb: string;
  crimsonBg: string;
  rose: string;
  amber: string;
  onSolid: string;
  shadow: string;
  gridLine: string;
  vignette: string;
}

export const THEME_PALETTES: Record<ThemeMode, ThemeTokens> = {
  light: {
    mode: 'light',
    canvas: '#f7f4ee',
    barBg: '#f2eee6',
    surface: '#fdfbf7',
    surfaceTranslucent: 'rgba(253, 251, 247, 0.96)',
    elevated: '#efe9df',
    inset: '#f3efe7',
    border: 'rgba(31, 27, 22, 0.09)',
    borderStrong: 'rgba(31, 27, 22, 0.18)',
    borderAccent: 'rgba(217, 72, 38, 0.45)',
    borderCrimson: 'rgba(220, 38, 38, 0.42)',
    fg: '#1f1b16',
    muted: '#5e554a',
    subtle: '#7b7266',
    accent: '#d94826',
    accentSoft: '#b93a1d',
    accentRgb: '217, 72, 38',
    accentBg: '#fbe7df',
    crimson: '#dc2626',
    crimsonSoft: '#b91c1c',
    crimsonRgb: '220, 38, 38',
    crimsonBg: 'rgba(220, 38, 38, 0.10)',
    rose: '#dc2626',
    amber: '#b45309',
    onSolid: '#ffffff',
    shadow: 'rgba(31, 27, 22, 0.12)',
    gridLine: 'rgba(31, 27, 22, 0.045)',
    vignette: 'rgba(214, 203, 185, 0.34)',
  },
  dark: {
    mode: 'dark',
    canvas: '#161513',
    barBg: '#12110f',
    surface: '#1c1a18',
    surfaceTranslucent: 'rgba(28, 26, 24, 0.96)',
    elevated: '#262421',
    inset: '#141311',
    border: 'rgba(239, 233, 222, 0.09)',
    borderStrong: 'rgba(239, 233, 222, 0.18)',
    borderAccent: 'rgba(255, 94, 58, 0.45)',
    borderCrimson: 'rgba(229, 72, 77, 0.46)',
    fg: '#efe9de',
    muted: '#aaa398',
    subtle: '#8a847a',
    accent: '#ff5e3a',
    accentSoft: '#ff8c72',
    accentRgb: '255, 94, 58',
    accentBg: '#2a1a17',
    crimson: '#e5484d',
    crimsonSoft: '#ff8c72',
    crimsonRgb: '229, 72, 77',
    crimsonBg: 'rgba(229, 72, 77, 0.15)',
    rose: '#e5484d',
    amber: '#f59e0b',
    onSolid: '#161513',
    shadow: 'rgba(0, 0, 0, 0.55)',
    gridLine: 'rgba(239, 233, 222, 0.04)',
    vignette: 'rgba(8, 7, 6, 0.68)',
  },
};

export interface ChatSpamItem {
  id: string;
  source: string;
  text: string;
  meta: string;
  xPct: number;
  yPct: number;
  rotateDeg: number;
}

export interface SimpleFrictionPill {
  id: string;
  label: string;
  xPct: number;
  yPct: number;
  rotateDeg: number;
}

export interface OpportunitySlice {
  id: string;
  categoryPill: string;
  title: string;
  university: string;
  slots: string;
  tags: string[];
  accent: 'coral' | 'crimson';
}

export interface RoleBuilderItem {
  id: string;
  name: string;
  slots: number;
  skills: string[];
}

export interface TalentCardItem {
  id: string;
  initials: string;
  name: string;
  university: string;
  major: string;
  skills: string[];
  matchesFilter: boolean;
}

export interface PipelineApplicant {
  id: string;
  initials: string;
  name: string;
  role: string;
  match: number;
  endStage: 0 | 1 | 2;
}

export interface PromoCopySchema {
  locale: 'en' | 'id';
  hook: {
    slam1Top: string;
    slam1Bottom: string;
    chatSpam: ChatSpamItem[];
    stinger: string;
    stingerEyebrow: string;
    frictionPills: SimpleFrictionPill[];
    anchorHeadline: string;
    anchorHighlight: string;
    roleTicker: string[];
    bottomMarquee: string;
  };
  brand: {
    wordmark: string;
    subtitle: string;
    slices: OpportunitySlice[];
    dropStinger: string;
    dropStingerEyebrow: string;
  };
  postRoles: {
    eyebrow: string;
    headline: string;
    url: string;
    eventTitle: string;
    eventMeta: string;
    roles: RoleBuilderItem[];
    selectedRoleTitle: string;
    requiredSkills: string[];
    verifiedBadge: string;
    macroTag: string;
    triptychHeadline: string;
    triptychSub: string;
    roleTicker: string[];
    bottomMarquee: string;
  };
  filterTalent: {
    eyebrow: string;
    headline: string;
    url: string;
    scopePills: [string, string];
    skillFilters: string[];
    verifiedBadge: string;
    sameCampusTalents: TalentCardItem[];
    talents: TalentCardItem[];
    macroTag: string;
    triptychStat: string;
    triptychHeadline: string;
    universities: string[];
    bottomMarquee: string;
  };
  reviewFit: {
    eyebrow: string;
    headline: string;
    url: string;
    applicantName: string;
    applicantInitials: string;
    applicantSub: string;
    universityBadge: string;
    proofItems: string[];
    matchTarget: number;
    matchedSkills: string[];
    macroTag: string;
    portfolioArtifacts: string[];
    triptychHeadline: string;
    bottomMarquee: string;
    stinger: string;
    stingerEyebrow: string;
  };
  pipeline: {
    eyebrow: string;
    headline: string;
    url: string;
    stats: [string, string, string];
    stages: [string, string, string];
    applicants: PipelineApplicant[];
    macroTag: string;
    triptychHeadline: string;
    triptychSub: string;
    batchQueue: {
      initials: string;
      name: string;
      role: string;
      match: number;
      status: 'ACCEPTED' | 'INTERVIEW';
    }[];
    bottomMarquee: string;
  };
  recap: {
    beats: {
      stinger: string;
      stingerEyebrow: string;
      flashLabel: string;
      flashMetric: string;
      theme: ThemeMode;
      accent: 'coral' | 'crimson';
    }[];
  };
  cta: {
    wordmark: string;
    valueCta: string;
    domain: string;
    footerNote: string;
  };
}

export const PROMO_COPY_EN: PromoCopySchema = {
  locale: 'en',
  hook: {
    slam1Top: '20 GROUP',
    slam1Bottom: 'CHATS.',
    chatSpam: [
      {
        id: 'c1',
        source: 'WA // BEM INFO',
        text: 'bit.ly/oprec-final-v3-REV2',
        meta: '09:14',
        xPct: 24,
        yPct: 24,
        rotateDeg: -3.5,
      },
      {
        id: 'c2',
        source: 'IG STORY',
        text: 'Last 2 hours — link in bio',
        meta: '11:42',
        xPct: 75,
        yPct: 25,
        rotateDeg: 3,
      },
      {
        id: 'c3',
        source: 'GOOGLE FORM',
        text: 'Question 19/24: Upload CV PDF',
        meta: 'Required',
        xPct: 25,
        yPct: 74,
        rotateDeg: 2.5,
      },
      {
        id: 'c4',
        source: 'LINE GROUP',
        text: 'Which division is still open?',
        meta: '48 unread',
        xPct: 75,
        yPct: 73,
        rotateDeg: -3,
      },
      {
        id: 'c5',
        source: 'PANITIA SHEET',
        text: '#REF! Row 184 missing NIM',
        meta: 'Error',
        xPct: 50,
        yPct: 49,
        rotateDeg: -1,
      },
    ],
    stinger: 'STILL NO MATCH.',
    stingerEyebrow: 'EVERY SEMESTER',
    frictionPills: [
      { id: 'f1', label: 'No portfolio', xPct: 22, yPct: 24, rotateDeg: -5 },
      { id: 'f2', label: 'Wrong division', xPct: 78, yPct: 24, rotateDeg: 4 },
      { id: 'f3', label: 'Buried form link', xPct: 22, yPct: 76, rotateDeg: 4 },
      { id: 'f4', label: 'Missed deadline', xPct: 78, yPct: 76, rotateDeg: -4 },
    ],
    anchorHeadline: 'BUILD TEAMS WITH',
    anchorHighlight: 'PRECISION.',
    roleTicker: [
      'UI/UX DESIGN',
      'EVENT OPS',
      'FRONTEND DEV',
      'PITCH LEAD',
      'RESEARCH / PKM',
      'PR & SPONSOR',
      'MOTION DESIGN',
    ],
    bottomMarquee:
      'SKILLFORGE  ·  STUDENT COMMITTEES  ·  UKM & ORGANIZATIONS  ·  COMPETITION TEAMS  ·  ZERO GUESSWORK',
  },
  brand: {
    wordmark: 'SKILLFORGE',
    subtitle: 'Campus recruitment, simplified.',
    slices: [
      {
        id: 's1',
        categoryPill: 'COMMITTEES',
        title: 'COMPFEST 18 Open Recruitment',
        university: 'Universitas Indonesia',
        slots: '11 open roles',
        tags: ['React', 'UI/UX', 'Ops'],
        accent: 'coral',
      },
      {
        id: 's2',
        categoryPill: 'UKM / ORGS',
        title: 'RISTEK Fasilkom Open Member',
        university: 'Universitas Indonesia',
        slots: '7 open roles',
        tags: ['Next.js', 'AI/ML', 'Figma'],
        accent: 'coral',
      },
      {
        id: 's3',
        categoryPill: 'COMPETITIONS',
        title: 'GEMASTIK National Squad',
        university: 'Cross-Campus Indonesia',
        slots: '4 open roles',
        tags: ['TypeScript', 'Pitch'],
        accent: 'crimson',
      },
    ],
    dropStinger: 'ONE PLATFORM.',
    dropStingerEyebrow: 'COMMITTEES · ORGS · COMPETITIONS',
  },
  postRoles: {
    eyebrow: '01 // POST EXACT ROLES',
    headline: 'Skip generic forms.',
    url: 'skillforge.my.id/builder/compfest-18',
    eventTitle: 'COMPFEST 18 — Oprec',
    eventMeta: 'Universitas Indonesia · Student Committee',
    roles: [
      { id: 'r1', name: 'Frontend Dev', slots: 3, skills: ['React', 'Next.js', 'TypeScript'] },
      { id: 'r2', name: 'UI/UX Design', slots: 2, skills: ['Figma', 'Prototyping', 'Design Ops'] },
      { id: 'r3', name: 'Event Ops', slots: 4, skills: ['Run-of-Show', 'Logistics', 'Vendors'] },
      { id: 'r4', name: 'Pitch Lead', slots: 2, skills: ['Deck Story', 'Research', 'Public Speaking'] },
    ],
    selectedRoleTitle: 'Required Skills',
    requiredSkills: ['React', 'Figma', 'Next.js'],
    verifiedBadge: '11 Open Slots · Verified',
    macroTag: 'ROLE SELECTOR',
    triptychHeadline: 'Exact roles. Clear slots.',
    triptychSub: 'Every division publishes required skills before a single student applies.',
    roleTicker: [
      'Frontend Dev · 3 slots',
      'UI/UX Design · 2 slots',
      'Event Ops · 4 slots',
      'Pitch Lead · 2 slots',
      'PR & Sponsor · 3 slots',
      'Research / PKM · 2 slots',
    ],
    bottomMarquee:
      '01 // STRUCTURED ROLE BUILDER  ·  CLEAR REQUIREMENTS  ·  ZERO GOOGLE FORMS  ·  VERIFIED POSTINGS',
  },
  filterTalent: {
    eyebrow: '02 // FILTER VERIFIED TALENT',
    headline: 'Your campus or across Indonesia.',
    url: 'skillforge.my.id/talent',
    scopePills: ['Your Campus', 'Cross-Campus Indonesia'],
    skillFilters: ['Python', 'Motion Design'],
    verifiedBadge: 'Verified Student',
    sameCampusTalents: [
      {
        id: 'sc1',
        initials: 'AP',
        name: 'Adrian Pratama',
        university: 'Universitas Indonesia',
        major: 'CS ’24',
        skills: ['Python', 'Next.js'],
        matchesFilter: true,
      },
      {
        id: 'sc2',
        initials: 'NA',
        name: 'Nayla Azzahra',
        university: 'Universitas Indonesia',
        major: 'SI ’23',
        skills: ['Motion Design', 'Figma'],
        matchesFilter: true,
      },
      {
        id: 'sc3',
        initials: 'RF',
        name: 'Rafi Fadhilah',
        university: 'Universitas Indonesia',
        major: 'Tekkom ’24',
        skills: ['Python', 'IoT'],
        matchesFilter: true,
      },
      {
        id: 'sc4',
        initials: 'DK',
        name: 'Dinda Kartika',
        university: 'Universitas Indonesia',
        major: 'FEB ’24',
        skills: ['Pitch', 'Motion Design'],
        matchesFilter: true,
      },
      {
        id: 'sc5',
        initials: 'BH',
        name: 'Bagas Hendrawan',
        university: 'Universitas Indonesia',
        major: 'CS ’25',
        skills: ['React', 'Python'],
        matchesFilter: true,
      },
      {
        id: 'sc6',
        initials: 'TR',
        name: 'Tiara Rahma',
        university: 'Universitas Indonesia',
        major: 'FISIP ’23',
        skills: ['PR', 'Motion Design'],
        matchesFilter: true,
      },
    ],
    talents: [
      {
        id: 't1',
        initials: 'AP',
        name: 'Adrian Pratama',
        university: 'Universitas Indonesia',
        major: 'CS ’24',
        skills: ['Python', 'Next.js'],
        matchesFilter: true,
      },
      {
        id: 't2',
        initials: 'NS',
        name: 'Nadia Salsabila',
        university: 'ITB Bandung',
        major: 'DKV ’23',
        skills: ['Motion Design', 'Figma'],
        matchesFilter: true,
      },
      {
        id: 't3',
        initials: 'KJ',
        name: 'Kevin Jonathan',
        university: 'BINUS University',
        major: 'Biz ’24',
        skills: ['Pitch', 'Python'],
        matchesFilter: true,
      },
      {
        id: 't4',
        initials: 'RM',
        name: 'Rendra Mahesa',
        university: 'ITS Surabaya',
        major: 'Data ’24',
        skills: ['Python', 'Motion Design'],
        matchesFilter: true,
      },
      {
        id: 't5',
        initials: 'DF',
        name: 'Dina Farida',
        university: 'UGM Yogyakarta',
        major: 'Teknik ’23',
        skills: ['Motion Design', 'Ops'],
        matchesFilter: true,
      },
      {
        id: 't6',
        initials: 'AR',
        name: 'Arif Ramadhan',
        university: 'Unpad Bandung',
        major: 'Kom ’24',
        skills: ['Python', 'Deck'],
        matchesFilter: true,
      },
    ],
    macroTag: 'CAMPUS VERIFICATION',
    triptychStat: '41+ CAMPUSES',
    triptychHeadline: 'Verified student talent across Indonesia.',
    universities: [
      'Universitas Indonesia',
      'ITB Bandung',
      'UGM Yogyakarta',
      'ITS Surabaya',
      'BINUS University',
      'Unpad Bandung',
      'Undip Semarang',
      'UB Malang',
    ],
    bottomMarquee:
      '02 // .AC.ID CAMPUS VERIFIED  ·  LOCAL OR NATIONAL SEARCH  ·  INSTANT SKILL TAGS',
  },
  reviewFit: {
    eyebrow: '03 // INSTANT SKILL MATCH',
    headline: 'See fit before you accept.',
    url: 'skillforge.my.id/review/adrian',
    applicantName: 'Adrian Pratama',
    applicantInitials: 'AP',
    applicantSub: 'Computer Science ’24 · Universitas Indonesia',
    universityBadge: 'Verified .ac.id Student',
    proofItems: ['github.com/adrian-dev', 'COMPFEST 17 Web Staff'],
    matchTarget: 96,
    matchedSkills: ['React', 'Next.js', 'Figma'],
    macroTag: 'SKILL COMPATIBILITY',
    portfolioArtifacts: [
      'github.com/adrian-dev',
      'COMPFEST 17 Web Staff',
      'GEMASTIK Finalist ’25',
      'UI Design Systems',
      'Next.js App Router',
    ],
    triptychHeadline: 'Proof of work + skill match in one view.',
    bottomMarquee:
      '03 // REAL PORTFOLIOS  ·  VERIFIED HISTORY  ·  96% SKILL MATCH  ·  ZERO GUESSWORK',
    stinger: '96% FIT.',
    stingerEyebrow: 'PROOF OF WORK VERIFIED',
  },
  pipeline: {
    eyebrow: '04 // ZERO SPREADSHEETS',
    headline: 'One clean workspace.',
    url: 'skillforge.my.id/workspace',
    stats: ['142 Applicants', '6 Divisions', '1 Workspace'],
    stages: ['APPLIED', 'INTERVIEW', 'ACCEPTED'],
    applicants: [
      {
        id: 'p1',
        initials: 'AP',
        name: 'Adrian Pratama',
        role: 'Frontend Dev',
        match: 96,
        endStage: 2,
      },
      {
        id: 'p2',
        initials: 'NS',
        name: 'Nadia Salsabila',
        role: 'UI/UX Design',
        match: 94,
        endStage: 2,
      },
      {
        id: 'p3',
        initials: 'KJ',
        name: 'Kevin Jonathan',
        role: 'Pitch Lead',
        match: 91,
        endStage: 2,
      },
      {
        id: 'p4',
        initials: 'RM',
        name: 'Rendra Mahesa',
        role: 'Data Ops',
        match: 93,
        endStage: 2,
      },
      {
        id: 'p5',
        initials: 'DF',
        name: 'Dina Farida',
        role: 'Event Ops',
        match: 89,
        endStage: 1,
      },
    ],
    macroTag: 'APPLICANT PIPELINE',
    triptychHeadline: 'Zero spreadsheets.',
    triptychSub: 'Shortlist, interview, and batch-accept across divisions in one board.',
    batchQueue: [
      { initials: 'AP', name: 'Adrian P.', role: 'Frontend Dev', match: 96, status: 'ACCEPTED' },
      { initials: 'NS', name: 'Nadia S.', role: 'UI/UX Design', match: 94, status: 'ACCEPTED' },
      { initials: 'KJ', name: 'Kevin J.', role: 'Pitch Lead', match: 91, status: 'ACCEPTED' },
      { initials: 'RM', name: 'Rendra M.', role: 'Data Ops', match: 93, status: 'ACCEPTED' },
      { initials: 'DF', name: 'Dina F.', role: 'Event Ops', match: 89, status: 'INTERVIEW' },
    ],
    bottomMarquee:
      '04 // 142 APPLICANTS  ·  6 DIVISIONS  ·  1 WORKSPACE  ·  APPLIED -> INTERVIEW -> ACCEPTED',
  },
  recap: {
    beats: [
      {
        stinger: 'POST.',
        stingerEyebrow: '01 // STRUCTURED ROLES',
        flashLabel: 'COMPFEST 18 · 11 Open Slots',
        flashMetric: 'Frontend · UI/UX · Event Ops · Pitch',
        theme: 'light',
        accent: 'coral',
      },
      {
        stinger: 'FILTER.',
        stingerEyebrow: '02 // CROSS-CAMPUS',
        flashLabel: '41+ Universities Verified',
        flashMetric: '.ac.id Student Talent',
        theme: 'light',
        accent: 'crimson',
      },
      {
        stinger: 'MATCH.',
        stingerEyebrow: '03 // PROOF OF WORK',
        flashLabel: '96% Skill Match',
        flashMetric: 'Portfolio + Committee History',
        theme: 'dark',
        accent: 'crimson',
      },
      {
        stinger: 'SHIP.',
        stingerEyebrow: '04 // ZERO SPREADSHEETS',
        flashLabel: '142 Applicants · 1 Workspace',
        flashMetric: '6 Divisions · Zero Spreadsheets',
        theme: 'dark',
        accent: 'crimson',
      },
    ],
  },
  cta: {
    wordmark: 'SKILLFORGE',
    valueCta: 'Start building your best team — free.',
    domain: 'skillforge.my.id',
    footerNote: 'Committees · UKM & Organizations · Competition Teams',
  },
};

export const PROMO_COPY: PromoCopySchema = PROMO_COPY_EN;
