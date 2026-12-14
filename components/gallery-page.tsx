'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search, Shuffle, X } from 'lucide-react';
import { cn } from 'cn';
import { beforeCharts } from '@/components/gallery-before';
import { chartOf, chartTitle, CopyText, GalleryChartCard, galleryItems, presetNames, useLocalized } from '@/components/gallery-shared';
import { beforeGerman, galleryGerman } from '@/lib/gallery/german';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ChartPreset } from '@/components/charts/chart-style';
import { CHART_CONTRACTS } from '@/lib/core/all-contracts';
import { DATA_TYPE_INFO, type DataType } from '@/lib/core/data-types';
import { CHART_NAMES, type ChartName } from '@/lib/core/define';
import { countBy, emptyFilter, matches, type GalleryFilter, type GalleryItem } from '@/lib/gallery/filter';
import { FORMAT_NAMES, GALLERY_FORMATS, type GalleryFormat } from '@/lib/gallery/meta';
import { useL, type Translated } from '@/lib/i18n';

type ListKey = keyof Omit<GalleryFilter, 'query'>;

/** The filter as a query string (?chart=pie&format=ranking&q=moon), so a filtered view can be linked. */
const params: Record<ListKey, string> = { charts: 'chart', dataTypes: 'data', formats: 'format', presets: 'style' };

function readFilter(search: string): GalleryFilter {
  const query = new URLSearchParams(search);
  const list = (key: ListKey) => query.getAll(params[key]);
  return {
    query: query.get('q') ?? '',
    charts: list('charts').filter((value) => (CHART_NAMES as readonly string[]).includes(value)) as ChartName[],
    dataTypes: list('dataTypes') as DataType[],
    formats: list('formats').filter((value) => (GALLERY_FORMATS as readonly string[]).includes(value)) as GalleryFormat[],
    presets: list('presets'),
  };
}

function writeFilter(filter: GalleryFilter) {
  const query = new URLSearchParams();
  if (filter.query) query.set('q', filter.query);
  for (const key of Object.keys(params) as ListKey[]) for (const value of filter[key]) query.append(params[key], value);
  const search = query.toString();
  window.history.replaceState(null, '', `${window.location.pathname}${search ? `?${search}` : ''}`);
}

/** One row of filter chips: every value with the number of charts it would leave. */
function Chips<T extends string>({
  label,
  name,
  values,
  filter,
  items,
  title,
  onChange,
}: {
  label: Translated;
  name: ListKey;
  values: readonly T[];
  filter: GalleryFilter;
  items: GalleryItem[];
  title: (value: T) => string;
  onChange: (filter: GalleryFilter) => void;
}) {
  const l = useL();
  const chosen = filter[name] as string[];
  return (
    <div role="group" aria-label={l(label)} className="flex flex-wrap items-center gap-1.5">
      <span className="w-full text-xs font-medium text-muted-foreground sm:w-24 sm:shrink-0">{l(label)}</span>
      {values.map((value) => {
        const on = chosen.includes(value);
        const count = countBy(items, { ...filter, [name]: [] }, name, value);
        if (!count && !on) return null;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange({ ...filter, [name]: on ? chosen.filter((item) => item !== value) : [...chosen, value] })}
            className={cn(
              'inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors',
              on ? 'border-foreground bg-foreground text-background' : 'hover:bg-muted',
            )}
          >
            {title(value)}
            <span className={cn('tabular-nums', on ? 'text-background/70' : 'text-muted-foreground')}>{count}</span>
          </button>
        );
      })}
    </div>
  );
}

/** One gallery card: the chart with its toolbar (export), the question, badges and the actions. */
function GalleryCard({ item, code }: { item: GalleryItem; code: string }) {
  const l = useL();
  const { meta } = item;
  const { component: Chart, sample } = chartOf(meta);
  const Before = meta.makeover ? beforeCharts[meta.slug] : undefined;
  const local = useLocalized(Chart, galleryGerman[meta.file]);
  const localBefore = useLocalized(Before, beforeGerman[meta.slug]);
  const [showBefore, setShowBefore] = useState(false);
  const href = `/gallery/${meta.slug}`;

  return (
    <article data-slot="gallery-card" data-slug={meta.slug} className="flex min-w-0 flex-col gap-3">
      <GalleryChartCard rows={sample} className="h-full">
        {showBefore && Before ? <Before {...localBefore} /> : <Chart {...local} />}
      </GalleryChartCard>
      <div className="flex flex-col gap-2 px-1">
        {Before ? (
          <div role="radiogroup" aria-label={l({ en: 'Makeover', de: 'Makeover' })} className="flex w-fit rounded-md border p-0.5 text-xs">
            {[
              { value: true, label: { en: 'Before', de: 'Vorher' } },
              { value: false, label: { en: 'After', de: 'Nachher' } },
            ].map((option) => (
              <button
                key={String(option.value)}
                type="button"
                role="radio"
                aria-checked={showBefore === option.value}
                onClick={() => setShowBefore(option.value)}
                className="rounded-sm px-2 py-0.5 text-muted-foreground aria-checked:bg-accent aria-checked:text-foreground"
              >
                {l(option.label)}
              </button>
            ))}
          </div>
        ) : null}
        <h2 className="text-base leading-snug font-semibold">
          <Link href={href} className="hover:underline hover:underline-offset-4">
            {l(meta.title)}
          </Link>
        </h2>
        <p className="line-clamp-2 text-sm text-muted-foreground">{l(meta.description)}</p>
        <div className="flex flex-wrap gap-1">
          <Badge variant="secondary">{l(chartTitle(meta))}</Badge>
          {item.preset ? <Badge variant="outline">{l(presetNames[item.preset as ChartPreset])}</Badge> : null}
          {meta.formats.slice(0, 2).map((format) => (
            <Badge key={format} variant="outline">
              {l(FORMAT_NAMES[format])}
            </Badge>
          ))}
        </div>
        <div className="flex flex-wrap gap-1 pt-1">
          <CopyText text={() => code} label={{ en: 'Copy code', de: 'Code kopieren' }} size="xs" />
          <Button asChild size="sm" variant="outline" className="h-7 px-2 text-xs">
            <Link href={`${href}#remix`}>
              <Shuffle />
              {l({ en: 'Remix', de: 'Remixen' })}
            </Link>
          </Button>
          <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-xs">
            <Link href={href}>
              {l({ en: 'How to build it', de: 'So baust du es' })}
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}

/** The gallery: search, filters by chart type, question, data type and style, and the cards. */
export function GalleryPage({ codes }: { codes: Record<string, string> }) {
  const l = useL();
  const [filter, setFilter] = useState<GalleryFilter>(emptyFilter);

  // the filter from the address once in the browser (the page itself is static)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    setFilter(readFilter(window.location.search));
  }, []);

  const change = (next: GalleryFilter) => {
    setFilter(next);
    writeFilter(next);
  };

  const shown = useMemo(() => galleryItems.filter((item) => matches(item, filter)), [filter]);
  const dataTypes = useMemo(() => [...new Set(galleryItems.flatMap((item) => item.dataTypes))], []);
  const presets = useMemo(() => [...new Set(galleryItems.flatMap((item) => (item.preset ? [item.preset] : [])))], []);
  const active = filter.query || filter.charts.length || filter.dataTypes.length || filter.formats.length || filter.presets.length;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            value={filter.query}
            onChange={(event) => change({ ...filter, query: event.target.value })}
            placeholder={l({ en: 'Search: planets, coal, makeover, Anteile ...', de: 'Suchen: Planeten, Kohle, Makeover, share ...' })}
            aria-label={l({ en: 'Search the gallery', de: 'Galerie durchsuchen' })}
            className="h-10 pl-9"
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <Chips
            label={{ en: 'Chart', de: 'Diagramm' }}
            name="charts"
            values={CHART_NAMES}
            filter={filter}
            items={galleryItems}
            title={(chart) => l(CHART_CONTRACTS[chart].title)}
            onChange={change}
          />
          <Chips
            label={{ en: 'Question', de: 'Frage' }}
            name="formats"
            values={GALLERY_FORMATS}
            filter={filter}
            items={galleryItems}
            title={(format) => l(FORMAT_NAMES[format])}
            onChange={change}
          />
          <Chips
            label={{ en: 'Data type', de: 'Datentyp' }}
            name="dataTypes"
            values={dataTypes}
            filter={filter}
            items={galleryItems}
            title={(type) => l(DATA_TYPE_INFO[type].label)}
            onChange={change}
          />
          <Chips
            label={{ en: 'Style', de: 'Stil' }}
            name="presets"
            values={presets}
            filter={filter}
            items={galleryItems}
            title={(preset) => l(presetNames[preset as ChartPreset])}
            onChange={change}
          />
        </div>
        <div className="flex min-h-8 items-center gap-3 text-sm text-muted-foreground" aria-live="polite">
          <span>
            {l({
              en: `${shown.length} of ${galleryItems.length} charts`,
              de: `${shown.length} von ${galleryItems.length} Diagrammen`,
            })}
          </span>
          {active ? (
            <Button size="sm" variant="ghost" className="h-7" onClick={() => change(emptyFilter)}>
              <X />
              {l({ en: 'Clear filters', de: 'Filter zurücksetzen' })}
            </Button>
          ) : null}
        </div>
      </div>

      {shown.length ? (
        <div className="grid gap-x-6 gap-y-10 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((item) => (
            <GalleryCard key={item.meta.slug} item={item} code={codes[item.meta.file] ?? ''} />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          {l({ en: 'No chart matches. Try fewer filters or another word.', de: 'Kein Diagramm passt. Weniger Filter oder ein anderes Wort probieren.' })}
        </p>
      )}
    </div>
  );
}
