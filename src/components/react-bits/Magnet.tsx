'use client';

import React, { useCallback, useRef } from 'react';
import { useMotionPreference } from '@/components/motion/MotionProvider';

interface MagnetProps {
  children: React.ReactNode;
  className?: string;
  /** How far the magnet pulls toward the pointer (0–1). */
  strength?: number;
  /** Extra hover padding around the trigger in px. */
  padding?: number;
}

/**
 * React Bits Magnet: primary CTAs lean toward the pointer. It only translates,
 * resets on leave, and is disabled under reduced motion.
 */
export function Magnet({
  children,
  className = '',
  strength = 0.28,
  padding = 48,
}: MagnetProps) {
  const { reduced } = useMotionPreference();
  const ref = useRef<HTMLSpanElement>(null);

  const handleMove = useCallback(
    (event: React.MouseEvent<HTMLSpanElement>) => {
      if (reduced) return;
      const element = ref.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = event.clientX - centerX;
      const dy = event.clientY - centerY;
      const distance = Math.hypot(dx, dy);
      const radius = Math.max(rect.width, rect.height) / 2 + padding;
      if (distance > radius) {
        element.style.transform = '';
        return;
      }
      const pullX = Math.max(-6, Math.min(6, dx * strength));
      const pullY = Math.max(-6, Math.min(6, dy * strength));
      element.style.transform = `translate3d(${pullX.toFixed(2)}px, ${pullY.toFixed(2)}px, 0)`;
    },
    [padding, reduced, strength]
  );

  const reset = useCallback(() => {
    if (ref.current) ref.current.style.transform = '';
  }, []);

  return (
    <span
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      className={`sf-magnet ${className}`}
    >
      {children}
    </span>
  );
}
