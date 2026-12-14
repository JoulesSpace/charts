'use client';

import * as React from 'react';

import { BarChart } from '@/components/charts/bar-chart';
import { ChartCard, type ChartCardLabels } from '@/components/charts/chart-card';
import type { ChartToolbarLabels } from '@/components/charts/chart-toolbar';
import { type ChartConfig } from '@/components/ui/chart';
import { useL, useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

// made-up numbers for the demo
const rows = [
  { team: 'North', tickets: 42 },
  { team: 'East', tickets: 35 },
  { team: 'South', tickets: 51 },
  { team: 'West', tickets: 28 },
];

const config = { tickets: { label: 'Tickets', color: 'var(--chart-3)' } } satisfies ChartConfig;

type State = 'data' | 'loading' | 'empty' | 'error';

/** The card and toolbar in German: every text can be replaced. */
export const germanToolbarLabels: ChartToolbarLabels = {
  toolbar: 'Diagrammaktionen',
  download: 'Herunterladen',
  png: 'PNG-Bild',
  svg: 'SVG-Vektor',
  csv: 'CSV-Daten',
  copyData: 'Daten als CSV kopieren',
  size: 'Größe',
  sizeAuto: 'Wie angezeigt',
  theme: 'Design',
  themeAuto: 'Wie angezeigt',
  themeLight: 'Hell',
  themeDark: 'Dunkel',
  credit: 'Kleinen Hinweis hinzufügen',
  copy: 'Bild kopieren',
  copied: 'Bild kopiert',
  copiedData: 'Daten kopiert',
  downloaded: 'Heruntergeladen',
  failed: 'Das hat nicht geklappt',
  dataView: 'Daten anzeigen',
  fullScreen: 'Vollbild',
  exitFullScreen: 'Vollbild beenden',
  reset: 'Zurücksetzen',
  more: 'Weitere Aktionen',
};

export const germanCardLabels: ChartCardLabels = {
  more: 'Weitere Aktionen',
  error: 'Das Diagramm konnte nicht geladen werden.',
  retry: 'Erneut versuchen',
  table: 'Daten des Diagramms',
};

/** One card in each of its states: with data, loading, empty and failed. */
export function ChartCardStatesDemo() {
  const l = useL();
  const german = useLanguage() === 'de';
  const [state, setState] = React.useState<State>('loading');
  const states: { value: State; label: string }[] = [
    { value: 'data', label: l({ en: 'Data', de: 'Daten' }) },
    { value: 'loading', label: l({ en: 'Loading', de: 'Lädt' }) },
    { value: 'empty', label: l({ en: 'Empty', de: 'Leer' }) },
    { value: 'error', label: l({ en: 'Error', de: 'Fehler' }) },
  ];

  return (
    <div className="not-prose flex flex-col gap-3">
      <div role="radiogroup" aria-label={l({ en: 'State', de: 'Zustand' })} className="flex w-fit rounded-md border p-0.5">
        {states.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={state === option.value}
            onClick={() => setState(option.value)}
            className={cn(
              'rounded-sm px-3 py-1 text-xs font-medium text-muted-foreground',
              state === option.value && 'bg-accent text-foreground'
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
      <ChartCard
        title={l({ en: 'Open tickets per team', de: 'Offene Tickets je Team' })}
        source={l({ en: 'Source: sample data', de: 'Quelle: Beispieldaten' })}
        loading={state === 'loading'}
        error={state === 'error' || undefined}
        onRetry={() => setState('loading')}
        emptyMessage={l({ en: 'No tickets this week', de: 'Diese Woche keine Tickets' })}
        labels={german ? germanCardLabels : undefined}
        toolbar={{ labels: german ? germanToolbarLabels : undefined }}
      >
        <BarChart data={state === 'empty' ? [] : rows} config={config} index="team" showValueAxis />
      </ChartCard>
    </div>
  );
}
