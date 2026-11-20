'use client';

import React from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { useMotionPreference } from '@/components/motion/MotionProvider';

interface ThemeToggleProps {
  variant?: 'navbar' | 'mobile';
  className?: string;
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

export function ThemeToggle({ variant = 'navbar', className = '' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const { reduced } = useMotionPreference();
  const nextTheme = theme === 'light' ? 'dark' : 'light';
  const Icon = theme === 'light' ? Moon : Sun;
  const [isAnimating, setIsAnimating] = React.useState(false);

  const spawnShockwave = (x: number, y: number, radius: number) => {
    if (reduced) return;
    const ring = document.createElement('div');
    Object.assign(ring.style, {
      position: 'fixed',
      left: `${x}px`,
      top: `${y}px`,
      width: '0px',
      height: '0px',
      borderRadius: '9999px',
      border: '2px solid rgba(255,94,58,0.7)',
      boxShadow: '0 0 28px rgba(99,102,241,0.5), inset 0 0 18px rgba(255,94,58,0.28)',
      transform: 'translate(-50%, -50%)',
      zIndex: '210',
      pointerEvents: 'none',
    });
    document.body.appendChild(ring);
    const animation = ring.animate(
      [
        { width: '0px', height: '0px', opacity: 0.9 },
        { width: `${radius * 2}px`, height: `${radius * 2}px`, opacity: 0 },
      ],
      { duration: 650, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
    animation.finished.finally(() => ring.remove()).catch(() => ring.remove());
  };

  const fallbackPortal = (x: number, y: number) => {
    const overlay = document.createElement('div');
    Object.assign(overlay.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '200',
      pointerEvents: 'none',
      background: `radial-gradient(circle at ${x}px ${y}px, rgba(99,102,241,0.3), rgba(255,94,58,0.12) 36%, transparent 64%)`,
      opacity: '0',
    });
    document.body.appendChild(overlay);
    const animation = overlay.animate(
      [
        { opacity: 0 },
        { opacity: 1, offset: 0.35 },
        { opacity: 0 },
      ],
      { duration: 650, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
    window.setTimeout(() => toggleTheme(), 160);
    animation.finished.finally(() => overlay.remove()).catch(() => overlay.remove());
  };

  const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    const x = event.clientX;
    const y = event.clientY;

    if (reduced) {
      toggleTheme();
      return;
    }

    setIsAnimating(true);
    window.setTimeout(() => setIsAnimating(false), 650);

    const root = document.documentElement;
    root.style.setProperty('--eclipse-x', `${x}px`);
    root.style.setProperty('--eclipse-y', `${y}px`);
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    root.style.setProperty('--eclipse-radius', `${radius}px`);

    const viewTransition = (document as ViewTransitionDocument).startViewTransition;
    if (viewTransition) {
      viewTransition.call(document, () => {
        flushSync(() => toggleTheme());
      });
      spawnShockwave(x, y, radius);
    } else {
      fallbackPortal(x, y);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={`Switch to ${nextTheme} mode`}
      aria-pressed={theme === 'dark'}
      title={`Switch to ${nextTheme} mode`}
      className={
        variant === 'mobile'
          ? `flex flex-col items-center gap-1 text-xs font-medium text-sf-muted transition-colors hover:text-sf-foreground ${className}`
          : `relative inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border border-sf-border bg-sf-surface text-sf-muted transition-colors hover:border-sf-border-strong hover:bg-sf-raised hover:text-sf-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent ${className}`
      }
    >
      <span
        className={`relative inline-flex items-center justify-center transition-transform duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isAnimating ? 'rotate-[360deg] scale-110' : ''
        }`}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
        {theme === 'dark' && (
          <span className="sf-theme-orbit pointer-events-none absolute inset-0" aria-hidden="true">
            <span className="sf-theme-star left-1/2 top-[-3px]" />
            <span className="sf-theme-star right-[-3px] top-1/2" />
            <span className="sf-theme-star bottom-[-2px] left-[3px]" />
          </span>
        )}
      </span>
      {variant === 'mobile' && <span>Theme</span>}
    </button>
  );
}
