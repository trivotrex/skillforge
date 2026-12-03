export const PROJECT_CATEGORIES = [
  'Hackathon',
  'Startup / MVP',
  'Web App',
  'Mobile App',
  'AI & Data Science',
  'UI/UX & Product Design',
  'Game Development',
  'IoT & Hardware',
  'Capstone / Skripsi',
  'PKM / Research Paper',
  'Business Case / Plan',
  'Competition / Lomba',
  'Cybersecurity / CTF',
  'Blockchain / Web3',
  'Content & Media Production',
  'Social Impact / NGO',
  'Campus Event / UKM Tech',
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
  'Frontend & Web': [
    'React',
    'Next.js',
    'TypeScript',
    'JavaScript',
    'Vue',
    'Tailwind CSS',
    'HTML/CSS',
    'Three.js',
    'Svelte',
  ],
  'Backend & Infra': [
    'Node.js',
    'Python',
    'Java',
    'Go',
    'PostgreSQL',
    'Supabase',
    'Firebase',
    'REST API',
    'GraphQL',
    'Docker',
    'AWS',
    'Linux',
  ],
  Mobile: ['Flutter', 'React Native', 'Kotlin', 'Swift'],
  'AI & Data': [
    'Machine Learning',
    'Deep Learning',
    'PyTorch',
    'TensorFlow',
    'SQL',
    'Pandas',
    'Data Visualization',
    'Power BI',
    'Tableau',
    'LLM / Prompt Engineering',
    'Computer Vision',
    'NLP',
  ],
  'Design & Media': [
    'Figma',
    'UI/UX Design',
    'Design Systems',
    'Prototyping',
    'User Research',
    'Graphic Design',
    'Motion Design',
    'After Effects',
    'Video Editing',
    '3D Modeling / Blender',
    'Illustration',
    'Copywriting',
  ],
  'Game Dev': [
    'Unity',
    'Unreal Engine',
    'Roblox Studio / Luau',
    'Godot',
    'C#',
    'C++',
    'Game Design',
    'Shader / VFX',
  ],
  'Hardware & IoT': [
    'Arduino',
    'ESP32',
    'Raspberry Pi',
    'Embedded C',
    'PCB Design',
    'CAD / SolidWorks',
    'Robotics',
  ],
  'Business & Product': [
    'Product Management',
    'Pitch Deck',
    'Market Research',
    'Financial Modeling',
    'Business Strategy',
    'Digital Marketing',
    'Social Media',
    'SEO',
    'Public Speaking',
    'Project Management',
    'QA / Testing',
    'Cybersecurity',
  ],
};

export const ALL_SKILLS: string[] = Array.from(
  new Set(Object.values(SKILL_TRACKS).flat())
);

export const POPULAR_QUICK_SKILLS: string[] = [
  'React',
  'Next.js',
  'TypeScript',
  'Python',
  'Node.js',
  'Figma',
  'UI/UX Design',
  'Tailwind CSS',
  'PostgreSQL',
  'Supabase',
  'Machine Learning',
  'Flutter',
  'Product Management',
  'Pitch Deck',
];
