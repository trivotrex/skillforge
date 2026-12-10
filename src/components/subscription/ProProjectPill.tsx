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
  const displayLabel = compact && label === 'Pro featured' ? 'Pro' : label;
  return (
    <span
      className={`inline-flex items-center gap-1 font-medium tracking-tight text-[var(--sf-gold)] ${
        compact ? 'text-[11px]' : 'text-xs'
      } ${className}`}
    >
      {displayLabel}
    </span>
  );
}
