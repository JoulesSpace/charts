'use client';

import { Button } from '@/components/ui/button';
import { toggleLanguage, useL, useLanguage } from '@/lib/i18n';

/** Switches the language. The start value is the browser language. Shortcut: Ctrl+Shift+L. */
export function LanguageSwitcher() {
  const l = useL();
  const language = useLanguage();
  const label = l({ en: 'Switch language (Ctrl+Shift+L)', de: 'Sprache wechseln (Strg+Umschalt+L)' });

  return (
    <Button variant="ghost" size="icon-sm" title={label} onClick={toggleLanguage}>
      <span aria-hidden="true" className="text-xs font-semibold uppercase">
        {language}
      </span>
      <span className="sr-only">{label}</span>
    </Button>
  );
}
