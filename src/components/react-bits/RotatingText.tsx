'use client';

import React, { useEffect, useState } from 'react';
import { useMotionPreference } from '@/components/motion/MotionProvider';

interface RotatingTextProps {
  texts: string[];
  intervalMs?: number;
  className?: string;
  /** Optional callback so a parent can react to the visible phrase. */
  onIndexChange?: (index: number) => void;
}

/**
 * React Bits RotatingText: crossfades the revolving phrase on a steady cadence.
 * Reduced motion pins the first phrase and stops the timer.
 */
export function RotatingText({
  texts,
  intervalMs = 3200,
  className = '',
  onIndexChange,
}: RotatingTextProps) {
  const { reduced } = useMotionPreference();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduced || texts.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % texts.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs, reduced, texts.length]);

  useEffect(() => {
    onIndexChange?.(index);
  }, [index, onIndexChange]);

  const phrase = texts[index] ?? texts[0] ?? '';

  return (
    <span className="sf-rotating" aria-live="polite">
      <span key={phrase} className={`sf-rotating__word ${className}`}>
        {phrase}
      </span>
    </span>
  );
}
