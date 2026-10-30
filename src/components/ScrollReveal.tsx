'use client';

import React, { useEffect, useRef, useState } from 'react';

interface ScrollRevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  scrollLinked?: boolean;
}

export function ScrollReveal({ children, delay = 0, className = '', scrollLinked = false }: ScrollRevealProps) {
  const [isArmed, setIsArmed] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const supportsScrollTimeline =
      scrollLinked &&
      CSS.supports('animation-timeline: view()') &&
      CSS.supports('animation-range: entry 0% exit 100%');

    if (motionPreference.matches || supportsScrollTimeline || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -5% 0px' }
    );

    observer.observe(element);
    setIsArmed(true);

    return () => observer.disconnect();
  }, [scrollLinked]);

  return (
    <div
      ref={elementRef}
      style={{ transitionDelay: `${delay}ms` }}
      className={`sf-scroll-reveal ${scrollLinked ? 'sf-scroll-linked' : ''} ${isArmed && !isVisible ? 'sf-scroll-reveal-pending' : ''} ${isVisible ? 'sf-scroll-reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
