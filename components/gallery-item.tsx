'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import { beforeCharts } from '@/components/gallery-before';
import { GalleryRemix } from '@/components/gallery-remix';
import { chartOf, chartTitle, CopyText, GalleryChartCard, galleryItems, InlineCode, presetNames, presetNotes, useLocalized } from '@/components/gallery-shared';
import { beforeGerman, galleryGerman } from '@/lib/gallery/german';
import { ScrollRegion } from '@/components/scroll-region';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ChartPreset } from '@/components/charts/chart-style';
import { CHART_CONTRACTS } from '@/lib/core/all-contracts';
import { DATA_TYPE_INFO } from '@/lib/core/data-types';
import { FORMAT_NAMES, gallery, type GalleryMeta, sourceOf } from '@/lib/gallery/meta';
import { useL, type Translated } from '@/lib/i18n';
import { registryUrl } from '@/lib/shared';

/** The field the rows are organised by: the index, the slice names or the x values. */
function rowKey(own: Record<string, unknown>) {
  return String(own.index ?? own.nameKey ?? own.x ?? 'name');
}

/** All steps of an entry: install, data, the entry's own steps, preset, text and export. */
export function stepsOf(meta: GalleryMeta, own: Record<string, unknown>): Translated[] {
  const contract = CHART_CONTRACTS[meta.chart];
  const preset = typeof own.preset === 'string' ? (own.preset as ChartPreset) : undefined;
  const tone = typeof own.tone === 'string' ? ` tone="${own.tone}"` : '';
  const key = rowKey(own);
  const steps: Translated[] = [
    {
      en: `Add the ${contract.title.en.toLowerCase()} to your project: \`npx shadcn@latest add ${registryUrl(contract.registry)}\``,
      de: `Füge das ${contract.title.de} deinem Projekt hinzu: \`npx shadcn@latest add ${registryUrl(contract.registry)}\``,
    },
    {
      en: `Write the data as rows: one object per \`${key}\`, numbers as numbers, in the order you want them shown.`,
      de: `Schreibe die Daten als Zeilen: ein Objekt je \`${key}\`, Zahlen als Zahlen, in der Reihenfolge, in der sie erscheinen sollen.`,
    },
    ...meta.steps,
  ];
  if (preset) {
    steps.push({
      en: `Set the style with \`preset="${preset}"\`${tone ? ` and \`${tone.trim()}\`` : ''}: ${presetNotes[preset].en}.`,
      de: `Den Stil mit \`preset="${preset}"\`${tone ? ` und \`${tone.trim()}\`` : ''} setzen: ${presetNotes[preset].de}.`,
    });
  }
  steps.push(
    {
      en: 'Say the takeaway in `title`, what is measured in `subtitle` and where it comes from in `source`: they stay on every screenshot and download.',
      de: 'Die Aussage in `title`, das Gemessene in `subtitle` und die Herkunft in `source` schreiben: sie bleiben auf jedem Screenshot und Download.',
    },
    {
      en: 'Download it from the toolbar as PNG or SVG in 1:1, 4:5, 9:16 or 16:9, light or dark, or copy the data as CSV.',
      de: 'Über die Werkzeugleiste als PNG oder SVG in 1:1, 4:5, 9:16 oder 16:9 herunterladen, hell oder dunkel, oder die Daten als CSV kopieren.',
    },
  );
  return steps;
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-24 flex-col gap-3">
      <h2 id={`${id}-title`} className="text-xl font-semibold tracking-tight">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** One gallery entry: the chart (and its "before" for a makeover), the steps, the code, the remix and the source. */
export function GalleryItemView({ slug, code, codeBlock }: { slug: string; code: string; codeBlock: ReactNode }) {
  const l = useL();
  const index = gallery.findIndex((entry) => entry.slug === slug);
  const meta = gallery[index];
  const item = galleryItems[index];
  const { component: Chart, sample, own } = chartOf(meta);
  const Before = beforeCharts[meta.slug];
  const local = useLocalized(Chart, galleryGerman[meta.file]);
  const localBefore = useLocalized(Before, beforeGerman[meta.slug]);
  const source = sourceOf(meta);
  const previous = gallery[(index - 1 + gallery.length) % gallery.length];
  const next = gallery[(index + 1) % gallery.length];
  const contract = CHART_CONTRACTS[meta.chart];

  return (
    <article className="mx-auto flex w-full max-w-4xl flex-col gap-10">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <Button asChild size="sm" variant="ghost" className="-ml-2 h-8">
            <Link href="/gallery">
              <ArrowLeft />
              {l({ en: 'Gallery', de: 'Galerie' })}
            </Link>
          </Button>
          <div className="flex gap-1">
            <Button asChild size="icon-sm" variant="secondary" className="size-8 shadow-none">
              <Link href={`/gallery/${previous.slug}`} aria-label={l({ en: 'Previous chart', de: 'Vorheriges Diagramm' })}>
                <ArrowLeft />
              </Link>
            </Button>
            <Button asChild size="icon-sm" variant="secondary" className="size-8 shadow-none">
              <Link href={`/gallery/${next.slug}`} aria-label={l({ en: 'Next chart', de: 'Nächstes Diagramm' })}>
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">{l(meta.title)}</h1>
        <p className="text-base text-muted-foreground">{l(meta.description)}</p>
        <div className="flex flex-wrap gap-1">
          <Badge asChild variant="secondary">
            <Link href={`/docs/charts/${meta.chart}`}>{l(chartTitle(meta))}</Link>
          </Badge>
          {item.preset ? <Badge variant="outline">{l(presetNames[item.preset as ChartPreset])}</Badge> : null}
          {meta.formats.map((format) => (
            <Badge key={format} variant="outline">
              {l(FORMAT_NAMES[format])}
            </Badge>
          ))}
          {item.dataTypes.map((type) => (
            <Badge key={type} variant="outline" className="text-muted-foreground">
              {l(DATA_TYPE_INFO[type].label)}
            </Badge>
          ))}
        </div>
      </div>

      {meta.makeover && Before ? (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <p className="text-sm">
              <span className="font-semibold text-destructive">{l({ en: 'Before: ', de: 'Vorher: ' })}</span>
              {l(meta.makeover.crime)}
            </p>
            <GalleryChartCard rows={sample}>
              <Before {...localBefore} />
            </GalleryChartCard>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <p className="text-sm">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">{l({ en: 'After: ', de: 'Nachher: ' })}</span>
              {l(meta.makeover.fix)}
            </p>
            <GalleryChartCard rows={sample}>
              <Chart {...local} />
            </GalleryChartCard>
          </div>
        </div>
      ) : (
        <GalleryChartCard rows={sample}>
          <Chart {...local} />
        </GalleryChartCard>
      )}

      <Section id="how-to-build" title={l({ en: 'How to build this', de: 'So baust du es' })}>
        <ol className="flex flex-col gap-2.5">
          {stepsOf(meta, own).map((step, number) => (
            <li key={step.en} className="flex gap-3 text-sm leading-relaxed">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium tabular-nums">
                {number + 1}
              </span>
              <span className="min-w-0 pt-0.5">
                <InlineCode text={l(step)} />
              </span>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="code" title={l({ en: 'Code', de: 'Code' })}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            <InlineCode
              text={l({
                en: `One file with its data: drop it next to \`components/charts/${contract.registry}.tsx\` and render \`<${code.match(/export function (\w+)/)?.[1] ?? 'Chart'} />\`.`,
                de: `Eine Datei mit ihren Daten: neben \`components/charts/${contract.registry}.tsx\` legen und \`<${code.match(/export function (\w+)/)?.[1] ?? 'Chart'} />\` rendern.`,
              })}
            />
          </p>
          <CopyText text={() => code} label={{ en: 'Copy code', de: 'Code kopieren' }} />
        </div>
        <ScrollRegion label={l({ en: 'Code of the chart', de: 'Code des Diagramms' })} className="max-h-[32rem] overflow-auto rounded-xl [&_figure]:my-0">
          {codeBlock}
        </ScrollRegion>
      </Section>

      <Section id="remix" title={l({ en: 'Remix with your data', de: 'Mit deinen Daten remixen' })}>
        <GalleryRemix meta={meta} />
      </Section>

      <Section id="source" title={l({ en: 'Data and licence', de: 'Daten und Lizenz' })}>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[8rem_1fr]">
          <dt className="text-muted-foreground">{l({ en: 'Source', de: 'Quelle' })}</dt>
          <dd>
            <a href={source.url} className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-foreground">
              {source.name}
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          </dd>
          <dt className="text-muted-foreground">{l({ en: 'Licence', de: 'Lizenz' })}</dt>
          <dd>{source.licenceUrl ? <a href={source.licenceUrl} className="underline underline-offset-4">{source.licence}</a> : source.licence}</dd>
          <dt className="text-muted-foreground">{l({ en: 'Read on', de: 'Abgerufen am' })}</dt>
          <dd className="tabular-nums">{source.retrieved}</dd>
          <dt className="text-muted-foreground">{l({ en: 'Code', de: 'Code' })}</dt>
          <dd>{l({ en: 'MIT, like the rest of the library', de: 'MIT, wie die ganze Bibliothek' })}</dd>
        </dl>
      </Section>
    </article>
  );
}
