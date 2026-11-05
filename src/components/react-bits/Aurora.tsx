'use client';

import React from 'react';

interface AuroraProps {
  className?: string;
  /** Subtle by default so headlines keep contrast. */
  intensity?: 'soft' | 'bright';
}

/**
 * React Bits style warm aurora mesh backdrop. Purely decorative, transform and
 * opacity only, and it freezes under prefers-reduced-motion.
 */
export function Aurora({ className = '', intensity = 'soft' }: AuroraProps) {
  return (
    <div
      aria-hidden="true"
      className={`sf-aurora ${intensity === 'bright' ? 'opacity-80' : ''} ${className}`}
    >
      <span className="sf-aurora__blob sf-aurora__blob--coral" />
      <span className="sf-aurora__blob sf-aurora__blob--amber" />
      <span className="sf-aurora__blob sf-aurora__blob--lavender" />
      <span className="sf-aurora__blob sf-aurora__blob--emerald" />
    </div>
  );
}
