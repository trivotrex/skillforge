'use client';

import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { runAnimatedThemeToggle } from './themeTransition';

interface ThemeToggleProps {
  variant?: 'navbar' | 'mobile';
  className?: string;
}

export function ThemeToggle({ variant = 'navbar', className = '' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const { explicitReduced } = useMotionPreference();
  const nextTheme = theme === 'light' ? 'dark' : 'light';
  const Icon = theme === 'light' ? Moon : Sun;
  const [isAnimating, setIsAnimating] = React.useState(false);

  const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!explicitReduced) {
      setIsAnimating(true);
      window.setTimeout(() => setIsAnimating(false), 650);
    }
    runAnimatedThemeToggle({
      event,
      currentTheme: theme,
      toggleTheme,
      reduced: explicitReduced,
    });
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
          : `relative inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg border border-sf-border bg-sf-surface text-sf-muted transition-colors hover:border-sf-border-strong hover:bg-sf-raised hover:text-sf-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent ${className}`
      }
    >
      <span
        className={`relative inline-flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isAnimating ? 'rotate-90' : ''
        }`}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      {variant === 'mobile' && <span>Theme</span>}
    </button>
  );
}
