'use client';

import React from 'react';

interface ProProjectPillProps {
  label?: string;
  compact?: boolean;
  className?: string;
}

export function ProProjectPill({
  label = 'Pro featured',
  compact = false,
  className = '',
}: ProProjectPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-[var(--sf-gold)]/40 bg-[var(--sf-gold)]/12 font-medium tracking-tight text-[var(--sf-gold)] ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${className}`}
    >
      {label}
    </span>
  );
}
