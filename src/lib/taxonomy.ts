export const PROJECT_CATEGORIES = [
  'Competition / Lomba',
  'Business Case / Plan',
  'PKM / Research Paper',
  'Campus Event / UKM Tech',
  'Content & Media Production',
  'Social Impact / NGO',
  'UI/UX & Product Design',
  'Startup / MVP',
  'Capstone / Skripsi',
  'Hackathon',
  'Web App',
  'Mobile App',
  'AI & Data Science',
  'Game Development',
  'IoT & Hardware',
  'Cybersecurity / CTF',
  'Blockchain / Web3',
  'Open Source',
  'Other',
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const LEGACY_CATEGORY_ALIASES: Record<string, string> = {
  'Hackathon Team': 'Hackathon',
  'Campus Startup': 'Startup / MVP',
  'Club/UKM': 'Campus Event / UKM Tech',
  'Campus Event': 'Campus Event / UKM Tech',
  'Student Project': 'Web App',
};

const LOWERCASE_ALIAS_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(LEGACY_CATEGORY_ALIASES).map(([legacy, canonical]) => [
    legacy.trim().toLowerCase(),
    canonical.trim().toLowerCase(),
  ])
);

function canonicalizeCategory(value: string): string {
  const normalized = value.trim().toLowerCase();
  return LOWERCASE_ALIAS_MAP[normalized] ?? normalized;
}

/**
 * Matches a project's stored category against a selected filter category,
 * accounting for legacy category aliases and case-insensitive equality.
 */
export function matchesCategoryFilter(projectCategory: string, selectedCategory: string): boolean {
  const selectedTrimmed = selectedCategory.trim();
  if (!selectedTrimmed) return false;
  if (selectedTrimmed.toLowerCase() === 'all') return true;

  const projectTrimmed = projectCategory.trim();
  if (!projectTrimmed) return false;

  if (projectTrimmed.toLowerCase() === selectedTrimmed.toLowerCase()) {
    return true;
  }

  return canonicalizeCategory(projectTrimmed) === canonicalizeCategory(selectedTrimmed);
}

export type HeroOpportunityTrack = 'all' | 'committees' | 'organizations' | 'competitions' | 'startups';

export const HERO_OPPORTUNITY_TRACKS: ReadonlyArray<{
  value: HeroOpportunityTrack;
  label: string;
  categories: readonly string[];
}> = [
  { value: 'all', label: 'All opportunities', categories: [] },
  {
    value: 'committees',
    label: 'Committees & Events',
    categories: ['Campus Event / UKM Tech', 'Campus Event', 'Content & Media Production', 'Social Impact / NGO'],
  },
  {
    value: 'organizations',
    label: 'Organizations & UKM',
    categories: ['Campus Event / UKM Tech', 'Club/UKM', 'Social Impact / NGO', 'Open Source'],
  },
  {
    value: 'competitions',
    label: 'Competitions & Hackathons',
    categories: [
      'Hackathon',
      'Hackathon Team',
      'Competition / Lomba',
      'Business Case / Plan',
      'PKM / Research Paper',
      'Cybersecurity / CTF',
    ],
  },
  {
    value: 'startups',
    label: 'Startups & Projects',
    categories: [
      'Startup / MVP',
      'Campus Startup',
      'Web App',
      'Mobile App',
      'AI & Data Science',
      'UI/UX & Product Design',
      'Game Development',
      'IoT & Hardware',
      'Capstone / Skripsi',
      'Student Project',
    ],
  },
];

export function matchesHeroTrack(projectCategory: string, track: HeroOpportunityTrack): boolean {
  if (track === 'all') return true;
  const def = HERO_OPPORTUNITY_TRACKS.find((item) => item.value === track);
  if (!def) return true;
  return def.categories.some((cat) => matchesCategoryFilter(projectCategory, cat));
}

export const SKILL_TRACKS: Record<string, readonly string[]> = {
  'Business & Strategy': [
    'Business Strategy',
    'Financial Modeling',
    'Pitch Deck',
    'Market Research',
    'Product Management',
    'Accounting',
    'Consulting',
    'Entrepreneurship',
    'Supply Chain',
    'Business Law',
  ],
  'Design & Creative': [
    'Graphic Design',
    'UI/UX Design',
    'Figma',
    'Branding',
    'Illustration',
    'Motion Design',
    'Video Editing',
    'Photography',
    '3D Modeling / Blender',
    'Design Systems',
    'Prototyping',
    'After Effects',
  ],
  'Marketing & Media': [
    'Digital Marketing',
    'Social Media',
    'Copywriting',
    'Public Relations',
    'Content Strategy',
    'SEO',
    'Journalism',
    'Public Speaking',
    'Storytelling',
    'Podcast / Audio',
  ],
  'Research & Writing': [
    'Academic Research',
    'Scientific Writing',
    'PKM / KTI',
    'Policy Analysis',
    'Qualitative Research',
    'Statistics',
    'Data Visualization',
    'Power BI',
    'Tableau',
    'User Research',
  ],
  'Events & Operations': [
    'Event Management',
    'Project Management',
    'Sponsorship',
    'Event Logistics',
    'Community Management',
    'Fundraising',
    'Liaison Officer',
    'MC / Moderation',
    'Operations',
  ],
  'Tech & Software': [
    'React',
    'Next.js',
    'TypeScript',
    'JavaScript',
    'Vue',
    'Tailwind CSS',
    'HTML/CSS',
    'Node.js',
    'Python',
    'Java',
    'Go',
    'PostgreSQL',
    'Supabase',
    'Firebase',
    'REST API',
    'Docker',
    'Flutter',
    'React Native',
    'Kotlin',
    'Swift',
    'QA / Testing',
    'Cybersecurity',
  ],
  'AI & Data': [
    'Machine Learning',
    'Deep Learning',
    'PyTorch',
    'TensorFlow',
    'SQL',
    'Pandas',
    'LLM / Prompt Engineering',
    'Computer Vision',
    'NLP',
  ],
  'Game Dev & Hardware': [
    'Unity',
    'Unreal Engine',
    'Roblox Studio / Luau',
    'Godot',
    'C#',
    'C++',
    'Game Design',
    'Arduino',
    'ESP32',
    'Raspberry Pi',
    'CAD / SolidWorks',
    'Robotics',
  ],
};

export const ALL_SKILLS: string[] = Array.from(
  new Set(Object.values(SKILL_TRACKS).flat())
);

export const POPULAR_QUICK_SKILLS: string[] = [
  'Business Strategy',
  'Pitch Deck',
  'Financial Modeling',
  'Digital Marketing',
  'Graphic Design',
  'Video Editing',
  'Copywriting',
  'Academic Research',
  'Event Management',
  'Public Speaking',
  'UI/UX Design',
  'Data Visualization',
  'Python',
  'React',
];
