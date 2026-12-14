/** The props of a chart that the docs let you change live, with the default the chart itself uses. */
export type Control =
  | { prop: string; type: 'boolean'; default: boolean }
  | { prop: string; type: 'select'; options: string[]; default: string }
  | { prop: string; type: 'text'; default: string }
  | { prop: string; type: 'number'; default?: number; min?: number; max?: number; step?: number };

const curve: Control = {
  prop: 'curve',
  type: 'select',
  options: ['linear', 'monotone', 'natural', 'step'],
  default: 'monotone',
};

const strokeWidth: Control = { prop: 'strokeWidth', type: 'number', default: 2, min: 0, max: 8, step: 0.5 };
const fillOpacity: Control = { prop: 'fillOpacity', type: 'number', default: 0.4, min: 0, max: 1, step: 0.1 };

const toggle = (prop: string, value = false): Control => ({ prop, type: 'boolean', default: value });

const axes = (showValueAxis = false) => [
  toggle('showGrid', true),
  toggle('showLegend'),
  toggle('showIndexAxis', true),
  toggle('showValueAxis', showValueAxis),
];

/** How races and maps over time move: 0 s hold flows continuously, above 0 holds at every step. */
const raceTiming: Control[] = [
  { prop: 'hold', type: 'number', default: 0, min: 0, max: 3, step: 0.1 },
  { prop: 'transition', type: 'number', default: 0.8, min: 0.1, max: 3, step: 0.1 },
  {
    prop: 'easing',
    type: 'select',
    options: ['auto', 'linear', 'ease', 'cubic-in-out', 'cubic-out', 'back-out', 'spring'],
    default: 'auto',
  },
];

/** Text and states every chart shares (see components/charts/chart-frame.tsx). */
const frame: Control[] = [
  { prop: 'title', type: 'text', default: '' },
  { prop: 'source', type: 'text', default: '' },
  toggle('loading'),
];

/** By chart, in the order of the props table. Keep in sync with the props of `components/charts/`. */
export const controls: Record<string, Control[]> = {
  area: [
    { prop: 'stack', type: 'select', options: ['none', 'stacked', 'percent'], default: 'none' },
    curve,
    toggle('gradient'),
    toggle('showDots'),
    strokeWidth,
    fillOpacity,
    ...axes(),
    ...frame,
  ],
  bar: [
    { prop: 'orientation', type: 'select', options: ['vertical', 'horizontal'], default: 'vertical' },
    toggle('stacked'),
    toggle('showLabels'),
    { prop: 'radius', type: 'number', default: 6, min: 0, max: 24, step: 1 },
    ...axes(),
    ...frame,
  ],
  line: [
    curve,
    toggle('showDots'),
    strokeWidth,
    toggle('showLabels'),
    { prop: 'errorStyle', type: 'select', options: ['bars', 'band'], default: 'bars' },
    ...axes(),
    ...frame,
  ],
  pie: [
    toggle('donut'),
    { prop: 'centerLabel', type: 'text', default: '' },
    toggle('showLabels'),
    toggle('showLegend'),
    ...frame,
  ],
  radar: [
    { prop: 'grid', type: 'select', options: ['polygon', 'circle', 'none'], default: 'polygon' },
    toggle('filled', true),
    toggle('showDots'),
    strokeWidth,
    fillOpacity,
    toggle('showLegend'),
    ...frame,
  ],
  radial: [
    { prop: 'max', type: 'number' },
    { prop: 'centerValue', type: 'text', default: '' },
    { prop: 'centerLabel', type: 'text', default: '' },
    toggle('showTrack', true),
    toggle('showLabels'),
    toggle('showLegend'),
    ...frame,
  ],
  composed: [curve, strokeWidth, ...axes(true), ...frame],
  scatter: [toggle('showGrid', true), toggle('showLegend'), ...frame],
  'bar-race': [
    ...raceTiming,
    { prop: 'rankTransition', type: 'number', default: 0.5, min: 0, max: 2, step: 0.1 },
    { prop: 'rankOvershoot', type: 'number', default: 0, min: 0, max: 1, step: 0.05 },
    { prop: 'top', type: 'number', default: 10, min: 1, max: 20, step: 1 },
    { prop: 'highlight', type: 'select', options: ['leader', 'all'], default: 'leader' },
    toggle('loop'),
    toggle('controls', true),
    ...frame,
  ],
  'line-race': [
    ...raceTiming,
    { prop: 'curve', type: 'select', options: ['linear', 'monotone', 'step'], default: 'monotone' },
    { prop: 'yDomain', type: 'select', options: ['fixed', 'grow', 'ease'], default: 'fixed' },
    { prop: 'interpolation', type: 'select', options: ['realtime', 'precomputed'], default: 'realtime' },
    { prop: 'smoothing', type: 'number', default: 1, min: 1, max: 9, step: 2 },
    { prop: 'highlight', type: 'select', options: ['leader', 'all'], default: 'leader' },
    toggle('loop'),
    toggle('controls', true),
    ...frame,
  ],
  'tile-map': [...raceTiming, { prop: 'noteHold', type: 'number', default: 1, min: 0, max: 4, step: 0.25 }, toggle('loop'), toggle('controls', true), ...frame],
};
