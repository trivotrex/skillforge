'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type AppLanguage = 'en' | 'id';

interface LanguageContextValue {
  language: AppLanguage;
  isId: boolean;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  tr: (en: string, id: string) => string;
}

const STORAGE_KEY = 'skillforge_language';

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  isId: false,
  setLanguage: () => undefined,
  toggleLanguage: () => undefined,
  tr: (en) => en,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>('en');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'id') {
        setLanguageState(saved);
        document.documentElement.lang = saved;
      } else {
        document.documentElement.lang = 'en';
      }
    } catch {
      // Ignore storage errors
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      const next = event.newValue === 'id' ? 'id' : 'en';
      setLanguageState(next);
      try {
        document.documentElement.lang = next;
      } catch {
        // Ignore DOM errors
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    try {
      document.documentElement.lang = language;
    } catch {
      // Ignore DOM errors
    }
  }, [language]);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
      document.documentElement.lang = lang;
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'en' ? 'id' : 'en');
  }, [language, setLanguage]);

  const tr = useCallback(
    (en: string, id: string) => (language === 'id' ? id : en),
    [language]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      isId: language === 'id',
      setLanguage,
      toggleLanguage,
      tr,
    }),
    [language, setLanguage, toggleLanguage, tr]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
