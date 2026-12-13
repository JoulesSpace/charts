'use client';

import { useSyncExternalStore } from 'react';

/** The chart colors a visitor picked on the theming page, per color mode. Kept in the browser only. */
export type ChartColors = { light?: string[]; dark?: string[] };
export type Mode = keyof ChartColors;

/** The colors of the site's own theme. Keep in sync with `--chart-1` to `--chart-5` in `app/global.css`. */
export const defaultChartColors: Required<ChartColors> = {
  light: ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4'],
  dark: ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181'],
};

const storageKey = 'chart-colors';
const empty: ChartColors = {};
const listeners = new Set<() => void>();
let cached: { raw: string | null; value: ChartColors } = { raw: null, value: empty };

function read(): ChartColors {
  const raw = localStorage.getItem(storageKey);
  // the same object as long as the stored text is the same, so React sees no change
  if (raw !== cached.raw) {
    try {
      cached = { raw, value: raw ? (JSON.parse(raw) as ChartColors) : empty };
    } catch {
      cached = { raw, value: empty };
    }
  }
  return cached.value;
}

function write(colors: ChartColors) {
  if (colors.light || colors.dark) localStorage.setItem(storageKey, JSON.stringify(colors));
  else localStorage.removeItem(storageKey);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/** The picked colors; empty on the server and until the page has loaded in the browser. */
export function useChartColors() {
  return useSyncExternalStore(subscribe, read, () => empty);
}

/** Set the five chart colors of one mode, or remove them with `undefined`. */
export function setChartColors(mode: Mode, colors: string[] | undefined) {
  const next = { ...read() };
  if (colors) next[mode] = colors;
  else delete next[mode];
  write(next);
}

/** Set the colors of both modes at once, for example from a preset; `undefined` goes back to the defaults. */
export function setAllChartColors(colors: Required<ChartColors> | undefined) {
  write(colors ?? {});
}

/**
 * The colors as CSS that sets the theme tokens. `islands` also sets them inside a `.light` element, which the
 * site needs to show light mode on a dark page; leave it out for CSS a visitor copies.
 */
export function chartColorsCss({ light, dark }: ChartColors, islands = false) {
  const block = (selector: string, colors: string[]) =>
    `${selector} {\n${colors.map((color, index) => `  --chart-${index + 1}: ${color};`).join('\n')}\n}`;

  return [light && block(islands ? ':root, .light' : ':root', light), dark && block('.dark', dark)]
    .filter(Boolean)
    .join('\n\n');
}
