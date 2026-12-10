import React from 'react';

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
  const label = (code || 'CAMPUS').trim().toUpperCase();
  const sizing = size === 'md' ? 'text-xs' : 'text-[11px]';

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 font-mono font-semibold uppercase tracking-[0.04em] text-[var(--text-primary)] ${sizing} ${className}`}
    >
      <span className="tabular-nums">{label}</span>
      {city && (
        <>
          <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
          <span className="font-sans text-[11px] font-medium normal-case tracking-normal text-[var(--text-secondary)]">
            {city}
          </span>
        </>
      )}
    </span>
  );
}
