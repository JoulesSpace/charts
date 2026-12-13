'use client';

import { Fragment } from 'react';
import { useL } from '@/lib/i18n';
import { basePath, githubUrl } from '@/lib/shared';

const linkClass = 'font-medium underline underline-offset-4';

/** The people behind the project, with their GitHub pictures (kept in `public/`). */
const people = [
  { name: 'Joules', picture: '/joulesspace.jpg' },
  { name: 'Finn', picture: '/finnmglas.png' },
];

/** A link that opens in a new tab. */
function External({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={linkClass}>
      {children}
    </a>
  );
}

export function SiteFooter() {
  const l = useL();
  const and = l({ en: ' and ', de: ' und ' });

  return (
    <footer>
      <div className="container-wrapper">
        <p className="flex min-h-(--footer-height) items-center justify-center py-4 text-center text-xs leading-loose text-muted-foreground sm:text-sm">
          <span>
            {l({ en: 'Built with ', de: 'Gebaut mit ' })}
            <External href="https://ui.shadcn.com">shadcn/ui</External>
            {and}
            <External href="https://recharts.org">Recharts</External>
            {l({ en: ' by ', de: ' von ' })}
            {people.map((person, index) => (
              <Fragment key={person.name}>
                {index > 0 ? ' & ' : null}
                <span className="font-medium whitespace-nowrap">
                  {/* a plain img: the site is a static export; the files are 128px for sharp display at 20px */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`${basePath}${person.picture}`}
                    alt=""
                    width={20}
                    height={20}
                    className="mr-1 inline-block size-5 rounded-full border border-foreground/70 align-text-bottom"
                  />
                  {person.name}
                </span>
              </Fragment>
            ))}
            {'. '}
            {l({ en: 'MIT license, on ', de: 'MIT-Lizenz, auf ' })}
            <External href={githubUrl}>GitHub</External>.
          </span>
        </p>
      </div>
    </footer>
  );
}
