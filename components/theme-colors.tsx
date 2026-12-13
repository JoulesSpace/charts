'use client';

import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { DynamicCodeBlock } from 'fumadocs-ui/components/dynamic-codeblock';
import { BarChartDemo } from '@/components/examples/bar-chart-demo';
import { PieChartDonut } from '@/components/examples/pie-chart-donut';
import { Button } from '@/components/ui/button';
import {
  type ChartColors,
  chartColorsCss,
  defaultChartColors,
  type Mode,
  setAllChartColors,
  setChartColors,
  useChartColors,
} from '@/lib/chart-colors';
import { mixedPresets, shadePresets } from '@/lib/chart-presets';
import { type Translated, useL } from '@/lib/i18n';

const modes: { mode: Mode; title: Translated }[] = [
  { mode: 'light', title: { en: 'Light', de: 'Hell' } },
  { mode: 'dark', title: { en: 'Dark', de: 'Dunkel' } },
];

/** Any CSS color as `#rrggbb`, which is what the color picker of the browser needs. */
function toHex(color: string) {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!context) return '#000000';
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
  return `#${[red, green, blue].map((part) => part.toString(16).padStart(2, '0')).join('')}`;
}

/** Writes the picked colors into the page, so every chart of the site uses them. Rendered once, in the provider. */
export function ChartColorsStyle() {
  const css = chartColorsCss(useChartColors(), true);
  return css ? <style>{css}</style> : null;
}

function Presets({ title, presets, picked }: { title: string; presets: typeof mixedPresets; picked: ChartColors }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="w-24 text-xs text-muted-foreground">{title}</span>
      {presets.map((preset) => (
        <button
          key={preset.name}
          type="button"
          aria-pressed={JSON.stringify(picked) === JSON.stringify(preset.colors)}
          onClick={() => setAllChartColors(preset.colors)}
          className="flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-colors hover:bg-accent aria-pressed:border-foreground"
        >
          <span className="flex overflow-hidden rounded-sm">
            {preset.colors.light.map((color) => (
              <span key={color} className="h-3 w-1.5" style={{ background: color }} />
            ))}
          </span>
          {preset.name}
        </button>
      ))}
    </div>
  );
}

/**
 * The five chart colors of light and of dark mode, side by side: shown on two charts, editable, and used by
 * every chart of the site right away. The CSS below shows the tokens of both modes as they are now; it is
 * what a visitor copies into their own project.
 */
export function ThemeColors() {
  const l = useL();
  const picked = useChartColors();
  // the colors of both modes as they are now: the picked ones, else the defaults
  const colors = { ...defaultChartColors, ...picked };
  const key = JSON.stringify(colors);
  // the same colors as #rrggbb for the pickers; converting needs a canvas, so it happens in the browser
  const [hex, setHex] = useState<Required<ChartColors>>({ light: [], dark: [] });

  useEffect(() => {
    const now = JSON.parse(key) as Required<ChartColors>;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the conversion uses a canvas, which only exists in the browser
    setHex({ light: now.light.map(toHex), dark: now.dark.map(toHex) });
  }, [key]);

  return (
    <div className="not-prose my-6 flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Presets title={l({ en: 'Mixed colors', de: 'Gemischte Farben' })} presets={mixedPresets} picked={picked} />
        <Presets title={l({ en: 'One color', de: 'Eine Farbe' })} presets={shadePresets} picked={picked} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {modes.map(({ mode, title }) => (
          // the class sets the tokens of that mode for everything inside, whatever the mode of the page
          <div key={mode} className={`${mode} flex flex-col gap-4 rounded-xl border bg-background p-4 text-foreground`}>
            <p className="text-sm font-medium">{l(title)}</p>
            <div className="grid grid-cols-5 gap-1.5">
              {colors[mode].map((color, index) => (
                <input
                  key={index}
                  type="color"
                  aria-label={`${l(title)} --chart-${index + 1}`}
                  title={`--chart-${index + 1}`}
                  value={hex[mode][index] ?? '#000000'}
                  onChange={(event) => {
                    const next = [...colors[mode]];
                    next[index] = event.target.value;
                    setChartColors(mode, next);
                  }}
                  className="h-9 w-full cursor-pointer rounded-md border bg-transparent p-0.5"
                />
              ))}
            </div>
            <BarChartDemo showLegend={false} />
            <PieChartDonut showLegend={false} className="mx-auto aspect-square max-h-48 w-full" />
          </div>
        ))}
      </div>
      <div className="flex items-start justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {l({
            en: 'Pick a preset or change single colors. Your colors stay in this browser and apply to every chart of these docs.',
            de: 'Wähle eine Vorlage oder ändere einzelne Farben. Deine Farben bleiben in diesem Browser und gelten für jedes Diagramm dieser Doku.',
          })}
        </p>
        {picked.light || picked.dark ? (
          <Button size="sm" variant="outline" onClick={() => setAllChartColors(undefined)}>
            <RotateCcw />
            {l({ en: 'Reset', de: 'Zurücksetzen' })}
          </Button>
        ) : null}
      </div>
      {/* the same highlighted code block as in the rest of the docs, with its own copy button */}
      <DynamicCodeBlock lang="css" code={chartColorsCss(colors)} />
    </div>
  );
}
