'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Sparkles, X } from 'lucide-react';
import CircularCarousel from '@/components/CircularCarousel';
import BranchedMenu, { type BranchedMenuItem } from '@/components/ui/BranchedMenu';
import { useAuth } from '@/context/AuthContext';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { EXPLORE_MENU } from './menuItems';

const GROUPS = [
  {
    label: 'Discover',
    hrefs: [
      '/opportunities',
      '/talent',
      '/#match-quiz',
      '/#campus-carousel',
      '/#featured-roles',
      '/#how-it-works',
    ],
  },
  {
    label: 'Build',
    hrefs: ['/projects/create', '/dashboard', '/messages', '/settings'],
  },
  {
    label: 'Support',
    hrefs: ['/help'],
  },
];

export function ExploreMenuButton({ variant = 'navbar' }: { variant?: 'navbar' | 'mobile' }) {
  const { user } = useAuth();
  const { reduced } = useMotionPreference();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const items = EXPLORE_MENU.filter((item) => !item.signedInOnly || user);

  const menuSections = useMemo<BranchedMenuItem[]>(() => {
    const flat = GROUPS.flatMap((group) =>
      group.hrefs.flatMap((href) => {
        const item = items.find((candidate) => candidate.href === href);
        return item ? [{ group: group.label, item }] : [];
      })
    );

    return GROUPS.map((group) => ({
      label: group.label,
      children: flat
        .map((entry, index) => ({ entry, index }))
        .filter(({ entry }) => entry.group === group.label)
        .map(({ entry, index }) => ({
          value: entry.item.href,
          label: `${index + 1}. ${entry.item.label}`,
          icon: (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={entry.item.src} alt="" className="h-4 w-4 rounded-[4px]" />
          ),
        })),
    })).filter((section) => (section.children?.length ?? 0) > 0);
  }, [items]);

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

  const navigate = (href: string) => {
    setOpen(false);
    router.push(href);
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
            ? 'flex flex-col items-center gap-1 text-xs font-bold text-sky-300 transition-colors hover:text-white'
            : 'inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-sky-900/40 ring-1 ring-white/20 transition-[transform,filter,box-shadow] duration-200 hover:brightness-110 hover:shadow-sky-700/50 active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent'
        }
      >
        {variant === 'mobile' ? (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-900/40">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
        ) : (
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        )}
        <span>Explore</span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Explore SkillForge menu"
            className={`fixed inset-0 z-[80] overflow-y-auto bg-[#030712]/80 backdrop-blur-2xl ${
              reduced ? '' : 'animate-fadeIn'
            }`}
            data-lenis-prevent
            onClick={(event) => {
              if (!(event.target as HTMLElement).closest('[data-explore-panel]')) {
                setOpen(false);
              }
            }}
          >
            <div className="pointer-events-none absolute left-5 top-5 z-10 sm:left-8 sm:top-7">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-sky-300">
                Explore SkillForge
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-400">
                Spin the ring or pick a numbered item. Click the blurred space to close.
              </p>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setOpen(false);
              }}
              aria-label="Close explore menu"
              className="absolute right-5 top-5 z-10 rounded-full border border-white/15 bg-slate-950/60 p-2.5 text-slate-300 backdrop-blur-md transition-colors hover:border-white/30 hover:text-white sm:right-8 sm:top-7"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col items-center justify-center gap-8 px-4 pb-14 pt-24 sm:px-8 lg:flex-row lg:items-center lg:gap-12 lg:pt-20">
              <div
                data-explore-panel
                className="order-2 w-full max-w-sm lg:order-1 lg:w-[310px] lg:shrink-0"
                onClick={(event) => event.stopPropagation()}
              >
                <BranchedMenu
                  items={menuSections}
                  defaultOpen={[0, 1, 2]}
                  defaultActive={items[0]?.href ?? ''}
                  width={310}
                  rowHeight={36}
                  indent={44}
                  fontSize={13}
                  color="#e2e8f0"
                  accentColor="#38bdf8"
                  lineColor="#334155"
                  onSelect={(value, item) => {
                    const target = items.find(
                      (candidate) => candidate.href === (item.value ?? value)
                    );
                    navigate(target?.href ?? value);
                  }}
                />
              </div>

              <div
                data-explore-panel
                className="relative order-1 h-[min(50vh,400px)] w-full max-w-4xl lg:order-2 lg:h-[min(58vh,500px)]"
                onClick={(event) => event.stopPropagation()}
              >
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
                    fadeColor="#030712"
                    captions
                    pauseOnHover
                    ariaLabel="Explore SkillForge menu"
                    onItemClick={(_item: unknown, index: number) => {
                      const target = items[index];
                      if (target) navigate(target.href);
                    }}
                  />
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
