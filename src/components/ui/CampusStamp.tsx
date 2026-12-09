'use client';

import React from 'react';
import { useLanguage } from '@/context/LanguageContext';

interface CampusStampProps {
  code?: string | null;
  city?: string | null;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Signature SkillForge campus identity stamp — styled like a monochrome
 * student-ID / library card mark with tabular monospace tracking.
 */
export function CampusStamp({
  code,
  city,
  size = 'sm',
  className = '',
}: CampusStampProps) {
  const { isId } = useLanguage();
  const label = (code || (isId ? 'KAMPUS' : 'CAMPUS')).trim().toUpperCase();
  const sizing =
    size === 'md'
      ? 'px-2.5 py-1 text-[11px]'
      : 'px-2 py-0.5 text-[10px]';

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-inset)] font-mono font-semibold uppercase tracking-wider text-[var(--text-primary)] ${sizing} ${className}`}
    >
      <span className="tabular-nums">{label}</span>
      {city && (
        <>
          <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
          <span className="font-sans text-[10px] font-medium normal-case tracking-normal text-[var(--text-secondary)]">
            {city}
          </span>
        </>
      )}
    </span>
  );
}
