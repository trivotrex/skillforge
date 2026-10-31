'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import { useMotionPreference } from './MotionProvider';

/**
 * A light page-level amount of inertia. It only follows native wheel input —
 * no scroll hijacking — and turns itself off when motion is reduced.
 */
export function SmoothScroll() {
  const { reduced } = useMotionPreference();

  useEffect(() => {
    if (reduced) return undefined;
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.15,
    });

    let frame = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    };
    frame = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, [reduced]);

  return null;
}
