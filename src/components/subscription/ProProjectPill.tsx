'use client';

import React from 'react';

interface ProProjectPillProps {
  label?: string;
  compact?: boolean;
  className?: string;
}

export function ProProjectPill({
  label = '⚡ PRO FEATURED',
  compact = false,
  className = '',
}: ProProjectPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 font-medium tracking-tight text-amber-300 ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
      } ${className}`}
    >
      {label}
    </span>
  );
}
