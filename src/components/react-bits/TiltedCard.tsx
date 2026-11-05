'use client';

import React, { useCallback, useRef } from 'react';
import { useMotionPreference } from '@/components/motion/MotionProvider';

interface TiltedCardProps {
  children: React.ReactNode;
  className?: string;
  /** Maximum rotation in degrees. */
  tilt?: number;
  /** Resting scale. */
  scale?: number;
}

/**
 * React Bits TiltedCard: a spring-eased pointer tilt for featured surfaces.
 * The transform is reset on leave and skipped entirely when motion is reduced.
 */
export function TiltedCard({
  children,
  className = '',
  tilt = 7,
  scale = 1.01,
}: TiltedCardProps) {
  const { reduced } = useMotionPreference();
  const ref = useRef<HTMLDivElement>(null);

  const reset = useCallback(() => {
    const element = ref.current;
    if (!element) return;
    element.style.transform = '';
  }, []);

  const handleMove = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (reduced) return;
      const element = ref.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      element.style.transform = `perspective(900px) rotateX(${(-py * tilt).toFixed(
        2
      )}deg) rotateY(${(px * tilt).toFixed(2)}deg) scale(${scale})`;
    },
    [reduced, scale, tilt]
  );

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      onBlur={reset}
      className={`sf-tilt ${className}`}
    >
      {children}
    </div>
  );
}
