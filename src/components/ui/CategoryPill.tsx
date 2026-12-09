'use client';

import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { translateCategory } from '@/lib/i18n';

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
  const { language } = useLanguage();
  const className =
    CATEGORY_CLASSES[category] ??
    LOWERCASE_CATEGORY_CLASSES[category.trim().toLowerCase()] ??
    'sf-cat-sky';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight ${className}`}
    >
      {translateCategory(category, language)}
    </span>
  );
}
