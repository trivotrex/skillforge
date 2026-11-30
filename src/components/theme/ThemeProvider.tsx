'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextValue {
  theme: Theme;
  resolvedTheme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const STORAGE_KEY = 'skillforge_theme';
const ThemeContext = createContext<ThemeContextValue | null>(null);

function syncFaviconForTheme(theme: Theme) {
  if (typeof document === 'undefined') return;
  const href = theme === 'dark' ? '/icon-dark.svg?v=4' : '/icon-light.svg?v=4';
  const existing = document.head.querySelectorAll<HTMLLinkElement>(
    'link[rel="icon"], link[rel="shortcut icon"]'
  );
  existing.forEach((node) => {
    if (node.dataset.sfFavicon === 'true') return;
    if (node.type === 'image/svg+xml' || node.getAttribute('href')?.includes('icon')) {
      node.removeAttribute('media');
      node.href = href;
      node.type = 'image/svg+xml';
    }
  });
  let dynamicLink = document.head.querySelector<HTMLLinkElement>('link[data-sf-favicon="true"]');
  if (!dynamicLink) {
    dynamicLink = document.createElement('link');
    dynamicLink.rel = 'icon';
    dynamicLink.type = 'image/svg+xml';
    dynamicLink.dataset.sfFavicon = 'true';
    document.head.appendChild(dynamicLink);
  }
  dynamicLink.href = href;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return context;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('light');

  useEffect(() => {
    const fromDom = document.documentElement.dataset.theme;
    const stored = window.localStorage.getItem(STORAGE_KEY);
    const next: Theme =
      fromDom === 'dark' || stored === 'dark' ? 'dark' : 'light';
    setThemeState(next);
    document.documentElement.dataset.theme = next;
    syncFaviconForTheme(next);
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    document.documentElement.dataset.theme = next;
    syncFaviconForTheme(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable in private windows.
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  }, [setTheme, theme]);

  const value = useMemo(
    () => ({ theme, resolvedTheme: theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
