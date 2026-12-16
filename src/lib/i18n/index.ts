import type { Dictionary, Locale } from './types';
import { en } from './dictionaries/en';
import { id } from './dictionaries/id';

export type { Dictionary, Locale };

export const dictionaries: Record<Locale, Dictionary> = { en, id };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? en;
}
