'use client';

import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeProvider';

interface ThemeToggleProps {
  variant?: 'navbar' | 'mobile';
  className?: string;
}

export function ThemeToggle({ variant = 'navbar', className = '' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === 'light' ? 'dark' : 'light';
  const Icon = theme === 'light' ? Moon : Sun;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} mode`}
      aria-pressed={theme === 'dark'}
      title={`Switch to ${nextTheme} mode`}
      className={
        variant === 'mobile'
          ? `flex flex-col items-center gap-1 text-xs font-medium text-sf-muted transition-colors hover:text-sf-foreground ${className}`
          : `inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sf-border bg-sf-surface text-sf-muted transition-colors hover:border-sf-border-strong hover:bg-sf-inset hover:text-sf-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent ${className}`
      }
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {variant === 'mobile' && <span>Theme</span>}
    </button>
  );
}
