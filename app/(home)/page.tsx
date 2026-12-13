'use client';

import Link from 'next/link';
import { DataGridDemo } from '@/components/demos/data-grid-demo';
import { HomeShowcase } from '@/components/home-showcase';
import { AgentPrompt } from '@/components/agent-prompt';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { charts } from '@/lib/charts';
import { useL } from '@/lib/i18n';

export default function HomePage() {
  const l = useL();

  return (
    <div className="container-wrapper flex flex-1 flex-col gap-12 pb-16">
      <section className="flex flex-col items-center gap-2 py-8 text-center md:py-16 lg:py-20 xl:gap-4">
        <h1 className="max-w-3xl text-3xl font-semibold tracking-tight text-balance lg:leading-[1.1] xl:text-5xl xl:tracking-tighter">
          {l({
            en: 'Charts you own, built on shadcn/ui',
            de: 'Diagramme, die dir gehören, gebaut auf shadcn/ui',
          })}
        </h1>
        <p className="max-w-2xl text-base text-balance text-foreground sm:text-lg">
          {l({
            en: 'Beautiful, responsive charts you just drop into your project like shadcn/ui components.',
            de: 'Schöne, responsive Diagramme, die du einfach wie shadcn/ui-Komponenten in dein Projekt legst.',
          })}
        </p>
        <div className="flex w-full items-center justify-center gap-2 pt-2">
          <Button asChild size="sm">
            <Link href="/docs">{l({ en: 'Get Started', de: 'Loslegen' })}</Link>
          </Button>
          <Button asChild size="sm" variant="ghost">
            <Link href="/docs/charts">{l({ en: 'Browse Charts', de: 'Diagramme ansehen' })}</Link>
          </Button>
        </div>
      </section>

      <HomeShowcase>
        {(dataset) => (
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {charts.map(({ name, title, description, href, demo: Demo }) => (
            <Card key={name} className="relative transition-colors hover:border-foreground/25">
              <CardHeader>
                <CardTitle>
                  {/* the whole card is the link; the chart stays hoverable above it */}
                  <Link href={href} className="after:absolute after:inset-0">
                    {l(title)}
                  </Link>
                </CardTitle>
                <CardDescription>{l(description)}</CardDescription>
              </CardHeader>
              {/* chart and its loading placeholder get the same box, so nothing jumps when the chart takes over */}
              <CardContent className="relative z-10 mt-auto **:data-[slot=chart]:aspect-[4/3] **:data-[slot=chart]:max-h-none **:data-[slot=chart-skeleton]:aspect-[4/3] **:data-[slot=chart-skeleton]:max-h-none">
                {/* the chart's part of the data set in the middle of the strip; without one, the example's own sample */}
                  <Demo {...dataset.props?.[name.replace('-chart', '')]} />
              </CardContent>
            </Card>
          ))}
        </section>
        )}
      </HomeShowcase>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex flex-col gap-1">
            <h2 className="text-2xl font-semibold tracking-tight">
              {l({ en: 'Tables for the numbers', de: 'Tabellen für die Zahlen' })}
            </h2>
            <p className="text-muted-foreground">
              {l({
                en: 'Edit, filter and sort the data behind your charts like in a spreadsheet.',
                de: 'Bearbeite, filtere und sortiere die Daten hinter deinen Diagrammen wie in einer Tabellenkalkulation.',
              })}
            </p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href="/docs/tables">{l({ en: 'Browse Tables', de: 'Tabellen ansehen' })}</Link>
          </Button>
        </div>
        <DataGridDemo toolbar select actions height={380} />
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-semibold tracking-tight">
            {l({ en: 'Use it with your AI agent', de: 'Mit deinem KI-Agenten nutzen' })}
          </h2>
          <p className="text-muted-foreground">
            {l({
              en: 'Paste this prompt into your coding agent and tell it which data to chart.',
              de: 'Füge diesen Prompt in deinen Coding-Agenten ein und sag ihm, welche Daten er darstellen soll.',
            })}
          </p>
        </div>
        <AgentPrompt />
      </section>
    </div>
  );
}
