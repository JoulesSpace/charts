'use client';

import * as React from 'react';

import { BarChart } from '@/components/charts/bar-chart';
import { ChartCard } from '@/components/charts/chart-card';
import { type ChartConfig } from '@/components/ui/chart';
import { germanCardLabels, germanToolbarLabels } from '@/lib/chart-labels-german';
import { useL, useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

// made-up numbers for the demo
const rows = [
  { team: 'North', tickets: 42 },
  { team: 'East', tickets: 35 },
  { team: 'South', tickets: 51 },
  { team: 'West', tickets: 28 },
];

const germanTeams: Record<string, string> = { North: 'Nord', East: 'Ost', South: 'Süd', West: 'West' };
const germanRows = rows.map((row) => ({ ...row, team: germanTeams[row.team] ?? row.team }));

const config = { tickets: { label: 'Tickets', color: 'var(--chart-3)' } } satisfies ChartConfig;

type State = 'data' | 'loading' | 'empty' | 'error';

// the German texts live in lib/chart-labels-german.ts; other demos import them from here
export { germanCardLabels, germanToolbarLabels };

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
        <BarChart data={state === 'empty' ? [] : german ? germanRows : rows} config={config} index="team" showValueAxis />
      </ChartCard>
    </div>
  );
}
