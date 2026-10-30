'use client';

import { useEffect, useState, useCallback, useRef } from 'react';

export function useKineticScroll() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [velocity, setVelocity] = useState(0);
  const lastScrollY = useRef(0);
  const lastTime = useRef(0);
  const rafId = useRef<number | null>(null);
  const velocityTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onScroll = useCallback(() => {
    if (rafId.current !== null) return;

    rafId.current = requestAnimationFrame(() => {
      rafId.current = null;
      const currentY = window.scrollY;
      const currentTime = performance.now();
      const timeDiff = lastTime.current === 0 ? 0 : Math.max(1, currentTime - lastTime.current);
      const distDiff = currentY - lastScrollY.current;
      const currentVelocity = timeDiff > 0 ? Math.abs(distDiff) / timeDiff : 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;

      setVelocity(currentVelocity);
      setScrollProgress(docHeight > 0 ? Math.min(1, Math.max(0, currentY / docHeight)) : 0);

      lastScrollY.current = currentY;
      lastTime.current = currentTime;
      if (velocityTimeout.current) clearTimeout(velocityTimeout.current);
      velocityTimeout.current = setTimeout(() => setVelocity(0), 180);
    });
  }, []);

  useEffect(() => {
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId.current !== null) cancelAnimationFrame(rafId.current);
      if (velocityTimeout.current) clearTimeout(velocityTimeout.current);
    };
  }, [onScroll]);

  return { scrollProgress, velocity };
}
