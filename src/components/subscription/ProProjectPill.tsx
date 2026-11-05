'use client';

import React from 'react';

interface ProProjectPillProps {
  label?: string;
  compact?: boolean;
  className?: string;
}

export function ProProjectPill({
  label = '⚡ Highlighted Pro Project',
  compact = false,
  className = '',
}: ProProjectPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-sf-gold/55 bg-sf-gold/15 font-bold text-sf-gold shadow-[0_0_20px_-10px_rgba(245,158,11,0.85)] ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[10px]'
      } ${className}`}
    >
      {label}
    </span>
  );
}
