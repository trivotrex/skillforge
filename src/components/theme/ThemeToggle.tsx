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

  const handleToggle = () => {
    const viewTransition = !reduced
      ? (document as ViewTransitionDocument).startViewTransition
      : undefined;

    if (viewTransition) {
      viewTransition.call(document, () => {
        flushSync(() => toggleTheme());
      });
      return;
    }

    toggleTheme();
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
          ? `flex flex-col items-center gap-1 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] ${className}`
          : `relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sf-action)] ${className}`
      }
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {variant === 'mobile' && <span>Theme</span>}
    </button>
  );
}
