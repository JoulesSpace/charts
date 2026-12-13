'use client';

import { useL } from '@/lib/i18n';
import { githubUrl } from '@/lib/shared';

const linkClass = 'font-medium underline underline-offset-4';

export function SiteFooter() {
  const l = useL();

  return (
    <footer>
      <div className="container-wrapper">
        <p className="flex min-h-(--footer-height) items-center justify-center py-4 text-center text-xs leading-loose text-muted-foreground sm:text-sm">
          <span>
            {l({ en: 'Built with ', de: 'Gebaut mit ' })}
            <a href="https://ui.shadcn.com" target="_blank" rel="noreferrer" className={linkClass}>
              shadcn/ui
            </a>
            {l({ en: ' and ', de: ' und ' })}
            <a href="https://recharts.org" target="_blank" rel="noreferrer" className={linkClass}>
              Recharts
            </a>
            {l({ en: '. The source code is available on ', de: '. Der Quellcode liegt auf ' })}
            <a href={githubUrl} target="_blank" rel="noreferrer" className={linkClass}>
              GitHub
            </a>
            .
          </span>
        </p>
      </div>
    </footer>
  );
}
