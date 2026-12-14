'use client';

import * as React from 'react';
import { Link } from 'lucide-react';

import { BarChart } from '@/components/charts/bar-chart';
import { ChartCard } from '@/components/charts/chart-card';
import { germanCardLabels, germanToolbarLabels } from '@/components/demos/chart-card-states-demo';
import { type ChartConfig } from '@/components/ui/chart';
import { useL, useLanguage } from '@/lib/i18n';

// made-up numbers for the demo
const rows = [
  { month: 'Jan', visits: 1240 },
  { month: 'Feb', visits: 1380 },
  { month: 'Mar', visits: 1310 },
  { month: 'Apr', visits: 1520 },
  { month: 'May', visits: 1690 },
  { month: 'Jun', visits: 1755 },
];

const config = { visits: { label: 'Visits', color: 'var(--chart-2)' } } satisfies ChartConfig;

const widths = { min: 200, max: 760 };

/** A chart card in a box you can make narrower: the toolbar moves its actions into "More actions" as space runs out. */
export function ChartToolbarOverflowDemo() {
  const l = useL();
  const german = useLanguage() === 'de';
  const [width, setWidth] = React.useState(widths.max);
  const id = React.useId();

  return (
    <div className="not-prose flex flex-col gap-3" data-slot="chart-toolbar-overflow-demo">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label htmlFor={id} className="font-medium">
          {l({ en: 'Width of the box', de: 'Breite der Box' })}
        </label>
        <input
          id={id}
          type="range"
          min={widths.min}
          max={widths.max}
          step={10}
          value={width}
          onChange={(event) => setWidth(Number(event.target.value))}
          className="w-48 accent-primary"
        />
        <output htmlFor={id} className="tabular-nums text-muted-foreground">
          {width} px
        </output>
      </div>
      <div style={{ width }} className="max-w-full">
        <ChartCard
          title={l({ en: 'Visits grow in spring', de: 'Die Besuche wachsen im Frühling' })}
          source={l({ en: 'Source: sample data', de: 'Quelle: Beispieldaten' })}
          labels={german ? germanCardLabels : undefined}
          toolbar={{
            labels: german ? germanToolbarLabels : undefined,
            onReset: () => {},
            actions: (actions) => [
              ...actions,
              {
                id: 'link',
                label: l({ en: 'Copy link', de: 'Link kopieren' }),
                icon: <Link />,
                priority: 40,
                onSelect: () => void navigator.clipboard?.writeText(window.location.href),
              },
            ],
          }}
        >
          <BarChart data={rows} config={config} index="month" showValueAxis />
        </ChartCard>
      </div>
    </div>
  );
}
