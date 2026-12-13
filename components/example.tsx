'use client';

import { type FormEvent, type ReactNode, useMemo, useRef, useState } from 'react';
import { createColumnHelper } from '@tanstack/react-table';
import { cn } from 'cn';
import { Check, Copy, RotateCcw, Table2 } from 'lucide-react';
import { DataGrid } from '@/components/data-grid/data-grid';
import { Button } from '@/components/ui/button';
import { useDataGrid } from '@/hooks/use-data-grid';
import type { DataGridFeatures } from '@/lib/data-grid-features';
import { type ExampleRow, examples } from '@/lib/examples';
import { useL } from '@/lib/i18n';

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

const columnHelper = createColumnHelper<DataGridFeatures, ExampleRow>();

/** A value that is being typed into a cell and is not committed to the grid yet. */
type Draft = { row: number; key: string; value: string | number };

/**
 * The rows of an example as an editable grid. Fields that are not text or numbers stay as they are.
 * `onDraft` reports valid input while it is typed, so the chart can follow before Enter is pressed.
 */
function DataEditor({
  rows,
  onChange,
  onDraft,
}: {
  rows: ExampleRow[];
  onChange: (rows: ExampleRow[]) => void;
  onDraft: (draft: Draft | null) => void;
}) {
  const first = rows[0] ?? {};
  // the columns follow the first row and only change when its fields change
  const shape = Object.keys(first)
    .filter((key) => ['string', 'number'].includes(typeof first[key]))
    .map((key) => `${key}:${typeof first[key]}`)
    .join(',');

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
              meta: { label: key, variant: type === 'number' ? 'number' : 'text' },
            });
          }),
      ),
    [shape],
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
    const isNumber = typeof first[key] === 'number';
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
    </div>
  );
}

/**
 * A live example with two views: the chart and its code (the file given as children). Below the chart its data
 * can be opened as an editable grid; edits show in the chart. The button on the right copies the code.
 */
export function Example({
  name,
  dataOpen = false,
  children,
}: {
  name: string;
  /** Show the data grid from the start. */
  dataOpen?: boolean;
  children: ReactNode;
}) {
  const l = useL();
  const example = examples[name];
  if (!example) throw new Error(`Unknown example: ${name}`);
  const Component = example.component;

  const [tab, setTab] = useState<Tab>('preview');
  const [rows, setRows] = useState(example.sample);
  const [showData, setShowData] = useState(dataOpen);
  const [draft, setDraft] = useState<Draft | null>(null);
  // what the chart draws: the rows plus the value that is being typed right now
  const shown = draft
    ? rows.map((row, index) => (index === draft.row ? { ...row, [draft.key]: draft.value } : row))
    : rows;
  const [copied, setCopied] = useState(false);
  const code = useRef<HTMLDivElement>(null);
  const edited = rows !== example.sample;

  const tabs: { value: Tab; label: string }[] = [
    { value: 'preview', label: l({ en: 'Preview', de: 'Vorschau' }) },
    { value: 'code', label: 'Code' },
  ];

  async function copy() {
    // the code block is in the page even while its tab is hidden
    const source = code.current?.querySelector('pre')?.textContent ?? '';
    // data edited in the grid goes into the copied code
    await navigator.clipboard.writeText(edited ? withRows(source, rows) : source);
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
                ? l({ en: 'Copy code with your data', de: 'Code mit deinen Daten kopieren' })
                : l({ en: 'Copy code', de: 'Code kopieren' })}
          </Button>
        </div>
      </div>
      {/* the chart and the code stay mounted: the chart keeps its state, the code stays searchable */}
      <div role="tabpanel" hidden={tab !== 'preview'} className="flex flex-col gap-3">
        <div className="rounded-xl border p-4 md:p-8">
          <div className="mx-auto w-full max-w-lg">
            <Component data={shown} />
          </div>
        </div>
        <div className="flex gap-1">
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
          {edited ? (
            <Button size="sm" variant="ghost" className="h-7" onClick={() => setRows(example.sample)}>
              <RotateCcw />
              {l({ en: 'Reset data', de: 'Daten zurücksetzen' })}
            </Button>
          ) : null}
        </div>
        {/* the data sits below the chart, so an edit shows right above it */}
        {showData ? (
          <DataEditor
            rows={rows}
            onChange={(next) => {
              setRows(next);
              setDraft(null);
            }}
            onDraft={setDraft}
          />
        ) : null}
      </div>
      <div ref={code} role="tabpanel" hidden={tab !== 'code'} className="[&_figure]:my-0">
        {children}
      </div>
    </div>
  );
}
