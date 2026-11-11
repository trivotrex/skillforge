export const ROLE_FILTERS = [
  { label: 'All', keywords: [] as string[] },
  { label: 'Frontend', keywords: ['react', 'next', 'typescript', 'javascript', 'tailwind', 'vue', 'angular', 'frontend'] },
  { label: 'Backend', keywords: ['node', 'python', 'django', 'fastapi', 'java', 'spring', 'postgres', 'supabase', 'mongo', 'docker', 'backend'] },
  { label: 'UI/UX', keywords: ['figma', 'ui/ux', 'wirefram', 'design system', 'graphic design', 'motion', 'photoshop', 'illustrator'] },
  { label: 'AI/Data', keywords: ['machine learning', 'computer vision', 'nlp', 'data analysis', 'pandas', 'power bi', 'tableau', 'ai', 'data'] },
  { label: 'Product/Biz', keywords: ['project management', 'pitch deck', 'financial', 'sponsorship', 'public relations', 'event logistics', 'business', 'product'] },
  { label: 'Mobile', keywords: ['flutter', 'kotlin', 'swift', 'react native', 'android', 'ios', 'mobile'] },
];

export function matchesRoleFilter(skills: string[], label: string): boolean {
  if (label === 'All') return true;
  const filter = ROLE_FILTERS.find((option) => option.label === label);
  if (!filter) return true;
  return skills.some((skill) =>
    filter.keywords.some((keyword) => skill.toLowerCase().includes(keyword))
  );
}
