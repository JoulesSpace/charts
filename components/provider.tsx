'use client';
import { RootProvider } from 'fumadocs-ui/provider/next';
import { type ReactNode, useEffect } from 'react';
import {
  type Language,
  languageNames,
  languages,
  setLanguage,
  toggleLanguage,
  useLanguage,
} from '@/lib/i18n';
import { uiTranslations } from '@/lib/translations';

const locales = languages.map((locale) => ({ locale, name: languageNames[locale] }));

function isShortcut(event: KeyboardEvent, key: string) {
  return event.ctrlKey && event.shiftKey && !event.altKey && event.key.toLowerCase() === key;
}

export function Provider({ children }: { children: ReactNode }) {
  const language = useLanguage();

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Ctrl+Shift+L switches the language
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!isShortcut(event, 'l')) return;
      event.preventDefault();
      toggleLanguage();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <RootProvider
      // search is the command menu in the site header
      search={{ enabled: false }}
      // Ctrl+Shift+D switches between light and dark
      theme={{ hotKey: (event) => isShortcut(event, 'd') }}
      i18n={{
        locale: language,
        locales,
        translations: uiTranslations[language],
        onLocaleChange: (value) => setLanguage(value as Language),
      }}
    >
      {children}
    </RootProvider>
  );
}
