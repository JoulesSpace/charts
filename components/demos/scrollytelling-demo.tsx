'use client';

import * as React from 'react';

import { BarChart } from '@/components/charts/bar-chart';
import { PieChart } from '@/components/charts/pie-chart';
import {
  Scrollytelling,
  type ScrollytellingLabels,
  type ScrollytellingStep,
} from '@/components/charts/scrollytelling';
import { type ChartConfig } from '@/components/ui/chart';
import { useLanguage } from '@/lib/i18n';
import { solarModel } from '@/components/demos/solar-model';

const germanLabels: ScrollytellingLabels = {
  steps: 'Schritte der Geschichte',
  chart: 'Diagramm der Geschichte',
  skip: 'Zum Diagramm springen',
  stepOf: 'Schritt {n} von {total}',
  goTo: 'Zu Schritt {n}: {label}',
  announce: 'Schritt {n} von {total}: {label}',
  previous: 'Zurück',
  next: 'Weiter',
  reducedNote: 'Die Geschichte geht Schritt für Schritt weiter.',
};

const kwh = (value: number) => `${value.toLocaleString('en-US')} kWh`;
const kwhDe = (value: number) => `${value.toLocaleString('de-DE')} kWh`;

/** A seven-step story about a year of a solar roof, on numbers modelled for the example. */
export function ScrollytellingDemo(props: { motion?: 'auto' | 'reduce' | 'full'; layout?: 'auto' | 'side' | 'overlay' | 'stepper'; idPrefix?: string }) {
  const de = useLanguage() === 'de';
  const steps = React.useMemo(() => story(de), [de]);
  return (
    <Scrollytelling
      steps={steps}
      title={de ? 'Ein Jahr auf dem Solardach' : 'A year on a solar roof'}
      idPrefix="solar-"
      labels={de ? germanLabels : undefined}
      {...props}
    />
  );
}

function story(de: boolean): ScrollytellingStep[] {
  const { months, production, use, summerShare, winterShare, direct, battery, total, household } = solarModel(de);
  const format = de ? kwhDe : kwh;
  const number = (value: number) => value.toLocaleString(de ? 'de-DE' : 'en-US');
  const unit = de ? 'kWh je Monat' : 'kWh per month';
  const source = de
    ? 'Modell für dieses Beispiel: gerundete typische Werte, keine Messung.'
    : 'Modelled for this example: rounded typical values, not measurements.';

  const productionConfig = {
    production: { label: de ? 'Erzeugt' : 'Produced', color: 'var(--chart-1)' },
  } satisfies ChartConfig;
  const bothConfig = {
    production: { label: de ? 'Erzeugt' : 'Produced', color: 'var(--chart-1)' },
    use: { label: de ? 'Verbraucht' : 'Used', color: 'var(--chart-2)' },
  } satisfies ChartConfig;
  const balanceConfig = {
    balance: { label: de ? 'Überschuss oder Lücke' : 'Surplus or gap', color: 'var(--chart-3)' },
  } satisfies ChartConfig;
  const sharesConfig = {
    roof: { label: de ? 'Vom Dach' : 'From the roof', color: 'var(--chart-1)' },
    grid: { label: de ? 'Aus dem Netz' : 'From the grid', color: 'var(--chart-4)' },
  } satisfies ChartConfig;

  const rows = months.map((month, position) => ({
    month,
    production: production[position],
    use: use[position],
    balance: production[position] - use[position],
  }));
  const summer = months.slice(4, 8);
  const winter = [months[10], months[11], months[0], months[1]];

  const productionChart = (title: string, selected?: string[]) => (
    <BarChart
      title={title}
      source={source}
      data={rows}
      config={productionConfig}
      index="month"
      series={['production']}
      selected={selected}
      subtitle={unit}
      valueFormatter={number}
      showValueAxis
    />
  );
  const sharesChart = (title: string, roof: number) => (
    <PieChart
      title={title}
      source={source}
      data={[
        { source: 'roof', energy: roof },
        { source: 'grid', energy: household - roof },
      ]}
      config={sharesConfig}
      nameKey="source"
      valueKey="energy"
      donut
      centerLabel={de ? 'im Haus' : 'in the house'}
      valueFormatter={format}
      showLegend
      showLabels
    />
  );

  if (de) {
    return [
      {
        label: 'Ein Dach, ein Jahr',
        text: `Ein Dach mit 10 kWp in Mitteleuropa erzeugt etwa ${format(total)} im Jahr. So verteilt sich das auf die Monate.`,
        chart: productionChart('Strom vom Dach je Monat'),
      },
      {
        label: 'Der Sommer arbeitet',
        text: `Mai bis August bringen ${summerShare} % des Jahres. Vier Monate, mehr als die Hälfte.`,
        chart: productionChart('Mai bis August: mehr als die Hälfte', summer),
      },
      {
        label: 'Der Winter zählt kaum',
        text: `November bis Februar kommen zusammen auf ${winterShare} %. Genau dann, wenn das Haus am meisten braucht.`,
        chart: productionChart('November bis Februar: wenig Sonne', winter),
      },
      {
        label: 'Was das Haus braucht',
        text: `Der Haushalt verbraucht ${format(household)} im Jahr, im Winter mehr als im Sommer.`,
        chart: (
          <BarChart
            title="Erzeugt und verbraucht je Monat"
            source={source}
            data={rows}
            config={bothConfig}
            index="month"
            subtitle={unit}
            valueFormatter={number}
            showValueAxis
            showLegend
          />
        ),
      },
      {
        label: 'Überschuss und Lücke',
        text: 'Über das Jahr erzeugt das Dach mehr als das Haus braucht. Von November bis Januar bleibt trotzdem eine Lücke.',
        chart: (
          <BarChart
            title="Überschuss über null, Lücke darunter"
            source={source}
            data={rows}
            config={balanceConfig}
            index="month"
            series={['balance']}
            subtitle={unit}
            valueFormatter={number}
            showValueAxis
          />
        ),
      },
      {
        label: 'Die Sonne geht jeden Abend unter',
        text: `Ohne Speicher kommen nur ${format(direct)} des Verbrauchs direkt vom Dach. Abends und nachts kauft das Haus Strom, auch im Juni.`,
        chart: sharesChart('Ohne Speicher: ein gutes Drittel vom Dach', direct),
      },
      {
        label: 'Mit Speicher',
        text: `Eine Batterie mit 10 kWh hebt den Tagesstrom für den Abend auf: ${format(battery)} kommen jetzt vom Dach, gut zwei Drittel.`,
        chart: sharesChart('Mit Speicher: gut zwei Drittel vom Dach', battery),
      },
    ];
  }

  return [
    {
      label: 'A roof, a year',
      text: `A 10 kWp roof in Central Europe makes about ${format(total)} a year. This is how it spreads over the months.`,
      chart: productionChart('Power from the roof per month'),
    },
    {
      label: 'Summer does the work',
      text: `May to August bring ${summerShare} % of the year. Four months, more than half.`,
      chart: productionChart('May to August: more than half', summer),
    },
    {
      label: 'Winter barely counts',
      text: `November to February add up to ${winterShare} %. Just when the house needs the most.`,
      chart: productionChart('November to February: little sun', winter),
    },
    {
      label: 'What the house uses',
      text: `The household uses ${format(household)} a year, more in winter than in summer.`,
      chart: (
        <BarChart
          title="Produced and used per month"
          source={source}
          data={rows}
          config={bothConfig}
          index="month"
          subtitle={unit}
          valueFormatter={number}
          showValueAxis
          showLegend
        />
      ),
    },
    {
      label: 'Surplus and gap',
      text: 'Over the year the roof makes more than the house needs. From November to January there is a gap all the same.',
      chart: (
        <BarChart
          title="Surplus above zero, gap below"
          source={source}
          data={rows}
          config={balanceConfig}
          index="month"
          series={['balance']}
          subtitle={unit}
          valueFormatter={number}
          showValueAxis
        />
      ),
    },
    {
      label: 'The sun sets every evening',
      text: `Without storage only ${format(direct)} of what the house uses comes straight from the roof. In the evening and at night the house buys power, even in June.`,
      chart: sharesChart('Without storage: about a third from the roof', direct),
    },
    {
      label: 'With a battery',
      text: `A 10 kWh battery keeps daytime power for the evening: ${format(battery)} now come from the roof, more than two thirds.`,
      chart: sharesChart('With a battery: more than two thirds from the roof', battery),
    },
  ];
}
