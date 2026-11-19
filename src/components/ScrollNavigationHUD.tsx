'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowUp } from 'lucide-react';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { glideToId, glideToTop, glideToY } from '@/lib/motion';

const SECTIONS = [
  { id: 'hero', label: 'Hero' },
  { id: 'featured-roles', label: 'Featured' },
  { id: 'opportunities-board', label: 'Opportunities' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'site-footer', label: 'Footer' },
];

/**
 * Fixed scroll architecture: a 2px top progress line, a desktop section dot
 * rail, and a back-to-top pill. All jumps glide with the shared ease-out curve
 * and fall back to instant jumps when reduced motion is active.
 */
export function ScrollNavigationHUD() {
  const pathname = usePathname();
  const isLanding = pathname === '/';
  const { reduced } = useMotionPreference();
  const progressRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState('hero');
  const [showTop, setShowTop] = useState(false);
  const [availableSections, setAvailableSections] = useState<typeof SECTIONS>([]);

  useEffect(() => {
    if (!isLanding) {
      setAvailableSections([]);
      return;
    }
    const syncSections = () => {
      setAvailableSections(
        SECTIONS.filter((section) => Boolean(document.getElementById(section.id)))
      );
    };
    syncSections();
    const timer = window.setTimeout(syncSections, 350);
    return () => window.clearTimeout(timer);
  }, [isLanding]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const scrollY = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0, scrollY / max))})`;
      }
      setShowTop(scrollY > 600);

      let current = SECTIONS[0].id;
      let bestTop = -Infinity;
      for (const section of SECTIONS) {
        const element = document.getElementById(section.id);
        if (!element) continue;
        const top = element.getBoundingClientRect().top + scrollY;
        if (top <= scrollY + 220 && top > bestTop) {
          bestTop = top;
          current = section.id;
        }
      }
      setActiveId((previous) => (previous === current ? previous : current));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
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
      glideToId(id, { reduced, offset: 84 });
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

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 bg-transparent">
        <div ref={progressRef} className="h-full origin-left bg-sf-action" style={{ transform: 'scaleX(0)' }} />
      </div>

      {isLanding && availableSections.length > 0 && (
        <nav aria-label="Section navigation" className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 xl:block">
          <ul className="space-y-2">
            {availableSections.map((section) => {
              const isActive = activeId === section.id;
              return (
                <li key={section.id}>
                  <button
                    type="button"
                    onClick={() => glideToId(section.id, { reduced, offset: 84 })}
                    aria-label={`Scroll to ${section.label}`}
                    aria-current={isActive ? 'true' : undefined}
                    className="group flex w-full items-center justify-end gap-2"
                  >
                    <span
                      className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-[opacity,background-color,color] duration-300 ${
                        isActive
                          ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] opacity-100 backdrop-blur-md'
                          : 'border-transparent text-[var(--text-muted)] opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {section.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`h-2 rounded-full transition-[width,background-color] duration-300 ${
                        isActive ? 'w-6 bg-sf-action' : 'w-2 bg-sf-border-strong group-hover:bg-sf-muted'
                      }`}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      <button
        type="button"
        onClick={() => glideToTop({ reduced })}
        aria-label="Back to top"
        className={`fixed bottom-5 right-5 z-40 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-glass)] text-[var(--text-secondary)] shadow-lg shadow-black/20 backdrop-blur-xl transition-[opacity,transform,background-color,color] duration-300 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] active:scale-[0.97] ${
          showTop ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
        }`}
      >
        <ArrowUp className="h-5 w-5" aria-hidden="true" />
      </button>
    </>
  );
}
