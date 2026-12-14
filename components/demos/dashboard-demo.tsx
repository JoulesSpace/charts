'use client';

import * as React from 'react';

import { BarChart } from '@/components/charts/bar-chart';
import { ChartCard } from '@/components/charts/chart-card';
import {
  ChartDashboard,
  ChartDashboardItem,
  type ChartDashboardLabels,
  type DashboardLayout,
} from '@/components/charts/chart-dashboard';
import {
  ChartFilterChips,
  ChartFilterProvider,
  sumBy,
  useChartFilterProps,
  useFilteredRows,
  type ChartFilterChipsLabels,
} from '@/components/charts/chart-filter';
import { LineChart } from '@/components/charts/line-chart';
import { PieChart } from '@/components/charts/pie-chart';
import { germanCardLabels, germanToolbarLabels } from '@/components/demos/chart-card-states-demo';
import { type ChartConfig } from '@/components/ui/chart';
import { parseLayout } from '@/lib/dashboard-layout';
import { useLanguage } from '@/lib/i18n';

// made-up sales of a small shop for the example: four regions, three channels, four quarters
const regions = ['North', 'East', 'South', 'West'];
const channels = ['store', 'online', 'partner'];
const quarters = ['Q1', 'Q2', 'Q3', 'Q4'];
const regionBase = { North: 42, East: 31, South: 55, West: 26 } as Record<string, number>;
const channelShare = { store: 0.5, online: 0.35, partner: 0.15 } as Record<string, number>;
const season = [0.85, 0.95, 1.05, 1.3];

const rows = regions.flatMap((region, r) =>
  channels.flatMap((channel, c) =>
    quarters.map((quarter, q) => ({
      region,
      channel,
      quarter,
      // online grows over the year, the rest follows the season
      sales: Math.round(regionBase[region] * channelShare[channel] * season[q] * (channel === 'online' ? 1 + q * 0.15 : 1) * 10 + ((r + c + q) % 3)),
    })),
  ),
);

const storageKey = 'charts-docs-dashboard-layout';

const defaultLayout: DashboardLayout = {
  version: 1,
  columns: 12,
  items: [
    { id: 'regions', x: 0, y: 0, w: 7, h: 6 },
    { id: 'channels', x: 7, y: 0, w: 5, h: 6 },
    { id: 'quarters', x: 0, y: 6, w: 12, h: 5 },
  ],
};

const germanDashboardLabels: ChartDashboardLabels = {
  edit: 'Layout bearbeiten',
  done: 'Fertig',
  reset: 'Layout zurücksetzen',
  present: 'Präsentieren',
  move: '{title} verschieben. Pfeiltasten verschieben, Umschalt und Pfeiltasten ändern die Größe.',
  resize: 'Größe von {title} ändern. Pfeiltasten ändern die Größe.',
  moved: '{title}: Spalte {x}, Zeile {y}, {w} Spalten breit, {h} Zeilen hoch.',
  previous: 'Vorherige Karte',
  next: 'Nächste Karte',
  counter: '{n} von {total}',
  presentation: 'Präsentation',
  presentationHint: 'Pfeiltasten gehen zur vorherigen und nächsten Karte, Escape beendet.',
};

const germanChipLabels: ChartFilterChipsLabels = {
  group: 'Aktive Filter',
  remove: 'Filter {field}: {value} entfernen',
  reset: 'Filter zurücksetzen',
  none: 'Klick auf einen Balken oder ein Segment filtert die anderen Diagramme.',
};

const text = {
  en: {
    region: 'Region',
    channel: 'Channel',
    quarter: 'Quarter',
    sales: 'Sales',
    channels: { store: 'Store', online: 'Online', partner: 'Partner' },
    regions: { North: 'North', East: 'East', South: 'South', West: 'West' },
    regionsTitle: 'South sells the most',
    channelsTitle: 'Half of it in the store',
    quartersTitle: 'Every quarter beats the last',
    subtitle: 'Sales in thousand euros',
    source: 'Source: made-up numbers for this example',
  },
  de: {
    region: 'Region',
    channel: 'Kanal',
    quarter: 'Quartal',
    sales: 'Umsatz',
    channels: { store: 'Laden', online: 'Online', partner: 'Partner' },
    regions: { North: 'Nord', East: 'Ost', South: 'Süd', West: 'West' },
    regionsTitle: 'Der Süden verkauft am meisten',
    channelsTitle: 'Die Hälfte im Laden',
    quartersTitle: 'Jedes Quartal schlägt das letzte',
    subtitle: 'Umsatz in Tausend Euro',
    source: 'Quelle: ausgedachte Zahlen für dieses Beispiel',
  },
};

type Text = (typeof text)['en'];

/** Three linked chart cards on a dashboard grid: click a bar or slice to filter the other cards. */
export function DashboardDemo() {
  const language = useLanguage();
  const t = text[language];
  const [saved, setSaved] = React.useState<DashboardLayout | null>(null);

  // the layout the visitor arranged last time, if any
  React.useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        setSaved(parseLayout(localStorage.getItem(storageKey)));
      } catch {
        // storage can be blocked
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const save = (layout: DashboardLayout) => {
    setSaved(layout);
    try {
      localStorage.setItem(storageKey, JSON.stringify(layout));
    } catch {
      // not saved, still applied
    }
  };

  return (
    <ChartFilterProvider
      urlParam="filter"
      fieldLabels={{ region: t.region, channel: t.channel }}
      valueLabels={{ channel: t.channels, region: t.regions }}
    >
      <ChartDashboard
        layout={saved ?? defaultLayout}
        defaultLayout={defaultLayout}
        onLayoutChange={save}
        labels={language === 'de' ? germanDashboardLabels : undefined}
        className="not-prose"
        toolbar={<ChartFilterChips labels={language === 'de' ? germanChipLabels : undefined} />}
      >
        <ChartDashboardItem id="regions" title={t.regionsTitle} minW={4} minH={4}>
          <RegionsCard t={t} />
        </ChartDashboardItem>
        <ChartDashboardItem id="channels" title={t.channelsTitle} minW={3} minH={4}>
          <ChannelsCard t={t} />
        </ChartDashboardItem>
        <ChartDashboardItem id="quarters" title={t.quartersTitle} minW={4} minH={4}>
          <QuartersCard t={t} />
        </ChartDashboardItem>
      </ChartDashboard>
    </ChartFilterProvider>
  );
}

function useCardLabels() {
  const de = useLanguage() === 'de';
  return de ? { labels: germanCardLabels, toolbar: { labels: germanToolbarLabels } } : {};
}

function RegionsCard({ t }: { t: Text }) {
  const filtered = useFilteredRows(rows, 'region');
  const data = sumBy(filtered, 'region', 'sales', regions);
  const config = { sales: { label: t.sales, color: 'var(--chart-1)' } } satisfies ChartConfig;
  return (
    <ChartCard title={t.regionsTitle} subtitle={t.subtitle} source={t.source} {...useCardLabels()}>
      <BarChart
        data={data}
        config={config}
        index="region"
        indexFormatter={(value) => t.regions[value as keyof Text['regions']] ?? value}
        showValueAxis
        {...useChartFilterProps('region')}
      />
    </ChartCard>
  );
}

function ChannelsCard({ t }: { t: Text }) {
  const filtered = useFilteredRows(rows, 'channel');
  const data = sumBy(filtered, 'channel', 'sales', channels);
  const config = {
    store: { label: t.channels.store, color: 'var(--chart-1)' },
    online: { label: t.channels.online, color: 'var(--chart-2)' },
    partner: { label: t.channels.partner, color: 'var(--chart-3)' },
  } satisfies ChartConfig;
  return (
    <ChartCard title={t.channelsTitle} subtitle={t.subtitle} source={t.source} {...useCardLabels()}>
      <PieChart data={data} config={config} nameKey="channel" valueKey="sales" donut showLegend {...useChartFilterProps('channel')} />
    </ChartCard>
  );
}

function QuartersCard({ t }: { t: Text }) {
  const filtered = useFilteredRows(rows);
  const data = sumBy(filtered, 'quarter', 'sales', quarters);
  const config = { sales: { label: t.sales, color: 'var(--chart-2)' } } satisfies ChartConfig;
  return (
    <ChartCard title={t.quartersTitle} subtitle={t.subtitle} source={t.source} {...useCardLabels()}>
      <LineChart data={data} config={config} index="quarter" showValueAxis />
    </ChartCard>
  );
}
