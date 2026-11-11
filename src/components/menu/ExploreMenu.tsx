'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Sparkles, X } from 'lucide-react';
import CircularCarousel from '@/components/CircularCarousel';
import BranchedMenu, { type BranchedMenuItem } from '@/components/ui/BranchedMenu';
import { useAuth } from '@/context/AuthContext';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { useTheme } from '@/components/theme/ThemeProvider';
import { EXPLORE_MENU } from './menuItems';

const GROUPS = [
  {
    label: 'Discover',
    hrefs: ['/opportunities', '/talent', '/#featured-roles', '/#how-it-works'],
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
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [activeMenuIndex, setActiveMenuIndex] = useState(0);
  const [focusTarget, setFocusTarget] = useState({ index: 0, nonce: 0 });

  const items = useMemo(
    () =>
      EXPLORE_MENU.filter((item) => !item.signedInOnly || user).map((item) => ({
        ...item,
        src: isDark && item.srcDark ? item.srcDark : item.src,
      })),
    [isDark, user]
  );

  const focusItem = (index: number) => {
    if (index < 0) return;
    setActiveMenuIndex(index);
    setFocusTarget((current) => ({ index, nonce: current.nonce + 1 }));
  };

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
            ? 'flex flex-col items-center gap-1 text-xs font-bold text-sf-action transition-colors hover:text-sf-action-hover'
            : 'inline-flex items-center gap-1.5 rounded-xl bg-sf-action px-3.5 py-2 text-xs font-bold text-[#1b1208] shadow-[0_10px_24px_-16px_rgba(31,42,36,0.45)] ring-1 ring-black/5 transition-[transform,filter,box-shadow] duration-200 hover:bg-sf-action-hover active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent'
        }
      >
        {variant === 'mobile' ? (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sf-action text-white shadow-sm">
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
            className={`sf-explore-backdrop fixed inset-0 z-[80] overflow-y-auto bg-sf-canvas/95 backdrop-blur-md ${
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
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-sf-action">
                Explore SkillForge
              </p>
              <p className="mt-1 max-w-xs text-xs text-sf-quiet">
                Pick a numbered item to focus the ring, then click the centered card to open it.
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
              className="absolute right-5 top-5 z-10 rounded-full border border-sf-border bg-sf-surface p-2.5 text-sf-foreground shadow-sm transition-colors hover:border-sf-border-strong hover:bg-sf-inset sm:right-8 sm:top-7"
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
                  color={isDark ? '#e8eaf4' : '#1f2a24'}
                  accentColor={isDark ? '#818cf8' : '#4f46e5'}
                  lineColor={isDark ? 'rgba(156,163,194,0.22)' : '#d6d0c4'}
                  onSelect={(value, item) => {
                    const href = item.value ?? value;
                    const index = items.findIndex((candidate) => candidate.href === href);
                    focusItem(index);
                  }}
                />
              </div>

              <div
                data-explore-panel
                className="relative order-1 h-[min(50vh,400px)] w-full max-w-4xl text-sf-foreground lg:order-2 lg:h-[min(58vh,500px)]"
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
                    autoplay="off"
                    speed={7}
                    cardWidth={210}
                    aspectRatio={1}
                    gap={54}
                    tilt={-10}
                    momentum={0.4}
                    stretch={reduced ? 0 : 0.5}
                    parallax={reduced ? 0 : 0.25}
                    innerShade={1}
                    cornerRadius={20}
                    depthFade={0.35}
                    fadeColor={isDark ? '#0B0C14' : '#EAE6DF'}
                    captions
                    pauseOnHover
                    ariaLabel="Explore SkillForge menu"
                    focusTarget={focusTarget.index}
                    focusNonce={focusTarget.nonce}
                    onChange={(index: number) => setActiveMenuIndex(index)}
                    onItemClick={(_item: unknown, index: number) => {
                      const target = items[index];
                      if (!target) return;
                      if (index === activeMenuIndex) {
                        navigate(target.href);
                      } else {
                        focusItem(index);
                      }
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
