'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useLanguage } from '@/context/LanguageContext';
import { translateCategory } from '@/lib/i18n';

interface ProjectCoverProps {
  /** Stable seed (usually the project id) or uploaded image URL. */
  seed: string;
  /** Explicit remote banner URL, prioritized over seed. */
  bannerUrl?: string | null;
  /** Banner alt text when the seed is an uploaded image URL. */
  alt?: string;
  /** Optional campus acronym for the warm editorial index header. */
  campusCode?: string | null;
  /** Optional project category label for the warm editorial index header. */
  category?: string | null;
  className?: string;
}

/**
 * Project header cover. Renders remote project photos directly (ignoring data:/blob:),
 * and falls back to a warm ruled-paper index header when no image is provided.
 */
export function ProjectCover({
  seed,
  bannerUrl,
  alt = '',
  campusCode,
  category,
  className = 'h-28',
}: ProjectCoverProps) {
  const { language, isId } = useLanguage();
  const resolvedRemoteUrl = [bannerUrl, seed].find(
    (candidate) =>
      typeof candidate === 'string' && /^https?:\/\//i.test(candidate.trim())
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedRemoteUrl]);

  if (resolvedRemoteUrl && !failed) {
    return (
      <Image
        src={resolvedRemoteUrl}
        alt={alt}
        width={800}
        height={320}
        loading="lazy"
        onError={() => setFailed(true)}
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
          'radial-gradient(ellipse 65% 110% at 88% 12%, color-mix(in srgb, var(--sf-action) 16%, transparent), transparent 66%), linear-gradient(180deg, var(--bg-inset) 0%, var(--bg-elevated) 100%)',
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
        <span className="font-mono text-xs font-medium tracking-wider text-[var(--text-muted)]">
          {campusCode ? `SF / ${campusCode.toUpperCase()}` : isId ? 'SF / PROYEK' : 'SF / PROJECT'}
        </span>
        {category && (
          <span className="font-mono text-xs text-[var(--text-muted)]">
            {translateCategory(category, language)}
          </span>
        )}
      </div>
      <div className="relative flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--sf-action-bg)]" />
        <span className="h-px flex-1 bg-[var(--border-subtle)]" />
      </div>
    </div>
  );
}
