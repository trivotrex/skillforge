'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { glideToId, glideToTop, glideToY } from '@/lib/motion';
import { useLanguage } from '@/context/LanguageContext';

/**
 * Scroll progress indicator and non-occluding Back-to-Top control.
 * Hides the floating button automatically when the footer enters view so it
 * never overlaps footer links.
 */
export function ScrollNavigationHUD() {
  const { reduced } = useMotionPreference();
  const { isId } = useLanguage();
  const progressRef = useRef<HTMLDivElement>(null);
  const [showTop, setShowTop] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const scrollY = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0, scrollY / max))})`;
      }
      const nextShow = scrollY > 600;
      setShowTop((prev) => (prev === nextShow ? prev : nextShow));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const footer = document.getElementById('site-footer');
    if (!footer) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setFooterVisible(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  // Global anchor glides and Home/End keys, respecting the explicit toggle.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const id = href.slice(1);
      if (!document.getElementById(id)) return;
      event.preventDefault();
      glideToId(id, { reduced, offset: 72 });
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.isContentEditable || (target && /^(INPUT|TEXTAREA|SELECT|BUTTON|A|OPTION)$/.test(target.tagName))) {
        return;
      }
      if (event.key === 'Home') {
        event.preventDefault();
        glideToTop({ reduced });
      } else if (event.key === 'End') {
        event.preventDefault();
        glideToY(document.documentElement.scrollHeight, { reduced });
      }
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [reduced]);

  const visible = showTop && !footerVisible;

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 bg-transparent">
        <div ref={progressRef} className="h-full origin-left bg-sf-action" style={{ transform: 'scaleX(0)' }} />
      </div>

      <button
        type="button"
        onClick={() => glideToTop({ reduced })}
        aria-label={isId ? 'Kembali ke atas' : 'Back to top'}
        tabIndex={visible ? 0 : -1}
        className={`fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-5 z-30 hidden h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-[opacity,transform,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] active:scale-[0.97] md:inline-flex ${
          visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0'
        }`}
      >
        <ArrowUp className="h-4 w-4" aria-hidden="true" />
      </button>
    </>
  );
}
