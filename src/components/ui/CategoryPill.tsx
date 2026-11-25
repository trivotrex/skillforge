import React from 'react';

const CATEGORY_CLASSES: Record<string, string> = {
  // Canonical taxonomy (19 categories)
  Hackathon: 'sf-cat-amber',
  'Startup / MVP': 'sf-cat-emerald',
  'Web App': 'sf-cat-sky',
  'Mobile App': 'sf-cat-sky',
  'AI & Data Science': 'sf-cat-sky',
  'UI/UX & Product Design': 'sf-cat-violet',
  'Game Development': 'sf-cat-violet',
  'IoT & Hardware': 'sf-cat-emerald',
  'Capstone / Skripsi': 'sf-cat-sky',
  'PKM / Research Paper': 'sf-cat-emerald',
  'Business Case / Plan': 'sf-cat-amber',
  'Competition / Lomba': 'sf-cat-amber',
  'Cybersecurity / CTF': 'sf-cat-amber',
  'Blockchain / Web3': 'sf-cat-violet',
  'Content & Media Production': 'sf-cat-violet',
  'Social Impact / NGO': 'sf-cat-emerald',
  'Campus Event / UKM Tech': 'sf-cat-amber',
  'Open Source': 'sf-cat-emerald',
  Other: 'sf-cat-sky',

  // Legacy category aliases
  'Hackathon Team': 'sf-cat-amber',
  'Campus Event': 'sf-cat-amber',
  'Campus Startup': 'sf-cat-emerald',
  'Club/UKM': 'sf-cat-violet',
  'Student Project': 'sf-cat-sky',
};

const LOWERCASE_CATEGORY_CLASSES: Record<string, string> = Object.fromEntries(
  Object.entries(CATEGORY_CLASSES).map(([key, cls]) => [key.toLowerCase(), cls])
);

export function CategoryPill({ category }: { category: string }) {
  const className =
    CATEGORY_CLASSES[category] ??
    LOWERCASE_CATEGORY_CLASSES[category.trim().toLowerCase()] ??
    'sf-cat-sky';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium tracking-tight ${className}`}
    >
      <span className="sf-cat-dot h-1.5 w-1.5 rounded-full" aria-hidden="true" />
      {category}
    </span>
  );
}
