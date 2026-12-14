'use client';

import { isValidElement, type ComponentType, type ReactNode, useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { germanCardLabels, germanToolbarLabels } from '@/components/demos/chart-card-states-demo';
import { ChartCard } from '@/components/charts/chart-card';
import { ChartMessagesProvider } from '@/components/charts/chart-messages';
import { Button } from '@/components/ui/button';
import { CHART_CONTRACTS } from '@/lib/core/all-contracts';
import type { ChartPreset } from '@/components/charts/chart-style';
import { localizedProps, localizedRows, type ExampleTexts } from '@/lib/example-texts';
import { dataTypesOf, type GalleryItem } from '@/lib/gallery/filter';
import { galleryCharts } from '@/lib/gallery/charts';
import { gallery, type GalleryMeta } from '@/lib/gallery/meta';
import { useL, useLanguage, type Translated } from '@/lib/i18n';

type Props = Record<string, unknown>;

/**
 * The props an example passes to its chart. A gallery example is a plain function that returns one chart
 * element, so calling it gives that element and its props without rendering anything.
 */
export function propsOf(component: ComponentType<Props>): Props {
  try {
    const element = (component as (props: Props) => ReactNode)({});
    return isValidElement<Props>(element) ? element.props : {};
  } catch {
    return {};
  }
}

/** The chart, rows and own props of an entry. */
export function chartOf(meta: GalleryMeta) {
  const { component, sample } = galleryCharts[meta.file];
  return { component, sample, own: propsOf(component) };
}

/**
 * The props that show a gallery chart in the page language: the example files are written in English, so a German
 * page lays the German texts, labels and names over them. Empty in English or without texts.
 */
export function useLocalized(chart: ComponentType<Props> | undefined, texts: ExampleTexts | undefined): Props {
  const german = useLanguage() === 'de';
  return useMemo(() => {
    if (!german || !chart || !texts) return {};
    const own = propsOf(chart);
    const props = localizedProps(own, texts);
    if (texts.values && Array.isArray(own.data)) props.data = localizedRows(own.data as object[], texts);
    return props;
  }, [german, chart, texts]);
}

/** Every entry with the data types of its rows (from the detection) and its preset (from its props). */
export const galleryItems: GalleryItem[] = gallery.map((meta) => {
  const { sample, own } = chartOf(meta);
  return { meta, dataTypes: dataTypesOf(sample), preset: typeof own.preset === 'string' ? own.preset : undefined };
});

export const presetNames: Record<ChartPreset, Translated> = {
  research: { en: 'Research', de: 'Forschung' },
  business: { en: 'Business', de: 'Business' },
  marketing: { en: 'Marketing', de: 'Marketing' },
  editorial: { en: 'Editorial', de: 'Redaktionell' },
  dashboard: { en: 'Dashboard', de: 'Dashboard' },
};

export const presetNotes: Record<ChartPreset, Translated> = {
  research: { en: 'thin lines, exact numbers, markers for print', de: 'dünne Linien, genaue Zahlen, Marker für den Druck' },
  business: { en: 'compact, values on the bars, legend on top', de: 'kompakt, Werte an den Balken, Legende oben' },
  marketing: { en: 'bold colours, big type, rounded marks', de: 'kräftige Farben, große Schrift, runde Formen' },
  editorial: { en: 'one colour for the story, grey for the context', de: 'eine Farbe für die Geschichte, Grau für den Kontext' },
  dashboard: { en: 'dense and calm, tooltips first', de: 'dicht und ruhig, Tooltips zuerst' },
};

export const chartTitle = (meta: GalleryMeta): Translated => CHART_CONTRACTS[meta.chart].title;

/**
 * A chart in a card with the toolbar: download as PNG or SVG in every size (1:1, 4:5, 9:16, 16:9), copy, data
 * view, full screen. Texts and chart messages follow the page language.
 */
export function GalleryChartCard({ children, rows, className }: { children: React.ReactElement; rows: readonly object[]; className?: string }) {
  const german = useLanguage() === 'de';
  return (
    <ChartMessagesProvider locale={german ? 'de' : 'en'}>
      <ChartCard
        data={rows}
        labels={german ? germanCardLabels : undefined}
        toolbar={{ labels: german ? germanToolbarLabels : undefined }}
        className={className}
      >
        {children}
      </ChartCard>
    </ChartMessagesProvider>
  );
}

/** Copies a text with one click and says so for a moment. */
export function CopyText({ text, label, size = 'sm', variant = 'outline' }: { text: () => string | Promise<string>; label: Translated; size?: 'sm' | 'xs'; variant?: 'outline' | 'ghost' | 'default' }) {
  const l = useL();
  const [copied, setCopied] = useState(false);
  return (
    <Button
      size={size === 'xs' ? 'sm' : size}
      variant={variant}
      className={size === 'xs' ? 'h-7 px-2 text-xs' : undefined}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(await text());
        } catch {
          // nothing to copy (the caller says why) or the clipboard is blocked
          return;
        }
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? <Check /> : <Copy />}
      {copied ? l({ en: 'Copied', de: 'Kopiert' }) : l(label)}
    </Button>
  );
}

/** Text with `code` in backticks, as the steps are written. */
export function InlineCode({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith('`') && part.endsWith('`') ? (
          <code key={index} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em] break-words">
            {part.slice(1, -1)}
          </code>
        ) : (
          part
        ),
      )}
    </>
  );
}
