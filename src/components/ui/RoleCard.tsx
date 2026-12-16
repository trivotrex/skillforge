'use client';

import React from 'react';
import Image from 'next/image';

interface RoleCardProps {
  /** `card` renders a surface card with cover; `row` renders a flat hairline row. */
  variant?: 'card' | 'row';
  coverSrc?: string | null;
  coverAlt?: string;
  coverLabel?: string;
  badges?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  description?: React.ReactNode;
  /** Extra content (e.g. skill chips) rendered between description and meta. */
  children?: React.ReactNode;
  /** Single metadata row; rendered tabular-nums. */
  meta?: React.ReactNode;
  /** Single CTA row pinned to the bottom of the card. */
  actions?: React.ReactNode;
  className?: string;
  surfaceClassName?: string;
}

/**
 * Unified role card anatomy shared by FeaturedRolesGrid and the board role rows:
 * one 16:9 cover slot, one badge slot, one metadata row (tabular-nums), one CTA row.
 */
export function RoleCard({
  variant = 'card',
  coverSrc,
  coverAlt = '',
  coverLabel,
  badges,
  title,
  subtitle,
  description,
  children,
  meta,
  actions,
  className = '',
  surfaceClassName = '',
}: RoleCardProps) {
  const hasCover = Boolean(coverSrc);

  if (variant === 'row') {
    return (
      <div className={className}>
        {badges ? <div className="mb-1 flex flex-wrap items-center gap-1.5">{badges}</div> : null}
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
          {subtitle ? (
            <p className="mt-0.5 truncate text-xs font-medium text-[var(--text-secondary)]">{subtitle}</p>
          ) : null}
          {description ? (
            <div className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{description}</div>
          ) : null}
          {children}
          {meta ? (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium tabular-nums text-[var(--text-muted)]">
              {meta}
            </div>
          ) : null}
          {actions ? (
            <div className="mt-2.5 flex items-center justify-between gap-3">{actions}</div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <article
      className={`sf-surface flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] ${surfaceClassName} ${className}`}
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--sf-surface-subtle)]">
        {hasCover ? (
          <Image
            src={coverSrc as string}
            alt={coverAlt}
            fill
            sizes="(max-width: 768px) 85vw, 400px"
            className="object-cover object-center"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center bg-[var(--sf-surface-subtle)]"
          >
            <span className="text-3xl font-semibold tracking-tight text-[var(--text-quiet)]">
              {coverLabel ? coverLabel.slice(0, 2).toUpperCase() : 'SF'}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {badges ? <div className="flex flex-wrap items-center gap-1.5">{badges}</div> : null}
        <h3 className="mt-3 text-balance text-lg font-semibold leading-snug tracking-tight text-[var(--text-primary)]">
          {title}
        </h3>
        {subtitle ? (
          <p className="mt-1 truncate text-xs font-medium text-[var(--text-secondary)]">{subtitle}</p>
        ) : null}
        {description ? (
          <div className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            {description}
          </div>
        ) : null}
        {children}
        {meta ? (
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium tabular-nums text-[var(--text-muted)]">
            {meta}
          </div>
        ) : null}
        {actions ? (
          <>
            <div className="flex-1" />
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3.5">
              {actions}
            </div>
          </>
        ) : null}
      </div>
    </article>
  );
}
