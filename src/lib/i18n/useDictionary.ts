'use client';

import { useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { getDictionary } from './index';
import type { Dictionary } from './types';

export function useDictionary(): Dictionary {
  const { language } = useLanguage();
  return useMemo(() => getDictionary(language), [language]);
}
