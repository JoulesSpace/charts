'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Info, Sparkles, Wand2, XCircle } from 'lucide-react';
import { DynamicCodeBlock } from 'fumadocs-ui/components/dynamic-codeblock';
import { Button } from '@/components/ui/button';
import { contrast, deficiencies, simulateHex, type Vision } from '@/lib/chart-color';
import { setAllChartColors } from '@/lib/chart-colors';
import {
  applyFix,
  checkTheme,
  fixTheme,
  generatePalette,
  paletteWarningText,
  themeToCss,
  type ChartTheme,
  type PaletteWarning,
  type ThemeMode,
} from '@/lib/chart-palette';
import { detectFormat, importPalette, type ImportFormat } from '@/lib/chart-palette-import';
import { type Translated, useL, useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

// sample inputs, one per format
const samples: { format: ImportFormat; label: Translated; text: string }[] = [
  {
    format: 'shadcn',
    label: { en: 'shadcn CSS', de: 'shadcn-CSS' },
    text: `:root {
  --background: oklch(1 0 0);
  --chart-1: oklch(0.6 0.19 260);
  --chart-2: oklch(0.7 0.17 50);
  --chart-3: oklch(0.65 0.15 160);
  --chart-4: oklch(0.8 0.16 85);
  --chart-5: oklch(0.6 0.2 330);
}

.dark {
  --background: oklch(0.145 0 0);
  --chart-1: oklch(0.68 0.17 260);
  --chart-2: oklch(0.72 0.16 50);
}`,
  },
  { format: 'tailwind', label: { en: 'Tailwind names', de: 'Tailwind-Namen' }, text: 'indigo-600, rose-500, teal-600, amber-500, sky-600' },
  {
    format: 'tokens',
    label: { en: 'Design tokens', de: 'Design-Tokens' },
    text: JSON.stringify(
      {
        color: { $type: 'color', brand: { 500: { $value: '#7c3aed' }, 600: { $value: '#6d28d9' } } },
        light: { chart: { $type: 'color', 1: { $value: '{color.brand.600}' }, 2: { $value: '#ea580c' }, 3: { $value: '#0d9488' } } },
        dark: { chart: { $type: 'color', 1: { $value: '#a78bfa' }, 2: { $value: '#fb923c' }, 3: { $value: '#2dd4bf' } } },
      },
      null,
      2,
    ),
  },
  { format: 'list', label: { en: 'Hex list', de: 'Hex-Liste' }, text: '#1f6feb #f0883e #3fb950 #d29922 #db61a2' },
];

const formatNames: Record<ImportFormat, Translated> = {
  shadcn: { en: 'shadcn / tweakcn CSS', de: 'shadcn-/tweakcn-CSS' },
  tailwind: { en: 'Tailwind', de: 'Tailwind' },
  tokens: { en: 'Design tokens JSON', de: 'Design-Tokens-JSON' },
  list: { en: 'Colour list', de: 'Farbliste' },
};

const visionNames: Record<Vision, Translated> = {
  normal: { en: 'Full colour vision', de: 'Normales Farbsehen' },
  protanopia: { en: 'Protanopia', de: 'Protanopie' },
  deuteranopia: { en: 'Deuteranopia', de: 'Deuteranopie' },
  tritanopia: { en: 'Tritanopia', de: 'Tritanopie' },
};

const icons = { error: XCircle, warning: AlertTriangle, info: Info };

/** The colours of one mode on its page and card background, under each kind of colour vision. */
function ModePreview({ theme, mode }: { theme: ChartTheme; mode: ThemeMode }) {
  const l = useL();
  const t = theme[mode];
  const colors = t.categorical.slice(0, 8);

  return (
    <div className="flex flex-col gap-3 rounded-xl border p-4" style={{ background: t.background, color: t.foreground }}>
      <p className="text-sm font-medium">{mode === 'light' ? l({ en: 'Light', de: 'Hell' }) : l({ en: 'Dark', de: 'Dunkel' })}</p>
      {(['normal', ...deficiencies] as Vision[]).map((vision) => (
        <div key={vision} className="grid gap-1">
          <span className="text-[11px] opacity-70">{l(visionNames[vision])}</span>
          <div className="flex gap-1">
            {colors.map((color, index) => (
              <span
                key={index}
                title={`--chart-${index + 1}: ${color}`}
                className="h-6 flex-1 rounded-sm"
                style={{ background: simulateHex(color, vision) }}
              />
            ))}
          </div>
        </div>
      ))}
      {/* the same colours on the card surface, with their contrast */}
      <div className="grid gap-1 rounded-lg p-2" style={{ background: t.card ?? t.background }}>
        <span className="text-[11px] opacity-70">{l({ en: 'On a card, contrast', de: 'Auf einer Karte, Kontrast' })}</span>
        <div className="flex gap-1">
          {colors.map((color, index) => {
            const ratio = Math.min(contrast(color, t.background), contrast(color, t.card ?? t.background));
            return (
              <span key={index} className="flex flex-1 flex-col items-center gap-0.5">
                <span className="h-4 w-full rounded-sm" style={{ background: color }} />
                <span className={cn('font-mono text-[10px] tabular-nums', ratio < 3 && 'font-semibold text-red-500')}>
                  {ratio.toFixed(1)}
                </span>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * Paste a palette in any format, or generate one from a brand colour; see it in light and dark mode, under
 * colour-vision deficiencies and on page and card background; fix what the checks flag; copy the CSS variables.
 */
export function PaletteImporter() {
  const l = useL();
  const language = useLanguage();
  const [source, setSource] = useState<'import' | 'generate'>('import');
  const [text, setText] = useState(samples[0].text);
  const [brand, setBrand] = useState('#2a78d6');
  const [fixed, setFixed] = useState<ChartTheme | null>(null);
  const [full, setFull] = useState(false);
  const [applied, setApplied] = useState(false);

  const format = detectFormat(text);
  const result = useMemo(() => {
    if (source === 'generate') {
      const generated = generatePalette(brand);
      return { theme: generated.theme, warnings: [] as PaletteWarning[] };
    }
    const imported = importPalette(text);
    // only notes from reading the input; the checks run below on the theme as it is now
    return { theme: imported.theme, warnings: imported.warnings.filter((warning) => warning.code.startsWith('import-')) };
  }, [source, text, brand]);

  const theme = fixed ?? result.theme;
  const warnings = [...result.warnings, ...checkTheme(theme)];
  const fixable = warnings.some((warning) => warning.fix);
  const css = themeToCss(theme, { categoricalOnly: !full });

  const edit = (next: () => void) => {
    next();
    setFixed(null);
    setApplied(false);
  };

  return (
    <div className="not-prose my-6 flex flex-col gap-4">
      <div role="tablist" className="flex gap-1 self-start rounded-md border p-0.5">
        {(['import', 'generate'] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={source === value}
            onClick={() => edit(() => setSource(value))}
            className={cn(
              'rounded-sm px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground',
              source === value && 'bg-accent text-foreground',
            )}
          >
            {value === 'import' ? l({ en: 'Import', de: 'Importieren' }) : l({ en: 'From a brand colour', de: 'Aus einer Markenfarbe' })}
          </button>
        ))}
      </div>

      {source === 'import' ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">{l({ en: 'Try', de: 'Probiere' })}</span>
            {samples.map((sample) => (
              <Button key={sample.format} size="sm" variant="outline" className="h-7" onClick={() => edit(() => setText(sample.text))}>
                {l(sample.label)}
              </Button>
            ))}
          </div>
          <textarea
            aria-label={l({ en: 'Your palette', de: 'Deine Palette' })}
            value={text}
            onChange={(event) => edit(() => setText(event.target.value))}
            spellCheck={false}
            rows={8}
            className="w-full rounded-lg border bg-transparent p-3 font-mono text-xs leading-relaxed focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            placeholder=":root { --chart-1: … }  ·  blue-600, rose-500  ·  { tokens }  ·  #2a78d6 #eb6834"
          />
          <p className="text-xs text-muted-foreground">
            {l({ en: 'Read as', de: 'Gelesen als' })}: <span className="font-medium text-foreground">{l(formatNames[format])}</span>
          </p>
        </div>
      ) : (
        <label className="flex items-center gap-3 text-sm">
          <input
            type="color"
            value={brand}
            onChange={(event) => edit(() => setBrand(event.target.value))}
            className="h-9 w-14 cursor-pointer rounded-md border bg-transparent p-0.5"
          />
          <span className="font-mono text-xs">{brand}</span>
          <span className="text-muted-foreground">
            {l({
              en: 'Five series colours, ramps and roles, fitted to light and dark and checked.',
              de: 'Fünf Reihenfarben, Skalen und Rollen, passend für hell und dunkel und geprüft.',
            })}
          </span>
        </label>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <ModePreview theme={theme} mode="light" />
        <ModePreview theme={theme} mode="dark" />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium">
            {warnings.length
              ? l({ en: `${warnings.length} findings`, de: `${warnings.length} Hinweise` })
              : l({ en: 'All checks pass', de: 'Alle Prüfungen bestanden' })}
          </p>
          {fixable ? (
            <Button size="sm" variant="outline" className="h-7" onClick={() => setFixed(fixTheme(theme).theme)}>
              <Wand2 />
              {l({ en: 'Fix all', de: 'Alles beheben' })}
            </Button>
          ) : null}
        </div>
        {warnings.length ? (
          <ul className="flex flex-col gap-1.5">
            {warnings.map((warning, index) => {
              const Icon = icons[warning.level];
              return (
                <li key={index} className="flex items-start gap-2 rounded-md border px-3 py-2 text-xs leading-relaxed">
                  <Icon
                    className={cn(
                      'mt-0.5 size-3.5 shrink-0',
                      warning.level === 'error' ? 'text-red-500' : warning.level === 'warning' ? 'text-amber-500' : 'text-muted-foreground',
                    )}
                  />
                  <span className="flex-1">{paletteWarningText(warning, language)}</span>
                  {warning.fix ? (
                    <button
                      type="button"
                      onClick={() => setFixed(applyFix(theme, warning.fix!))}
                      className="shrink-0 font-medium underline underline-offset-2 hover:text-foreground"
                    >
                      {l({ en: 'Apply', de: 'Anwenden' })}
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <input type="checkbox" checked={full} onChange={(event) => setFull(event.target.checked)} />
          {l({
            en: 'Also ramps and roles (--chart-seq-*, --chart-div-*, --chart-positive, ...)',
            de: 'Auch Skalen und Rollen (--chart-seq-*, --chart-div-*, --chart-positive, ...)',
          })}
        </label>
        <Button
          size="sm"
          variant="outline"
          className="h-7"
          onClick={() => {
            setAllChartColors({ light: theme.light.categorical.slice(0, 5), dark: theme.dark.categorical.slice(0, 5) });
            setApplied(true);
          }}
        >
          {applied ? <Check /> : <Sparkles />}
          {l({ en: 'Use on this site', de: 'Auf dieser Seite nutzen' })}
        </Button>
      </div>
      <DynamicCodeBlock lang="css" code={css} />
    </div>
  );
}
