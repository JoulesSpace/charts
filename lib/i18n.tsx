'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { defaultLanguage, languages, type Language, type Translated } from './languages';

export { defaultLanguage, languageNames, languages, type Language, type Translated } from './languages';

const storageKey = 'language';
const listeners = new Set<() => void>();

function isLanguage(value: unknown): value is Language {
  return languages.includes(value as Language);
}

/** The first browser language we support, English when none matches. */
function detectLanguage(): Language {
  for (const tag of navigator.languages ?? [navigator.language]) {
    const code = tag.toLowerCase().split('-')[0];
    if (isLanguage(code)) return code;
  }
  return defaultLanguage;
}

function getLanguage(): Language {
  try {
    const stored = localStorage.getItem(storageKey);
    if (isLanguage(stored)) return stored;
  } catch {
    // storage can be blocked; fall back to the browser language
  }
  return detectLanguage();
}

export function setLanguage(language: Language) {
  try {
    localStorage.setItem(storageKey, language);
  } catch {
    // not persisted, still applied for this visit
  }
  document.documentElement.lang = language;
  listeners.forEach((listener) => listener());
}

export function toggleLanguage() {
  const current = getLanguage();
  setLanguage(languages[(languages.indexOf(current) + 1) % languages.length]);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/** The visitor's language: their choice, else the browser language, else English. */
export function useLanguage(): Language {
  // the static HTML is English; the visitor's language applies after hydration
  return useSyncExternalStore(subscribe, getLanguage, () => defaultLanguage);
}

/**
 * Translation hook.
 *
 * ```tsx
 * const l = useL();
 * return <h1>{l({ en: "Charts", de: "Diagramme" })}</h1>;
 * ```
 */
export function useL() {
  const language = useLanguage();
  return useCallback(<T,>(text: Translated<T>): T => text[language], [language]);
}

/** A translated text for places that cannot call the hook (server components). */
export function T(text: Translated) {
  return useL()(text);
}
