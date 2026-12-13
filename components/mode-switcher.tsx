'use client';

import { useTheme } from 'fumadocs-ui/provider/base';
import { ThemeIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useL } from '@/lib/i18n';

/** Switches between light and dark. The start value is the system theme. Shortcut: Ctrl+Shift+D. */
export function ModeSwitcher() {
  const l = useL();
  const { resolvedTheme, setTheme } = useTheme();
  const label = l({ en: 'Toggle theme (Ctrl+Shift+D)', de: 'Design wechseln (Strg+Umschalt+D)' });

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      title={label}
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
    >
      <ThemeIcon className="size-4.5" />
      <span className="sr-only">{label}</span>
    </Button>
  );
}
