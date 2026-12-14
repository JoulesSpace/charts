'use client';
import { useTheme } from 'fumadocs-ui/provider/base';
import { RootProvider } from 'fumadocs-ui/provider/next';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { type ReactNode, useEffect } from 'react';
import { Toaster } from 'sonner';
import { ChartMessagesProvider } from '@/components/charts/chart-messages';
import { TimelinePlayerLabelsProvider } from '@/components/charts/timeline-player';
import { ChartColorsStyle } from '@/components/theme-colors';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  type Language,
  languageNames,
  languages,
  setLanguage,
  toggleLanguage,
  useLanguage,
} from '@/lib/i18n';
import { uiTranslations } from '@/lib/translations';
import { germanTimelinePlayerLabels } from '@/lib/chart-labels-german';

const locales = languages.map((locale) => ({ locale, name: languageNames[locale] }));

function isShortcut(event: KeyboardEvent, key: string) {
  return event.ctrlKey && event.shiftKey && !event.altKey && event.key.toLowerCase() === key;
}

/** The toasts follow the theme of the site, not only the one of the system. */
function Toasts() {
  const { resolvedTheme } = useTheme();

  return <Toaster theme={resolvedTheme === 'dark' ? 'dark' : 'light'} />;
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
      {/* the data table keeps its sorting, filters and page in the URL */}
      <NuqsAdapter>
        {/* every chart on the site speaks the language of the page: explanations, insight labels, screen-reader texts,
            the buttons of the timeline players */}
        <ChartMessagesProvider locale={language === 'de' ? 'de' : 'en'}>
          <TimelinePlayerLabelsProvider labels={language === 'de' ? germanTimelinePlayerLabels : undefined}>
            <TooltipProvider>{children}</TooltipProvider>
          </TimelinePlayerLabelsProvider>
        </ChartMessagesProvider>
      </NuqsAdapter>
      {/* messages of the data grid (copied, pasted, ...) */}
      <Toasts />
      {/* chart colors picked on the theming page */}
      <ChartColorsStyle />
    </RootProvider>
  );
}
