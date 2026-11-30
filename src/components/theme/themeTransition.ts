'use client';

import type React from 'react';
import { flushSync } from 'react-dom';

type ViewTransitionLike = {
  ready: Promise<void>;
  finished: Promise<void>;
};

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => ViewTransitionLike;
};

interface AnimatedThemeToggleOptions {
  event?: React.MouseEvent<HTMLElement>;
  currentTheme: 'light' | 'dark';
  toggleTheme: () => void;
  reduced?: boolean;
}

const ECLIPSE_DURATION_MS = 650;
const ECLIPSE_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

function getOriginPoint(event?: React.MouseEvent<HTMLElement>): { x: number; y: number } {
  if (event && (event.clientX > 0 || event.clientY > 0)) {
    return { x: event.clientX, y: event.clientY };
  }
  const rect = event?.currentTarget?.getBoundingClientRect();
  if (rect && rect.width > 0 && rect.height > 0) {
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

function spawnShockwave(x: number, y: number, radius: number, nextTheme: 'light' | 'dark') {
  const ring = document.createElement('div');
  const borderColor =
    nextTheme === 'dark' ? 'rgba(255, 94, 58, 0.72)' : 'rgba(217, 72, 38, 0.65)';
  const glowColor =
    nextTheme === 'dark' ? 'rgba(255, 94, 58, 0.28)' : 'rgba(217, 72, 38, 0.22)';

  Object.assign(ring.style, {
    position: 'fixed',
    left: `${x}px`,
    top: `${y}px`,
    width: '0px',
    height: '0px',
    borderRadius: '9999px',
    border: `2px solid ${borderColor}`,
    boxShadow: `0 0 24px ${glowColor}, inset 0 0 16px ${glowColor}`,
    transform: 'translate(-50%, -50%)',
    zIndex: '260',
    pointerEvents: 'none',
  });
  document.body.appendChild(ring);

  const animation = ring.animate(
    [
      { width: '0px', height: '0px', opacity: 0.92 },
      { width: `${radius * 2}px`, height: `${radius * 2}px`, opacity: 0 },
    ],
    { duration: ECLIPSE_DURATION_MS, easing: ECLIPSE_EASING }
  );
  animation.finished.finally(() => ring.remove()).catch(() => ring.remove());
}

function runFallbackCircularWipe(
  x: number,
  y: number,
  radius: number,
  nextTheme: 'light' | 'dark',
  toggleTheme: () => void
) {
  const veil = document.createElement('div');
  Object.assign(veil.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '250',
    pointerEvents: 'none',
    backgroundColor: nextTheme === 'dark' ? '#161513' : '#f7f4ee',
    clipPath: `circle(0px at ${x}px ${y}px)`,
  });
  document.body.appendChild(veil);

  spawnShockwave(x, y, radius, nextTheme);

  const expand = veil.animate(
    [
      { clipPath: `circle(0px at ${x}px ${y}px)`, opacity: 0.96 },
      { clipPath: `circle(${radius}px at ${x}px ${y}px)`, opacity: 0.96 },
    ],
    { duration: 420, easing: ECLIPSE_EASING, fill: 'forwards' }
  );

  expand.finished
    .then(() => {
      flushSync(() => toggleTheme());
      const fade = veil.animate([{ opacity: 0.96 }, { opacity: 0 }], {
        duration: 240,
        easing: 'ease-out',
        fill: 'forwards',
      });
      return fade.finished;
    })
    .finally(() => veil.remove())
    .catch(() => veil.remove());
}

/**
 * Triggers the circular Forge Eclipse theme reveal from the pointer/tap origin.
 * Works across both desktop and mobile viewports, using View Transitions API
 * when supported and a radial clip-path wipe fallback otherwise.
 */
export function runAnimatedThemeToggle({
  event,
  currentTheme,
  toggleTheme,
  reduced = false,
}: AnimatedThemeToggleOptions) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    toggleTheme();
    return;
  }

  if (reduced) {
    toggleTheme();
    return;
  }

  const nextTheme: 'light' | 'dark' = currentTheme === 'light' ? 'dark' : 'light';
  const { x, y } = getOriginPoint(event);
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const root = document.documentElement;
  root.style.setProperty('--eclipse-x', `${x}px`);
  root.style.setProperty('--eclipse-y', `${y}px`);
  root.style.setProperty('--eclipse-radius', `${radius}px`);

  const startViewTransition = (document as ViewTransitionDocument).startViewTransition;
  if (typeof startViewTransition === 'function') {
    try {
      const transition = startViewTransition.call(document, () => {
        flushSync(() => toggleTheme());
      });
      spawnShockwave(x, y, radius, nextTheme);
      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${radius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: ECLIPSE_DURATION_MS,
              easing: ECLIPSE_EASING,
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {
          // Theme has already toggled cleanly inside the callback.
        });
      return;
    } catch {
      // Fall through to radial wipe fallback if startViewTransition rejects.
    }
  }

  runFallbackCircularWipe(x, y, radius, nextTheme, toggleTheme);
}
