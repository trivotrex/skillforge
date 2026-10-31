'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useMotionPreference } from '@/components/motion/MotionProvider';

interface CountUpNumberProps {
  value: number;
  duration?: number;
  className?: string;
}

/**
 * Counts from 0 to the target once the element enters view (ease-out quart,
 * 1000ms by default). Reduced motion and later value changes render instantly.
 */
export function CountUpNumber({ value, duration = 1000, className = '' }: CountUpNumberProps) {
  const { reduced } = useMotionPreference();
  const ref = useRef<HTMLSpanElement>(null);
  const startedRef = useRef(false);
  const animatingRef = useRef(false);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      return;
    }
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') {
      setDisplay(value);
      return;
    }

    let frame = 0;
    const run = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      animatingRef.current = true;
      const startedAt = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / duration);
        const eased = 1 - Math.pow(1 - progress, 4);
        setDisplay(Math.round(value * eased));
        if (progress < 1) {
          frame = window.requestAnimationFrame(tick);
        } else {
          animatingRef.current = false;
        }
      };
      frame = window.requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          run();
          observer.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(element);

    return () => {
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [duration, reduced, value]);

  // Keep up with live data once the initial count has finished.
  useEffect(() => {
    if (startedRef.current && !animatingRef.current) {
      setDisplay(value);
    }
  }, [value]);

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
}
