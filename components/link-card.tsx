"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowRight, Sparkles } from "lucide-react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarGrid,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
} from "recharts"

import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { useL } from "@/lib/i18n"

const colors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
]

const series = [186, 305, 237, 273, 209, 214].map((value, index) => ({
  index,
  value,
}))
const parts = [275, 200, 187, 173, 90].map((value, index) => ({
  index,
  value,
  fill: colors[index],
}))

const config = { value: { color: "var(--chart-1)" } } satisfies ChartConfig

type MiniChartType =
  | "area"
  | "bar"
  | "line"
  | "pie"
  | "radar"
  | "radial"
  | "composed"
  | "scatter"

/** A bare chart without axes, labels or tooltip, for card previews. */
function MiniChart({
  type,
  multicolor,
}: {
  type: MiniChartType
  multicolor?: boolean
}) {
  const margin = { top: 6, right: 6, bottom: 6, left: 6 }

  return (
    <ChartContainer config={config} className="aspect-auto size-full">
      {type === "area" ? (
        <AreaChart data={series} margin={margin}>
          <Area
            dataKey="value"
            type="natural"
            stroke="var(--color-value)"
            strokeWidth={2}
            fill="var(--color-value)"
            fillOpacity={0.3}
          />
        </AreaChart>
      ) : type === "bar" ? (
        <BarChart data={series} margin={margin}>
          <Bar dataKey="value" fill="var(--color-value)" radius={4}>
            {multicolor
              ? series.map((item) => (
                  <Cell
                    key={item.index}
                    fill={colors[item.index % colors.length]}
                  />
                ))
              : null}
          </Bar>
        </BarChart>
      ) : type === "line" ? (
        <LineChart data={series} margin={margin}>
          <Line
            dataKey="value"
            type="natural"
            stroke="var(--color-value)"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      ) : type === "pie" ? (
        <PieChart>
          <Pie data={parts} dataKey="value" nameKey="index" stroke="none" />
        </PieChart>
      ) : type === "radar" ? (
        <RadarChart data={series} outerRadius="85%">
          <PolarGrid />
          <Radar
            dataKey="value"
            fill="var(--color-value)"
            fillOpacity={0.6}
          />
        </RadarChart>
      ) : type === "composed" ? (
        <ComposedChart data={series} margin={margin}>
          <Bar dataKey="value" fill="var(--color-value)" radius={4} />
          <Line
            dataKey={(row: { value: number }) => row.value * 0.7 + 60}
            type="natural"
            stroke="var(--chart-2)"
            strokeWidth={2}
            dot={false}
          />
        </ComposedChart>
      ) : type === "scatter" ? (
        <ScatterChart margin={margin}>
          <XAxis type="number" dataKey="index" hide />
          <YAxis type="number" dataKey="value" hide />
          <Scatter data={series} fill="var(--color-value)" />
          <Scatter
            data={series.map((item) => ({ index: item.index + 0.5, value: 420 - item.value }))}
            fill="var(--chart-2)"
          />
        </ScatterChart>
      ) : (
        <RadialBarChart data={parts} innerRadius="25%" outerRadius="100%">
          <RadialBar dataKey="value" background />
        </RadialBarChart>
      )}
    </ChartContainer>
  )
}

function InstallPreview() {
  return (
    <div className="w-full max-w-64 rounded-lg border bg-background font-mono text-xs shadow-xs">
      <div className="flex gap-1.5 border-b px-3 py-2">
        <span className="size-2 rounded-full bg-muted-foreground/30" />
        <span className="size-2 rounded-full bg-muted-foreground/30" />
        <span className="size-2 rounded-full bg-muted-foreground/30" />
      </div>
      <div className="space-y-1 px-3 py-2.5">
        <p className="truncate">
          <span className="text-muted-foreground">$</span> npx shadcn add
          bar-chart
        </p>
        <p className="truncate text-muted-foreground">
          <span className="text-chart-2">✔</span> charts/bar-chart.tsx
        </p>
      </div>
    </div>
  )
}

function ChartsPreview() {
  return (
    <div className="grid size-full grid-cols-3 gap-3">
      {(["area", "bar", "radial"] as const).map((type) => (
        <div key={type} className="min-w-0 rounded-lg border bg-background p-1">
          <MiniChart type={type} />
        </div>
      ))}
    </div>
  )
}

function ThemePreview() {
  return (
    <div className="flex size-full flex-col gap-3">
      <div className="min-h-0 flex-1">
        <MiniChart type="bar" multicolor />
      </div>
      <div className="flex justify-center gap-1.5">
        {colors.map((color) => (
          <span
            key={color}
            className="size-3 rounded-full ring-1 ring-border"
            style={{ background: color }}
          />
        ))}
      </div>
    </div>
  )
}

function AiPreview() {
  const l = useL()

  return (
    <div className="flex w-full max-w-64 flex-col gap-2">
      <div className="flex items-start gap-2 rounded-lg border bg-background px-3 py-2 text-xs shadow-xs">
        <Sparkles className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
        <span>
          {l({
            en: "Add a bar chart of the monthly revenue.",
            de: "Füge ein Balkendiagramm zum Monatsumsatz hinzu.",
          })}
          <span className="ml-0.5 inline-block h-3 w-px animate-pulse bg-foreground align-middle" />
        </span>
      </div>
      <div className="ml-6 h-12 rounded-lg border bg-background p-1">
        <MiniChart type="bar" />
      </div>
    </div>
  )
}

const gridRows = [
  ["Aero Headphones", "Audio", "$249"],
  ["Nova Monitor", "Displays", "$399"],
  ["Pulse Keyboard", "Keyboards", "$129"],
]

/** A static miniature of the data grid, with one cell focused. */
function GridPreview({ toolbar }: { toolbar?: boolean }) {
  return (
    <div className="flex w-full max-w-72 flex-col gap-2">
      {toolbar ? (
        <div className="flex justify-end gap-1.5">
          {["Filter", "Sort", "View"].map((label) => (
            <span
              key={label}
              className="rounded-md border bg-background px-2 py-0.5 text-[0.625rem] font-medium"
            >
              {label}
            </span>
          ))}
        </div>
      ) : null}
      <div className="overflow-hidden rounded-lg border bg-background text-[0.6875rem]">
        {gridRows.slice(0, toolbar ? 2 : 3).map((row, rowIndex) => (
          <div key={row[0]} className="grid grid-cols-[1.6fr_1fr_0.7fr] border-b last:border-b-0">
            {row.map((cell, cellIndex) => (
              <span
                key={cell}
                className={
                  "truncate border-r px-2 py-1.5 last:border-r-0" +
                  (!toolbar && rowIndex === 1 && cellIndex === 0
                    ? " ring-1 ring-chart-1 ring-inset"
                    : "")
                }
              >
                {cell}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

const liveRows = [
  ["AAAE", "184.20", "+1.24%"],
  ["NDNO", "92.75", "-0.48%"],
  ["PKPU", "311.06", "+0.91%"],
]

/** A miniature of the live grid: prices with a change in green or red. */
function LivePreview() {
  return (
    <div className="w-full max-w-64 overflow-hidden rounded-lg border bg-background font-mono text-[0.6875rem]">
      {liveRows.map(([symbol, price, change], index) => (
        <div key={symbol} className="grid grid-cols-3 border-b last:border-b-0">
          <span className="border-r px-2 py-1.5">{symbol}</span>
          <span className="border-r px-2 py-1.5 text-right">
            <span className={index === 0 ? "animate-pulse rounded-sm bg-emerald-500/25 px-1" : "px-1"}>
              {price}
            </span>
          </span>
          <span
            className={
              "px-2 py-1.5 text-right " +
              (change.startsWith("+")
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400")
            }
          >
            {change}
          </span>
        </div>
      ))}
    </div>
  )
}

function StackPreview() {
  return (
    <div className="flex flex-wrap justify-center gap-2 font-mono text-xs">
      {["shadcn/ui", "recharts", "tablecn"].map((name) => (
        <span key={name} className="rounded-lg border bg-background px-2.5 py-1.5 shadow-xs">
          {name}
        </span>
      ))}
    </div>
  )
}

/** Small static drawings for the chart types drawn without Recharts or with mirrored bars. */
function ShapePreview({ kind }: { kind: "pictogram" | "slope" | "dumbbell" | "pyramid" | "diverging" }) {
  const one = "var(--chart-1)"
  const two = "var(--chart-2)"
  return (
    <svg viewBox="0 0 100 60" className="size-full" aria-hidden>
      {kind === "pictogram"
        ? [8, 5, 3].flatMap((count, row) =>
            Array.from({ length: count }, (_, column) => <circle key={`${row}-${column}`} cx={10 + column * 10} cy={12 + row * 18} r="3.6" fill={colors[row]} />)
          )
        : null}
      {kind === "slope"
        ? [[14, 30], [26, 12], [38, 46], [48, 40]].map(([from, to], line) => (
            <g key={line} stroke={to < from ? one : two} strokeWidth="2">
              <line x1="25" x2="75" y1={from} y2={to} />
              <circle cx="25" cy={from} r="2.5" fill={to < from ? one : two} stroke="none" />
              <circle cx="75" cy={to} r="2.5" fill={to < from ? one : two} stroke="none" />
            </g>
          ))
        : null}
      {kind === "dumbbell"
        ? [[20, 70], [34, 58], [26, 84], [48, 64]].map(([from, to], row) => (
            <g key={row}>
              <line x1={from} x2={to} y1={10 + row * 13} y2={10 + row * 13} stroke="var(--muted-foreground)" strokeOpacity="0.5" strokeWidth="2" />
              <circle cx={from} cy={10 + row * 13} r="3.5" fill={two} />
              <circle cx={to} cy={10 + row * 13} r="3.5" fill={one} />
            </g>
          ))
        : null}
      {kind === "pyramid" || kind === "diverging"
        ? (kind === "pyramid" ? [[10, 11], [18, 19], [26, 25], [32, 30], [38, 37]] : [[12, 30], [28, 16], [8, 38], [20, 22]]).map(([left, right], row, rows) => {
            const step = 56 / rows.length
            return (
              <g key={row}>
                <rect x={50 - left} y={2 + row * step} width={left} height={step * 0.75} rx="1" fill={kind === "pyramid" ? one : two} />
                <rect x={50} y={2 + row * step} width={right} height={step * 0.75} rx="1" fill={kind === "pyramid" ? two : one} />
              </g>
            )
          })
        : null}
    </svg>
  )
}

/** Six small line charts on one scale, for the small multiples card. */
function SmallMultiplesPreview() {
  const shapes = [
    [30, 26, 24, 20, 18, 14],
    [24, 22, 25, 20, 17, 16],
    [32, 31, 30, 29, 28, 27],
    [30, 25, 18, 14, 9, 6],
    [16, 18, 20, 23, 25, 27],
    [33, 32, 30, 31, 29, 28],
  ]
  return (
    <svg viewBox="0 0 100 60" className="size-full" aria-hidden>
      {shapes.map((points, panel) => {
        const x = 4 + (panel % 3) * 32
        const y = panel < 3 ? 2 : 31
        return (
          <g key={panel}>
            <rect x={x} y={y} width="28" height="26" rx="2" fill="none" stroke="var(--muted-foreground)" strokeOpacity="0.25" />
            <polyline
              points={points.map((value, i) => `${x + 3 + i * 4.4},${y + value - (panel < 3 ? 6 : 6)}`).join(" ")}
              fill="none"
              stroke={panel === 3 ? "var(--chart-1)" : "var(--chart-2)"}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </g>
        )
      })}
    </svg>
  )
}

const previews = {
  grid: <GridPreview />,
  table: <GridPreview toolbar />,
  live: <LivePreview />,
  stack: <StackPreview />,
  install: <InstallPreview />,
  charts: <ChartsPreview />,
  theme: <ThemePreview />,
  ai: <AiPreview />,
  area: <MiniChart type="area" />,
  bar: <MiniChart type="bar" />,
  line: <MiniChart type="line" />,
  pie: <MiniChart type="pie" />,
  radar: <MiniChart type="radar" />,
  radial: <MiniChart type="radial" />,
  composed: <MiniChart type="composed" />,
  scatter: <MiniChart type="scatter" />,
  pictogram: <ShapePreview kind="pictogram" />,
  slope: <ShapePreview kind="slope" />,
  dumbbell: <ShapePreview kind="dumbbell" />,
  pyramid: <ShapePreview kind="pyramid" />,
  diverging: <ShapePreview kind="diverging" />,
  "small-multiples": <SmallMultiplesPreview />,
} satisfies Record<string, ReactNode>

export function LinkCards({ children }: { children: ReactNode }) {
  return (
    <div className="not-prose grid gap-4 sm:grid-cols-2">{children}</div>
  )
}

/** A docs card that links to a page and shows a small live preview on top. */
export function LinkCard({
  href,
  title,
  description,
  preview,
}: {
  href: string
  title: string
  description: string
  preview: keyof typeof previews
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground transition-colors hover:border-foreground/25"
    >
      <div className="pointer-events-none flex h-36 items-center justify-center border-b bg-muted/40 p-4">
        {previews[preview]}
      </div>
      <div className="flex flex-col gap-1 p-4">
        <div className="flex items-center gap-1 text-sm font-medium">
          {title}
          <ArrowRight className="size-3.5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
        </div>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </Link>
  )
}
