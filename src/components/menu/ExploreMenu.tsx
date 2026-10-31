'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import CircularCarousel from '@/components/CircularCarousel';
import { useAuth } from '@/context/AuthContext';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { EXPLORE_MENU } from './menuItems';

export function ExploreMenuButton({ variant = 'navbar' }: { variant?: 'navbar' | 'mobile' }) {
  const { user } = useAuth();
  const { reduced } = useMotionPreference();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);

  const items = EXPLORE_MENU.filter((item) => !item.signedInOnly || user);
  const activeItem = items[Math.min(active, Math.max(0, items.length - 1))] ?? items[0];

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) setActive(0);
  }, [open]);

  useEffect(() => {
    if (active >= items.length) setActive(0);
  }, [active, items.length]);

  const openItem = (index: number) => {
    const target = items[index];
    if (!target) return;
    setOpen(false);
    router.push(target.href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Open the SkillForge explore menu"
        className={
          variant === 'mobile'
            ? 'flex flex-col items-center gap-1 text-xs font-medium text-slate-400 transition-colors hover:text-slate-200'
            : 'inline-flex items-center gap-1.5 rounded-xl border border-sf-border bg-sf-inset px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition-colors duration-200 hover:border-sky-700/60 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent'
        }
      >
        <Sparkles className={variant === 'mobile' ? 'h-4 w-4' : 'h-4 w-4 text-sky-300'} aria-hidden="true" />
        <span className={variant === 'mobile' ? '' : 'hidden sm:inline'}>Explore</span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`fixed inset-0 z-[80] flex items-center justify-center bg-[#030712]/85 p-3 backdrop-blur-xl sm:p-6 ${
              reduced ? '' : 'animate-fadeIn'
            }`}
            onClick={(event) => {
              if (event.target === event.currentTarget) setOpen(false);
            }}
          >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="explore-menu-title"
            className={`relative flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-sf-border bg-[#0a0f1d] text-white shadow-2xl ${
              reduced ? '' : 'animate-scaleUp'
            }`}
          >
            <div className="flex items-start justify-between gap-4 border-b border-sf-border px-5 py-4 sm:px-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sky-300">Menu</p>
                <h2 id="explore-menu-title" className="mt-1 text-lg font-extrabold sm:text-xl">
                  Explore SkillForge
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Spin the ring, drag it, or use the arrow keys. Click a card to open it.
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close explore menu"
                className="rounded-xl border border-sf-border bg-sf-inset p-2 text-slate-400 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="relative min-h-0 flex-1 px-2 py-2 sm:px-4">
              <div className="relative h-[min(52vh,420px)] sm:h-[min(54vh,480px)]">
                {items.length > 0 && (
                  <CircularCarousel
                    items={items.map((item) => ({
                      src: item.src,
                      alt: item.alt,
                      title: item.label,
                      subtitle: item.description,
                    }))}
                    preset="cylinder"
                    intro={reduced ? 'none' : 'rise'}
                    autoplay={reduced ? 'off' : 'drift'}
                    speed={7}
                    cardWidth={210}
                    aspectRatio={1}
                    gap={54}
                    tilt={-10}
                    momentum={0.4}
                    stretch={reduced ? 0 : 0.5}
                    parallax={reduced ? 0 : 0.25}
                    innerShade={0.36}
                    cornerRadius={20}
                    depthFade={0.55}
                    fadeColor="#0a0f1d"
                    captions
                    pauseOnHover
                    ariaLabel="Explore SkillForge menu"
                    onChange={setActive}
                    onItemClick={(_item: unknown, index: number) => openItem(index)}
                  />
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-sf-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white">{activeItem?.label}</p>
                <p className="truncate text-[11px] text-slate-400">{activeItem?.description}</p>
              </div>
              <button
                type="button"
                onClick={() => openItem(active)}
                className="sf-btn-primary shrink-0 text-xs"
              >
                Open {activeItem?.label}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
