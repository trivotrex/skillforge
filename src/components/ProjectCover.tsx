'use client';

import React from 'react';

interface ProjectCoverProps {
  /** Stable seed (usually the project id) or uploaded image URL. */
  seed: string;
  /** Banner alt text when the seed is an uploaded image URL. */
  alt?: string;
  /** Optional campus acronym for the warm editorial index header. */
  campusCode?: string | null;
  /** Optional project category label for the warm editorial index header. */
  category?: string | null;
  className?: string;
}

/**
 * Project header cover. Renders uploaded project photos directly, and falls back
 * to a warm ruled-paper index header when no image is provided.
 */
export function ProjectCover({
  seed,
  alt = '',
  campusCode,
  category,
  className = 'h-28',
}: ProjectCoverProps) {
  const isUploadedImage =
    seed.startsWith('data:image/') || /^https?:\/\//i.test(seed);

  if (isUploadedImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={seed}
        alt={alt}
        loading="lazy"
        className={`w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`relative flex w-full flex-col justify-between overflow-hidden px-5 py-4 ${className}`}
      style={{
        backgroundColor: 'var(--bg-inset)',
        backgroundImage:
          'linear-gradient(180deg, var(--bg-inset) 0%, var(--bg-elevated) 100%), repeating-linear-gradient(to bottom, transparent, transparent 23px, var(--border-subtle) 23px, var(--border-subtle) 24px)',
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-65"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, transparent, transparent 23px, var(--border-subtle) 23px, var(--border-subtle) 24px)',
        }}
      />
      <div className="relative flex items-center justify-between gap-3">
        <span className="font-mono text-[11px] font-medium tracking-wider text-[var(--text-muted)]">
          {campusCode ? `SF / ${campusCode.toUpperCase()}` : 'SF / PROJECT'}
        </span>
        {category && (
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            {category}
          </span>
        )}
      </div>
      <div className="relative flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--sf-action)]" />
        <span className="h-px flex-1 bg-[var(--border-subtle)]" />
      </div>
    </div>
  );
}
