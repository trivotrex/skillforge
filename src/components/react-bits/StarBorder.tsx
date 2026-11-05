'use client';

import React from 'react';

interface StarBorderProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
}

/**
 * React Bits StarBorder: a slowly rotating coral-amber conic edge around pill
 * content. The animation is opacity-safe and freezes with reduced motion.
 */
export function StarBorder({
  children,
  className = '',
  innerClassName = '',
}: StarBorderProps) {
  return (
    <span className={`sf-star-border ${className}`}>
      <span className={`px-3 py-1.5 text-xs font-semibold ${innerClassName}`}>
        {children}
      </span>
    </span>
  );
}
