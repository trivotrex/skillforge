import React from 'react';

const CATEGORY_CLASSES: Record<string, string> = {
  'Hackathon Team': 'sf-cat-amber',
  'Campus Event': 'sf-cat-amber',
  'Campus Startup': 'sf-cat-emerald',
  'Club/UKM': 'sf-cat-violet',
  'Student Project': 'sf-cat-sky',
};

export function CategoryPill({ category }: { category: string }) {
  const className = CATEGORY_CLASSES[category] ?? 'sf-cat-sky';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium tracking-tight ${className}`}
    >
      <span className="sf-cat-dot h-1.5 w-1.5 rounded-full" aria-hidden="true" />
      {category}
    </span>
  );
}
