'use client';

import React, { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function FloatingScrollAction() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const shouldShow = window.scrollY > 560;
      setIsVisible((current) => current === shouldShow ? current : shouldShow);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };

  if (!isVisible) return null;

  return (
    <aside aria-label="Page controls" className="fixed bottom-5 right-5 z-40">
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Scroll to top"
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-sf-border bg-sf-surface text-slate-300 shadow-lg shadow-black/20 transition-colors hover:border-sf-border-strong hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sf-accent"
      >
        <ArrowUp className="h-5 w-5" aria-hidden="true" />
      </button>
    </aside>
  );
}
