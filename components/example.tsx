'use client';

import { type FormEvent, isValidElement, type ReactNode, useMemo, useRef, useState } from 'react';
import { createColumnHelper } from '@tanstack/react-table';
import { cn } from 'cn';
import { Check, Copy, Plus, RotateCcw, SlidersHorizontal, Table2 } from 'lucide-react';
import { DataGrid } from '@/components/data-grid/data-grid';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ChartConfig } from '@/components/ui/chart';
import { useDataGrid } from '@/hooks/use-data-grid';
import type { DataGridFeatures } from '@/lib/data-grid-features';
import { type Control, controls } from '@/lib/controls';
import type { ExampleEntry, ExampleRow } from '@/lib/examples';
import { numberFormats } from '@/lib/column-format';
import { localizedProps, localizedRows } from '@/lib/example-texts';
import { examples } from '@/lib/examples.generated';
import { examplesGerman } from '@/lib/examples-german';
import { useL, useLanguage } from '@/lib/i18n';

type Tab = 'preview' | 'code';

/** A value as it is written in the example files: `{ month: "Jan", desktop: 186, error: [8, 3] }`. */
function toSource(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(toSource).join(', ')}]`;
  if (value && typeof value === 'object') {
    const fields = Object.entries(value)
      .filter(([, field]) => field !== undefined)
      .map(([key, field]) => `${/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)}: ${toSource(field)}`);
    return `{ ${fields.join(', ')} }`;
  }
  return JSON.stringify(value) ?? 'null';
}

/** The code of an example with its sample rows replaced by `rows`. */
function withRows(code: string, rows: ExampleRow[]) {
  const marker = 'export const sample = ';
  const start = code.indexOf(marker);
  // the sample ends at the first closing bracket that is followed by an empty line
  const end = code.indexOf(']\n\n', start);
  if (start === -1 || end === -1) return code;

  const source = `[\n${rows.map((row) => `  ${toSource(row)},`).join('\n')}\n]`;
  return code.slice(0, start + marker.length) + source + code.slice(end + 1);
}

type Props = Record<string, unknown>;

/**
 * The props an example passes to its chart. An example is a plain function that returns one chart element,
 * so calling it gives that element and its props without rendering anything.
 */
export function propsOf(example: ExampleEntry): Props {
  try {
    const element = (example.component as (props: Props) => ReactNode)({});
    return isValidElement<Props>(element) ? element.props : {};
  } catch {
    return {};
  }
}

/** A prop as it is written in JSX: `stacked`, `showGrid={false}`, `curve="step"`, `radius={4}`. */
function toAttribute(prop: string, value: unknown) {
  if (value === true) return prop;
  if (typeof value === 'string') return `${prop}=${JSON.stringify(value)}`;
  return `${prop}={${toSource(value)}}`;
}

/** JSX without the attribute `prop`, written as `prop`, `prop="..."` or `prop={...}` (also over several lines). */
function withoutAttribute(jsx: string, prop: string) {
  const match = new RegExp(`\\s+${prop}(?=[=\\s]|$)`).exec(jsx);
  if (!match) return jsx;
  let end = match.index + match[0].length;

  if (jsx[end] === '=') {
    if (jsx[end + 1] === '"') {
      end = jsx.indexOf('"', end + 2) + 1;
    } else {
      // walk to the brace that closes the value
      let depth = 0;
      do {
        end++;
        if (jsx[end] === '{') depth++;
        if (jsx[end] === '}') depth--;
      } while (depth > 0 && end < jsx.length);
      end++;
    }
  }
  return jsx.slice(0, match.index) + jsx.slice(end);
}

/** The code of an example with `changes` written into the chart element, replacing what was there. */
function withProps(code: string, changes: Props) {
  const spread = code.lastIndexOf('{...props}');
  if (spread === -1) return code;
  let head = code.slice(0, spread);
  const tail = code.slice(spread);
  // one attribute per line, or all on the line of the element
  const separator = /\n\s*$/.test(head) ? head.match(/\n\s*$/)![0] : ' ';
  head = head.replace(/\s+$/, '');

  for (const [prop, value] of Object.entries(changes)) {
    head = withoutAttribute(head, prop);
    if (value !== undefined && value !== '') head += separator + toAttribute(prop, value);
  }
  return head + separator + tail;
}

/** The code of an example with its `config` replaced. */
function withConfig(code: string, config: ChartConfig) {
  const marker = 'const config = ';
  const start = code.indexOf(marker);
  const end = code.indexOf('} satisfies ChartConfig', start);
  if (start === -1 || end === -1) return code;

  const entries = Object.entries(config).map(([key, entry]) => `  ${toSource({ [key]: entry }).slice(2, -2)},`);
  return code.slice(0, start + marker.length) + `{\n${entries.join('\n')}\n` + code.slice(end);
}

/** Charts that draw one series per config key, so a new column becomes a new series. */
const seriesCharts = ['area', 'bar', 'line', 'radar', 'composed'];

const tokens = [1, 2, 3, 4, 5].map((index) => `var(--chart-${index})`);

/** The `config` of an example as controls: a label per key, and a color where the key has one. */
function ConfigControls({ config, onChange }: { config: ChartConfig; onChange: (config: ChartConfig) => void }) {
  const l = useL();
  const set = (key: string, entry: object) => onChange({ ...config, [key]: { ...config[key], ...entry } });

  return (
    <div className="flex flex-col gap-1 border-t pt-3">
      <p className="text-xs font-medium text-muted-foreground">config</p>
      {Object.entries(config).map(([key, entry]) => (
        <div key={key} className="flex min-h-9 flex-wrap items-center gap-x-4 gap-y-1">
          <span className="w-20 truncate font-mono text-xs">{key}</span>
          <Input
            aria-label={l({ en: `Label of ${key}`, de: `Beschriftung von ${key}` })}
            value={typeof entry.label === 'string' ? entry.label : ''}
            onChange={(event) => set(key, { label: event.target.value })}
            className="h-7 w-36 text-xs"
          />
          {'color' in entry && entry.color ? (
            <div className="ml-auto flex items-center gap-1.5">
              {tokens.map((token) => (
                <button
                  key={token}
                  type="button"
                  title={token}
                  aria-label={token}
                  aria-pressed={entry.color === token}
                  onClick={() => set(key, { color: token })}
                  className="size-5 rounded-full ring-offset-2 ring-offset-background aria-pressed:ring-2 aria-pressed:ring-foreground"
                  style={{ background: token }}
                />
              ))}
              {/* any other color: the picker of the browser */}
              <input
                type="color"
                aria-label={l({ en: `Custom color of ${key}`, de: `Eigene Farbe von ${key}` })}
                value={/^#[0-9a-f]{6}$/i.test(entry.color) ? entry.color : '#888888'}
                onChange={(event) => set(key, { color: event.target.value })}
                className="size-6 cursor-pointer rounded border bg-transparent p-0"
              />
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/**
 * A few choices side by side with the current one marked. With two choices the whole control is one button
 * that flips to the other one, wherever it is clicked; with more, each choice is its own button.
 */
function Segments({
  id,
  options,
  value,
  onChange,
}: {
  id: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  const segment =
    'flex-1 rounded-sm px-1 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors data-[current=true]:bg-accent data-[current=true]:text-foreground';
  const frame = 'flex h-7 w-44 rounded-md border p-0.5';

  if (options.length === 2) {
    const other = options.find((option) => option.value !== value) ?? options[0];

    return (
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={value === options[0].value}
        onClick={() => onChange(other.value)}
        className={cn(frame, 'cursor-pointer hover:border-foreground/30')}
      >
        {options.map((option) => (
          <span key={option.value} data-current={option.value === value} className={cn(segment, 'flex items-center justify-center')}>
            {option.label}
          </span>
        ))}
      </button>
    );
  }

  return (
    <div id={id} role="radiogroup" className={frame}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          data-current={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(segment, 'hover:text-foreground')}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/**
 * A number field that keeps what was typed ("0.", "", "-") and only reports complete numbers, so the value
 * coming back from outside never rewrites a number that is still being typed.
 */
function NumberField({
  value,
  onChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange'> & {
  value: number | undefined;
  onChange: (value: number | undefined) => void;
}) {
  const [typed, setTyped] = useState({ text: value === undefined ? '' : String(value), value });
  // the value changed from outside (for example by Reset): show it
  if (typed.value !== value) setTyped({ text: value === undefined ? '' : String(value), value });

  return (
    <Input
      {...props}
      type="number"
      value={typed.text}
      onChange={(event) => {
        const text = event.target.value;
        const next = text.trim() === '' || !Number.isFinite(Number(text)) ? undefined : Number(text);
        // an unfinished number keeps the last complete one
        setTyped({ text, value: next ?? value });
        if (next !== undefined && next !== value) onChange(next);
      }}
    />
  );
}

/** The live controls of an example: one row per prop, like the controls panel of a component workbench. */
function Controls({
  list,
  values,
  onChange,
  config,
  onConfigChange,
}: {
  list: Control[];
  values: Props;
  onChange: (prop: string, value: unknown) => void;
  /** The example's `config`; shown below the props under its own title. */
  config?: ChartConfig;
  onConfigChange: (config: ChartConfig) => void;
}) {
  const l = useL();
  const onOff = [
    { value: 'true', label: l({ en: 'On', de: 'An' }) },
    { value: 'false', label: l({ en: 'Off', de: 'Aus' }) },
  ];

  return (
    <div className="flex flex-col gap-3 rounded-xl border px-4 py-3">
      <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
        {list.map((control) => {
          const value = values[control.prop] ?? control.default;
          const id = `control-${control.prop}`;
          // a control that is not a form field has no label to point at
          const field = control.type === 'text' || control.type === 'number' || (control.type === 'select' && control.options.length > 3);

          return (
            <div key={control.prop} className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <label htmlFor={field ? id : undefined} className="font-mono text-xs">
                {control.prop}
              </label>
              {control.type === 'boolean' ? (
                <Segments
                  id={id}
                  options={onOff}
                  value={String(Boolean(value))}
                  onChange={(next) => onChange(control.prop, next === 'true')}
                />
              ) : control.type === 'select' && control.options.length <= 3 ? (
                // few choices: all visible at once, no menu to open
                <Segments
                  id={id}
                  options={control.options.map((option) => ({ value: option, label: option }))}
                  value={String(value)}
                  onChange={(next) => onChange(control.prop, next)}
                />
              ) : control.type === 'select' ? (
                <Select value={String(value)} onValueChange={(next) => onChange(control.prop, next)}>
                  <SelectTrigger id={id} size="sm" className="h-7 w-44 font-mono text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {control.options.map((option) => (
                      <SelectItem key={option} value={option} className="font-mono text-xs">
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : control.type === 'number' ? (
                <NumberField
                  id={id}
                  value={typeof value === 'number' ? value : undefined}
                  onChange={(next) => onChange(control.prop, next)}
                  min={control.min}
                  max={control.max}
                  step={control.step}
                  className="h-7 w-44 font-mono text-xs"
                />
              ) : (
                <Input
                  id={id}
                  value={value === undefined ? '' : String(value)}
                  // an empty field removes the prop
                  onChange={(event) => onChange(control.prop, event.target.value === '' ? undefined : event.target.value)}
                  className="h-7 w-44 font-mono text-xs"
                />
              )}
            </div>
          );
        })}
      </div>
      {config ? <ConfigControls config={config} onChange={onConfigChange} /> : null}
    </div>
  );
}

const columnHelper = createColumnHelper<DataGridFeatures, ExampleRow>();

/** A value that is being typed into a cell and is not committed to the grid yet. */
type Draft = { row: number; key: string; value: string | number };

/**
 * The rows of an example as an editable grid. Fields that are not text or numbers stay as they are.
 * `onDraft` reports valid input while it is typed, so the chart can follow before Enter is pressed.
 */
function DataEditor({
  rows,
  sample,
  onChange,
  onDraft,
  onAddColumn,
}: {
  rows: ExampleRow[];
  /** The rows the example ships with; they decide which columns hold text and which numbers. */
  sample: ExampleRow[];
  onChange: (rows: ExampleRow[]) => void;
  onDraft: (draft: Draft | null) => void;
  /** Adds a number field to every row; left out where a new column would not be drawn. */
  onAddColumn?: () => void;
}) {
  const l = useL();
  // The type of a column comes from the example's own sample, so it stays whatever is typed into a cell
  // (text in a number cell, an emptied cell). Columns added later hold numbers.
  const original = sample[0] ?? {};
  const typeOf = (key: string) => (key in original ? typeof original[key] : 'number');
  const keys = [...new Set([...Object.keys(original), ...rows.flatMap((row) => Object.keys(row))])];
  const shape = keys
    .filter((key) => ['string', 'number'].includes(typeOf(key)))
    .map((key) => `${key}:${typeOf(key)}`)
    .join(',');
  // years and ids show as written ("1958"), amounts with the grouping of the language ("3.685.265")
  const formats = useMemo(() => numberFormats(sample), [sample]);

  const columns = useMemo(
    () =>
      columnHelper.columns(
        shape
          .split(',')
          .filter(Boolean)
          .map((field) => {
            const [key, type] = field.split(':');
            return columnHelper.accessor((row) => row[key], {
              id: key,
              header: key,
              minSize: 120,
              meta: type === 'number' ? { label: key, variant: 'number', format: formats[key] } : { label: key, variant: 'text' },
            });
          }),
      ),
    [shape, formats],
  );

  const { table, ...dataGridProps } = useDataGrid({
    data: rows,
    columns,
    getRowId: (_row, index) => String(index),
    onDataChange: onChange,
    createRow: () => ({}),
    enableRowDeletion: true,
    enablePaste: true,
  });

  // The grid marks every cell with its row and column; typing happens in an input or an editable element inside.
  function onInput(event: FormEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    const cell = target.closest<HTMLElement>('[data-row-id][data-column-id]');
    const key = cell?.dataset.columnId;
    if (!cell || !key) return;

    const text = target instanceof HTMLInputElement ? target.value : (target.textContent ?? '');
    const isNumber = typeOf(key) === 'number';
    const value = isNumber ? Number(text) : text;
    // half-typed numbers ("", "-", "1e") keep the chart as it is
    if (isNumber && (text.trim() === '' || !Number.isFinite(value))) return onDraft(null);

    onDraft({ row: Number(cell.dataset.rowId), key, value });
  }

  return (
    <div
      className="data-grid-demo"
      onInput={onInput}
      // leaving the cell commits or cancels the edit; either way the grid's rows are the truth again
      onBlur={() => onDraft(null)}
      onKeyDown={(event) => event.key === 'Escape' && onDraft(null)}
    >
      <DataGrid {...dataGridProps} table={table} height={300} stretchColumns aria-label="Data" />
      {onAddColumn ? (
        <Button size="sm" variant="outline" className="mt-2 h-7" onClick={onAddColumn}>
          <Plus />
          {l({ en: 'Add column', de: 'Spalte hinzufügen' })}
        </Button>
      ) : null}
    </div>
  );
}

/**
 * A live example with two views: the chart and its code (the file given as children). Below the chart two
 * panels can be opened: the props of the chart as controls, and its data as an editable grid. Changes in
 * both show in the chart and go into the copied code. The button on the right copies the code.
 */
export function Example({
  name,
  open = false,
  children,
}: {
  name: string;
  /** Show the props and the data from the start, and always: without the buttons that hide them. */
  open?: boolean;
  /** The code of the example; docs pages get it from the file by `name`. */
  children?: ReactNode;
}) {
  const l = useL();
  const example = examples[name];
  if (!example) throw new Error(`Unknown example: ${name}`);
  const Component = example.component;

  const [tab, setTab] = useState<Tab>('preview');
  const [rows, setRows] = useState(example.sample);
  const [showData, setShowData] = useState(open);
  const [showProps, setShowProps] = useState(open);
  // the props the example sets itself, and the ones changed in the controls
  const own = useMemo(() => propsOf(example), [example]);
  // the example files are English; a German page lays German texts, labels and names over them (not into the code)
  const language = useLanguage();
  const texts = language === 'de' ? examplesGerman[name] : undefined;
  const local = useMemo(() => localizedProps(own, texts), [own, texts]);
  const [changes, setChanges] = useState<Props>({});
  const [config, setConfig] = useState<ChartConfig | null>(null);
  const ownConfig = (local.config ?? own.config) as ChartConfig | undefined;
  const list = controls[example.chart] ?? [];
  const [draft, setDraft] = useState<Draft | null>(null);
  // what the chart draws: the rows plus the value that is being typed right now
  const shown = draft
    ? rows.map((row, index) => (index === draft.row ? { ...row, [draft.key]: draft.value } : row))
    : rows;
  const [copied, setCopied] = useState(false);
  const code = useRef<HTMLDivElement>(null);
  const dataEdited = rows !== example.sample;
  const propsEdited = Object.keys(changes).length > 0;
  const edited = dataEdited || propsEdited || config !== null;

  /**
   * A new series: a number field in every row, an entry in the config, and for composed charts a line.
   * It gets the next free name ("series2"); the label is edited in the config controls.
   */
  function addColumn() {
    const base = config ?? ownConfig ?? {};
    const taken = (name: string) => name in base || rows.some((row) => name in row);
    let number = Object.keys(base).length + 1;
    while (taken(`series${number}`)) number++;
    const key = `series${number}`;
    const name = `Series ${number}`;

    const numbers = (row: ExampleRow) => Object.values(row).filter((value) => typeof value === 'number');
    // start at half of each row's first number, so the new series is visible at once
    setRows(rows.map((row) => ({ ...row, [key]: Math.round((numbers(row)[0] ?? 0) / 2) })));
    setConfig({ ...base, [key]: { label: name, color: tokens[Object.keys(base).length % tokens.length] } });
    if (example.chart === 'composed') {
      const series = (changes.series ?? own.series ?? []) as object[];
      setChanges({ ...changes, series: [...series, { key, type: 'line' }] });
    }
  }

  const tabs: { value: Tab; label: string }[] = [
    { value: 'preview', label: l({ en: 'Preview', de: 'Vorschau' }) },
    { value: 'code', label: 'Code' },
  ];

  async function copy() {
    // the code block is in the page even while its tab is hidden
    const source = code.current?.querySelector('pre')?.textContent ?? '';
    // data edited in the grid goes into the copied code
    let text = dataEdited ? withRows(source, rows) : source;
    if (config) text = withConfig(text, config);
    await navigator.clipboard.writeText(withProps(text, propsEdited ? changes : {}));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="not-prose my-6 flex flex-col gap-3">
      <div className="flex items-center gap-4 border-b">
        <div role="tablist" className="flex gap-4">
          {tabs.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={cn(
                '-mb-px border-b-2 border-transparent pb-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground',
                tab === value && 'border-foreground text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mb-1.5 ml-auto">
          <Button size="sm" variant="ghost" className="h-7" onClick={copy}>
            {copied ? <Check /> : <Copy />}
            {copied
              ? l({ en: 'Copied', de: 'Kopiert' })
              : edited
                ? l({ en: 'Copy code with your changes', de: 'Code mit deinen Änderungen kopieren' })
                : l({ en: 'Copy code', de: 'Code kopieren' })}
          </Button>
        </div>
      </div>
      {/* the chart and the code stay mounted: the chart keeps its state, the code stays searchable */}
      <div role="tabpanel" hidden={tab !== 'preview'} className="flex flex-col gap-3">
        <div className="rounded-xl border p-4 md:p-8">
          <div className="mx-auto w-full max-w-lg">
            <Component data={localizedRows(shown, texts)} {...local} {...changes} {...(config ? { config } : {})} />
          </div>
        </div>
        {/* an example that starts open keeps its panels: no buttons to hide them, only Reset */}
        <div className="flex flex-wrap gap-1 empty:hidden">
          {!open && list.length > 0 ? (
            <Button
              size="sm"
              variant="outline"
              className="h-7"
              aria-expanded={showProps}
              onClick={() => setShowProps(!showProps)}
            >
              <SlidersHorizontal />
              {showProps ? l({ en: 'Hide props', de: 'Props ausblenden' }) : l({ en: 'Edit props', de: 'Props bearbeiten' })}
            </Button>
          ) : null}
          {!open ? (
            <Button
              size="sm"
              variant="outline"
              className="h-7"
              aria-expanded={showData}
              onClick={() => setShowData(!showData)}
            >
              <Table2 />
              {showData ? l({ en: 'Hide data', de: 'Daten ausblenden' }) : l({ en: 'Edit data', de: 'Daten bearbeiten' })}
            </Button>
          ) : null}
        </div>
        {showProps && (list.length > 0 || ownConfig) ? (
          <Controls
            list={list}
            config={ownConfig ? (config ?? ownConfig) : undefined}
            onConfigChange={setConfig}
            values={{ ...own, ...local, ...changes }}
            onChange={(prop, value) => {
              // back at the example's own value, the prop is no longer a change
              const { [prop]: _removed, ...rest } = changes;
              const original = local[prop] ?? own[prop] ?? list.find((control) => control.prop === prop)?.default;
              setChanges(value === original || (value === undefined && original === undefined) ? rest : { ...rest, [prop]: value });
            }}
          />
        ) : null}
        {/* the data sits below the chart, so an edit shows right above it */}
        {showData ? (
          <DataEditor
            rows={rows}
            sample={example.sample}
            onChange={(next) => {
              setRows(next);
              setDraft(null);
            }}
            onDraft={setDraft}
            onAddColumn={seriesCharts.includes(example.chart) ? addColumn : undefined}
          />
        ) : null}
        {/* last, so it never pushes the panels above it down */}
        {edited ? (
          <Button
            size="sm"
            variant="ghost"
            className="h-7 self-start"
            onClick={() => {
              setRows(example.sample);
              setChanges({});
              setConfig(null);
            }}
          >
            <RotateCcw />
            {l({ en: 'Reset', de: 'Zurücksetzen' })}
          </Button>
        ) : null}
      </div>
      <div ref={code} role="tabpanel" hidden={tab !== 'code'} className="[&_figure]:my-0">
        {children}
      </div>
    </div>
  );
}

/**
 * An example's chart alone, without code or panels, with its German texts on German pages (the site's provider
 * sets the language of the chart messages). `props` are passed on, for example `showExplanation`.
 */
export function LocalizedExample({ name, ...props }: { name: string } & Props) {
  const example = examples[name];
  if (!example) throw new Error(`Unknown example: ${name}`);
  const Component = example.component;
  const language = useLanguage();
  const texts = language === 'de' ? examplesGerman[name] : undefined;
  const own = useMemo(() => propsOf(example), [example]);
  const local = useMemo(() => localizedProps(own, texts), [own, texts]);
  return <Component data={localizedRows(example.sample, texts)} {...local} {...props} />;
}
