'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useMotionPreference } from '@/components/motion/MotionProvider';

interface ScrollRevealProps {
  children: React.ReactNode;
  /** Stagger in ms. Use ~80ms per card within a row. */
  delay?: number;
  className?: string;
  /** Retained for backwards compatibility; reveals always trigger once. */
  scrollLinked?: boolean;
}

type RevealCallback = () => void;

let sharedObserver: IntersectionObserver | null = null;
const callbacks = new WeakMap<Element, RevealCallback>();

function getSharedObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null;
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const callback = callbacks.get(entry.target);
          if (callback) callback();
          callbacks.delete(entry.target);
          sharedObserver?.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -5% 0px' }
    );
  }
  return sharedObserver;
}

/**
 * One-time entry reveal from opacity-0 / 24px down to full, driven by a single
 * shared IntersectionObserver. Only opacity and transform animate, and it never
 * re-hides when scrolling back up.
 */
export function ScrollReveal({ children, delay = 0, className = '' }: ScrollRevealProps) {
  const { reduced } = useMotionPreference();
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reduced) {
      setVisible(true);
      return;
    }
    const element = ref.current;
    if (!element) return;
    const observer = getSharedObserver();
    if (!observer) {
      setVisible(true);
      return;
    }
    callbacks.set(element, () => setVisible(true));
    observer.observe(element);
    return () => {
      callbacks.delete(element);
      observer.unobserve(element);
    };
  }, [reduced]);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`sf-scroll-reveal ${visible ? 'sf-scroll-reveal-visible' : 'sf-scroll-reveal-pending'} ${className}`}
    >
      {children}
    </div>
  );
}
