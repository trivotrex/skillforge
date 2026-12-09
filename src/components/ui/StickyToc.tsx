'use client';

import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';

export interface TocSection {
  id: string;
  title: string;
}

/**
 * Sticky sidebar TOC that highlights the section currently in view.
 * Pass a module-level array so the effect does not resubscribe each render.
 */
export function StickyToc({ sections }: { sections: TocSection[] }) {
  const { isId } = useLanguage();
  const [active, setActive] = useState(sections[0]?.id ?? '');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-15% 0px -70% 0px', threshold: [0, 1] }
    );
    sections.forEach((section) => {
      const element = document.getElementById(section.id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [sections]);

  const tocLabel = isId ? 'Di halaman ini' : 'On this page';

  return (
    <nav aria-label={tocLabel} className="sticky top-24 hidden self-start lg:block">
      <p className="text-xs font-medium text-[var(--text-muted)]">{tocLabel}</p>
      <ul className="mt-3 space-y-1">
        {sections.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              aria-current={active === section.id ? 'true' : undefined}
              className={`block rounded-lg px-3 py-2 text-xs transition-colors ${
                active === section.id
                  ? 'bg-[var(--bg-surface)] font-semibold text-[var(--sf-action)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {section.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
