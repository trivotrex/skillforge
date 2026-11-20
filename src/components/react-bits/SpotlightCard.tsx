'use client';

import React from 'react';

interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  /** Retained for backwards compatibility. */
  glow?: boolean;
}

/**
 * Surface card wrapper. Keeps a steady resting surface with zero mouse-tracking
 * layout reads or radial glows.
 */
export function SpotlightCard({
  children,
  className = '',
  glow = false,
  ...rest
}: SpotlightCardProps) {
  void glow;

  return (
    <div className={className} {...rest}>
      <div className="flex h-full flex-col">{children}</div>
    </div>
  );
}
