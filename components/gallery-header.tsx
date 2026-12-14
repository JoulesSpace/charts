'use client';

import Link from 'next/link';
import { useL } from '@/lib/i18n';
import { githubUrl } from '@/lib/shared';

/** Title and intro of the gallery page. */
export function GalleryHeader({ count }: { count: number }) {
  const l = useL();
  return (
    <header className="flex max-w-3xl flex-col gap-3">
      <h1 className="text-3xl font-semibold tracking-tight text-balance xl:text-4xl">{l({ en: 'Gallery', de: 'Galerie' })}</h1>
      <p className="text-base text-balance text-muted-foreground sm:text-lg">
        {l({
          en: `${count} charts on real data from NASA, NOAA, the UN, Eurostat and Our World in Data. Each one in the style it was made for, with its source on the chart. Copy the code, remix it with your own CSV, or download it for a slide or a post.`,
          de: `${count} Diagramme mit echten Daten von NASA, NOAA, den UN, Eurostat und Our World in Data. Jedes im Stil, für den es gemacht ist, mit der Quelle am Diagramm. Kopiere den Code, remixe es mit deiner eigenen CSV oder lade es für eine Folie oder einen Post herunter.`,
        })}
      </p>
      <p className="text-sm text-muted-foreground">
        {l({ en: 'The example code is MIT. Data sources and licences: ', de: 'Der Beispielcode steht unter MIT. Datenquellen und Lizenzen: ' })}
        <Link
          href={`${githubUrl}/blob/main/content/gallery/SOURCES.md`}
          className="underline underline-offset-4 hover:text-foreground"
        >
          SOURCES.md
        </Link>
      </p>
    </header>
  );
}
