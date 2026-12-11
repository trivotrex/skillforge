'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface UseHideOnScrollDownOptions {
  /** Minimum scrollY before the bar is allowed to hide. */
  minScrollY?: number;
  /** Minimum vertical scroll delta (px) before toggling visibility. */
  delta?: number;
}

/**
 * Hides a sticky filter bar when scrolling down and reveals it on scroll up.
 * Keeps the bar visible near the top of the page or while an input/dropdown inside it has focus.
 */
export function useHideOnScrollDown({
  minScrollY = 140,
  delta = 12,
}: UseHideOnScrollDownOptions = {}) {
  const [visible, setVisible] = useState(true);
  const focusedRef = useRef(false);
  const lastScrollYRef = useRef(0);

  const onFocusCapture = useCallback(() => {
    focusedRef.current = true;
    setVisible(true);
  }, []);

  const onBlurCapture = useCallback(() => {
    focusedRef.current = false;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    lastScrollYRef.current = window.scrollY;

    let rafId = 0;
    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const currentY = window.scrollY;
        const diff = currentY - lastScrollYRef.current;

        if (currentY <= minScrollY || focusedRef.current) {
          setVisible(true);
          lastScrollYRef.current = currentY;
          return;
        }

        if (diff > delta) {
          setVisible(false);
          lastScrollYRef.current = currentY;
        } else if (diff < -delta) {
          setVisible(true);
          lastScrollYRef.current = currentY;
        }
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [delta, minScrollY]);

  return { visible, onFocusCapture, onBlurCapture };
}
