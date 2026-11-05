'use client';

import React, { useCallback, useRef } from 'react';

interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  /** Optional cadence override for the radial glow. */
  glow?: boolean;
}

/**
 * React Bits SpotlightCard: a warm coral radial spotlight tracks the pointer
 * over the card surface. Motion is limited to the glow opacity, and touch or
 * reduced-motion users simply see the resting card.
 */
export function SpotlightCard({
  children,
  className = '',
  glow = true,
  onMouseMove,
  ...rest
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handleMove = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const element = ref.current;
      if (element) {
        const rect = element.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        element.style.setProperty('--spot-x', `${x}%`);
        element.style.setProperty('--spot-y', `${y}%`);
      }
      onMouseMove?.(event);
    },
    [onMouseMove]
  );

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      className={`sf-spotlight ${className}`}
      {...rest}
    >
      {glow && <span className="sf-spotlight__glow" aria-hidden="true" />}
      <div className="relative z-[1] flex h-full flex-col">{children}</div>
    </div>
  );
}
