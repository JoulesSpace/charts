'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link2, RotateCcw, Sparkles } from 'lucide-react';
import { AutoChart } from '@/components/charts/auto-chart';
import { chartOf, CopyText, GalleryChartCard } from '@/components/gallery-shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toCsv } from '@/lib/chart-export';
import type { GalleryMeta } from '@/lib/gallery/meta';
import { remix, remixCode } from '@/lib/gallery/remix';
import { decodeRemix, encodeRemix, MAX_LINK_LENGTH, remixFromHash } from '@/lib/gallery/share';
import { useL, useLanguage } from '@/lib/i18n';

/**
 * Paste a CSV into a gallery chart. The detection reads the columns, the ranking sets up the chart, and the
 * example keeps its look. Data that does not fit the chart gets the catalogue message and the chart that fits
 * better, drawn right away. Small remixes travel as a link: the data sits in the address after "#remix=".
 */
export function GalleryRemix({ meta }: { meta: GalleryMeta }) {
  const l = useL();
  const language = useLanguage();
  const { component: Chart, sample, own } = useMemo(() => chartOf(meta), [meta]);
  const original = useMemo(() => toCsv(sample).replace(/\r\n/g, '\n'), [sample]);
  const [csv, setCsv] = useState(original);
  const [title, setTitle] = useState('');
  const [typed, setTyped] = useState(original);
  const [linkNote, setLinkNote] = useState<string | null>(null);
  const area = useRef<HTMLDivElement>(null);

  // parse after a short pause while typing, not on every key
  useEffect(() => {
    const timer = window.setTimeout(() => setCsv(typed), 250);
    return () => window.clearTimeout(timer);
  }, [typed]);

  // a shared remix in the address: load it and show it
  useEffect(() => {
    const encoded = remixFromHash(window.location.hash);
    if (!encoded) return;
    let cancelled = false;
    void decodeRemix(encoded).then((state) => {
      if (cancelled) return;
      if (!state) {
        setLinkNote(l({ en: 'This remix link is broken; showing the example data.', de: 'Dieser Remix-Link ist kaputt; gezeigt werden die Beispieldaten.' }));
        return;
      }
      setTyped(state.csv);
      setCsv(state.csv);
      setTitle(state.title ?? '');
      area.current?.scrollIntoView({ block: 'start' });
    });
    return () => {
      cancelled = true;
    };
    // only once, when the page opens; the message language follows later renders anyway
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const result = useMemo(() => remix(csv, meta.chart, own, language), [csv, meta.chart, own, language]);
  const edited = csv !== original || title !== '';
  const chartProps =
    result.status === 'fit'
      ? { ...result.props, title: title || undefined, subtitle: undefined, source: undefined, note: undefined, description: undefined, centerValue: undefined, centerLabel: undefined }
      : null;

  async function shareLink() {
    const encoded = await encodeRemix({ csv, title: title || undefined });
    if (encoded.length > MAX_LINK_LENGTH) {
      setLinkNote(
        l({
          en: 'This data is too big for a link. Download the CSV from the chart toolbar and share the file instead.',
          de: 'Diese Daten sind zu groß für einen Link. Lade die CSV über die Werkzeugleiste herunter und teile die Datei.',
        }),
      );
      throw new Error('too long');
    }
    const url = `${window.location.origin}${window.location.pathname}#remix=${encoded}`;
    window.history.replaceState(null, '', url);
    setLinkNote(l({ en: 'Link copied. It holds your data, no server involved.', de: 'Link kopiert. Er enthält deine Daten, ganz ohne Server.' }));
    return url;
  }

  return (
    <div ref={area} className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {l({
          en: 'Paste a CSV (comma, semicolon or tab; German number formats work too). The columns are detected and the chart is set up for them, in the style of this example.',
          de: 'Füge eine CSV ein (Komma, Semikolon oder Tab; deutsche Zahlenformate gehen auch). Die Spalten werden erkannt und das Diagramm wird dafür eingerichtet, im Stil dieses Beispiels.',
        })}
      </p>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">{l({ en: 'Your data (CSV)', de: 'Deine Daten (CSV)' })}</span>
            <Textarea
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              spellCheck={false}
              rows={10}
              className="max-h-80 min-h-48 font-mono text-xs [field-sizing:fixed]"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">{l({ en: 'Title (optional)', de: 'Titel (optional)' })}</span>
            <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={l({ en: 'What should people see?', de: 'Was sollen die Leute sehen?' })} />
          </label>
          <div className="flex flex-wrap gap-1.5">
            <CopyText text={shareLink} label={{ en: 'Copy share link', de: 'Link zum Teilen kopieren' }} />
            {chartProps ? (
              <CopyText text={() => remixCode(meta.chart, chartProps)} label={{ en: 'Copy code', de: 'Code kopieren' }} />
            ) : null}
            {edited ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setTyped(original);
                  setCsv(original);
                  setTitle('');
                  setLinkNote(null);
                  window.history.replaceState(null, '', window.location.pathname);
                }}
              >
                <RotateCcw />
                {l({ en: 'Example data', de: 'Beispieldaten' })}
              </Button>
            ) : null}
          </div>
          {linkNote ? (
            <p role="status" className="flex items-start gap-1.5 text-xs text-muted-foreground">
              <Link2 className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {linkNote}
            </p>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col gap-3" aria-live="polite">
          {result.status === 'fit' && chartProps ? (
            <>
              <GalleryChartCard rows={result.rows}>
                <Chart {...chartProps} />
              </GalleryChartCard>
              {result.notes.length ? (
                <ul className="grid gap-1 text-xs text-amber-700 dark:text-amber-300">
                  {result.notes.slice(0, 4).map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              ) : null}
              <p className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{l({ en: 'How the columns were used: ', de: 'So wurden die Spalten genutzt: ' })}</span>
                {result.reasons.join(' · ')}
              </p>
            </>
          ) : result.status === 'unfit' ? (
            <div className="flex flex-col gap-3">
              <div role="alert" data-slot="remix-unfit" className="flex flex-col gap-1 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 text-sm">
                <p className="font-medium">{result.message}</p>
                {result.reason ? <p className="text-muted-foreground">{result.reason}</p> : null}
                {result.fix ? <p className="text-muted-foreground">{result.fix}</p> : null}
              </div>
              {result.best ? (
                <div className="flex flex-col gap-2">
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    <Sparkles className="size-4" aria-hidden />
                    {l({ en: `A better fit: ${result.best.title}`, de: `Passt besser: ${result.best.title}` })}
                  </p>
                  <div className="rounded-xl border p-4">
                    <AutoChart data={csv} chart={result.best.chart} locale={language} title={title || undefined} showAlternatives={false} />
                  </div>
                </div>
              ) : null}
            </div>
          ) : result.status === 'empty' ? (
            <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{result.message}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
