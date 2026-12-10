'use client';

import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { runAnimatedThemeToggle } from './themeTransition';
import { useLanguage } from '@/context/LanguageContext';

interface ThemeToggleProps {
  variant?: 'navbar' | 'mobile';
  className?: string;
}

export function ThemeToggle({ variant = 'navbar', className = '' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const { explicitReduced } = useMotionPreference();
  const { isId } = useLanguage();
  const nextTheme = theme === 'light' ? 'dark' : 'light';
  const modeLabel = isId
    ? `Ubah ke mode ${nextTheme === 'dark' ? 'gelap' : 'terang'}`
    : `Switch to ${nextTheme} mode`;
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
      aria-label={modeLabel}
      aria-pressed={theme === 'dark'}
      title={modeLabel}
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
      {variant === 'mobile' && <span>{isId ? 'Tema' : 'Theme'}</span>}
    </button>
  );
}
