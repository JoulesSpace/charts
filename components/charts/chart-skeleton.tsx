"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

/** The placeholder shapes, one per kind of chart. */
export type ChartSkeletonKind =
  | "bar"
  | "bar-horizontal"
  | "line"
  | "area"
  | "composed"
  | "scatter"
  | "pie"
  | "donut"
  | "radial"
  | "radar"
  | "pictogram"
  | "slope"
  | "dumbbell"
  | "pyramid"
  | "diverging"
  | "map"

export type ChartSkeletonProps = {
  /** The kind of chart that will appear, so the placeholder has its shape. */
  kind: ChartSkeletonKind
  /** Draw a row of legend pills below the shape, when the chart will have a legend. */
  legend?: boolean
  /** Read out by screen readers while the chart loads. */
  label?: string
  /** The same size classes as the chart, so nothing jumps when the data arrives. */
  className?: string
  /**
   * A fixed height, for charts whose height follows their rows instead of a 16:9 box: pixels, or a CSS length
   * that may use `cqw` (the width of the placeholder) for a height that grows with the width.
   */
  height?: number | string
  /**
   * The legend sits below the chart box instead of inside it, as in the diverging chart: the shape keeps the
   * full box and the legend row (28 px after a 4 px gap) comes on top, as it will in the drawn chart.
   */
  legendBelow?: boolean
  /** The least height of the chart box in pixels, when the chart grows past 16:9 for many rows. */
  minHeight?: number
  /**
   * Room below the chart box in pixels, for a control the chart draws under it (the zoom brush): a strip of that
   * height less an 8 px gap, so the drawn chart takes exactly the height of its placeholder.
   */
  below?: number
}

// marks are drawn in the muted text color, faint enough for both light and dark mode
const mark = { fill: "currentColor", fillOpacity: 0.16 }
const line = {
  fill: "none",
  stroke: "currentColor",
  strokeOpacity: 0.22,
  strokeWidth: 3,
  strokeLinecap: "round" as const,
  vectorEffect: "non-scaling-stroke" as const,
}
const grid = {
  stroke: "currentColor",
  strokeOpacity: 0.1,
  vectorEffect: "non-scaling-stroke" as const,
}

/** Bar heights in percent of the plot, fixed so the placeholder looks the same on every render. */
const bars = [62, 88, 70, 38, 74, 80, 54, 92]
const dots = [
  [12, 70], [18, 58], [24, 64], [30, 48], [36, 54], [42, 40], [48, 46], [54, 30],
  [60, 42], [66, 26], [72, 34], [78, 20], [84, 28], [90, 16], [27, 76], [63, 58],
]
const wave = "M0,62 C10,52 18,40 28,46 S46,70 58,52 S78,22 90,30 S100,24 100,24"

/** Horizontal grid lines behind a cartesian shape. */
function Grid() {
  return (
    <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      {[20, 40, 60, 80].map((y) => (
        <line key={y} x1="0" x2="100" y1={y} y2={y} {...grid} />
      ))}
    </svg>
  )
}

function Bars({ horizontal = false }: { horizontal?: boolean }) {
  const count = horizontal ? 5 : bars.length
  const step = 100 / count

  return (
    <svg className="absolute inset-0 size-full" aria-hidden>
      {bars.slice(0, count).map((size, position) =>
        horizontal ? (
          <rect key={position} x="0" y={`${position * step + step * 0.2}%`} width={`${size}%`} height={`${step * 0.6}%`} rx="4" {...mark} />
        ) : (
          <rect key={position} x={`${position * step + step * 0.2}%`} y={`${100 - size}%`} width={`${step * 0.6}%`} height={`${size}%`} rx="4" {...mark} />
        )
      )}
    </svg>
  )
}

function Wave({ filled = false }: { filled?: boolean }) {
  return (
    <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      {filled ? <path d={`${wave} L100,100 L0,100 Z`} {...mark} /> : null}
      <path d={wave} {...line} />
    </svg>
  )
}

function Dots() {
  return (
    <svg className="absolute inset-0 size-full" aria-hidden>
      {dots.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={`${x}%`} cy={`${y}%`} r="6" {...mark} fillOpacity={0.22} />
      ))}
    </svg>
  )
}

/** A few soft regions side by side: the placeholder of a map, stretched to its box. */
function Regions() {
  return (
    <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      <path d="M8 30 L30 18 L46 26 L44 52 L24 60 L10 50 Z" {...mark} />
      <path d="M46 26 L68 14 L90 26 L88 48 L64 56 L44 52 Z" {...mark} fillOpacity={0.24} />
      <path d="M24 60 L44 52 L64 56 L60 84 L36 90 L20 78 Z" {...mark} fillOpacity={0.1} />
      <path d="M64 56 L88 48 L92 72 L74 88 L60 84 Z" {...mark} fillOpacity={0.2} />
    </svg>
  )
}

/** A square drawing centered in the box, for the round charts. */
function Round({ children }: { children: React.ReactNode }) {
  return (
    <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden>
      {children}
    </svg>
  )
}

/** A ring from `start` to `end` (0 to 1 of the full turn) as a stroke on a circle. */
function Ring({ radius, width, share = 1 }: { radius: number; width: number; share?: number }) {
  const length = 2 * Math.PI * radius

  return (
    <circle
      cx="50"
      cy="50"
      r={radius}
      fill="none"
      stroke="currentColor"
      strokeOpacity={0.16}
      strokeWidth={width}
      strokeDasharray={`${length * share} ${length}`}
      strokeLinecap={share < 1 ? "round" : undefined}
      transform="rotate(-90 50 50)"
    />
  )
}

/** Corners of a regular hexagon around the middle. */
function hexagon(radius: number, scale: number[] = [1, 1, 1, 1, 1, 1]) {
  return scale
    .map((factor, corner) => {
      const angle = (Math.PI / 3) * corner - Math.PI / 2
      return `${50 + Math.cos(angle) * radius * factor},${50 + Math.sin(angle) * radius * factor}`
    })
    .join(" ")
}

/** Rows of icons, as many per row as `counts` says. */
function Icons() {
  const counts = [9, 6, 4]
  return (
    <svg className="absolute inset-0 size-full" viewBox="0 0 100 60" preserveAspectRatio="xMinYMid meet" aria-hidden>
      {counts.flatMap((count, row) =>
        Array.from({ length: count }, (_, column) => (
          <circle key={`${row}-${column}`} cx={6 + column * 10} cy={10 + row * 20} r="4" {...mark} fillOpacity={0.2} />
        ))
      )}
    </svg>
  )
}

/** Lines between two axes, rising and falling. */
function Slopes() {
  const pairs = [[20, 30], [35, 22], [50, 62], [65, 48], [80, 74]]
  return (
    <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      <line x1="25" x2="25" y1="5" y2="95" {...grid} />
      <line x1="75" x2="75" y1="5" y2="95" {...grid} />
      {pairs.map(([from, to]) => (
        <line key={from} x1="25" x2="75" y1={from} y2={to} {...line} />
      ))}
    </svg>
  )
}

/** Rows of two dots joined by a line. */
function Dumbbells() {
  const pairs = [[30, 70], [22, 58], [40, 86], [18, 46], [52, 78]]
  return (
    <svg className="absolute inset-0 size-full" aria-hidden>
      {pairs.map(([from, to], row) => {
        const y = `${12 + row * 19}%`
        return (
          <g key={row}>
            <line x1={`${from}%`} x2={`${to}%`} y1={y} y2={y} {...line} strokeWidth={2} />
            <circle cx={`${from}%`} cy={y} r="6" {...mark} fillOpacity={0.24} />
            <circle cx={`${to}%`} cy={y} r="6" {...mark} fillOpacity={0.24} />
          </g>
        )
      })}
    </svg>
  )
}

/** Bars both ways from a centre line: `left` and `right` in percent of half the width. */
function Mirrored({ rows }: { rows: [number, number][] }) {
  const step = 100 / rows.length
  return (
    <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      {rows.map(([left, right], row) => (
        <g key={row}>
          <rect x={50 - left / 2} y={row * step + step * 0.15} width={left / 2} height={step * 0.7} {...mark} />
          <rect x={50} y={row * step + step * 0.15} width={right / 2} height={step * 0.7} {...mark} fillOpacity={0.24} />
        </g>
      ))}
      <line x1="50" x2="50" y1="0" y2="100" {...grid} strokeOpacity={0.2} />
    </svg>
  )
}

/**
 * The shape of every kind of chart, in one place. A chart picks its entry by `kind`; a new chart type adds a
 * line here instead of drawing its own placeholder.
 */
const shapes: Record<ChartSkeletonKind, { round?: boolean; draw: () => React.ReactNode }> = {
  bar: { draw: () => (<><Grid /><Bars /></>) },
  "bar-horizontal": { draw: () => <Bars horizontal /> },
  line: { draw: () => (<><Grid /><Wave /></>) },
  area: { draw: () => (<><Grid /><Wave filled /></>) },
  composed: { draw: () => (<><Grid /><Bars /><Wave /></>) },
  scatter: { draw: () => (<><Grid /><Dots /></>) },
  pie: { round: true, draw: () => <Round><circle cx="50" cy="50" r="44" {...mark} /></Round> },
  donut: { round: true, draw: () => <Round><Ring radius={36} width={16} /></Round> },
  radial: {
    round: true,
    draw: () => (
      <Round>
        <Ring radius={42} width={8} share={0.8} />
        <Ring radius={31} width={8} share={0.62} />
        <Ring radius={20} width={8} share={0.45} />
      </Round>
    ),
  },
  radar: {
    round: true,
    draw: () => (
      <Round>
        {[44, 30, 16].map((radius) => (
          <polygon key={radius} points={hexagon(radius)} fill="none" {...grid} strokeOpacity={0.18} />
        ))}
        <polygon points={hexagon(44, [0.8, 0.55, 0.9, 0.6, 0.75, 0.5])} {...mark} />
      </Round>
    ),
  },
  pictogram: { draw: () => <Icons /> },
  slope: { draw: () => <Slopes /> },
  dumbbell: { draw: () => <Dumbbells /> },
  pyramid: { draw: () => <Mirrored rows={[[22, 26], [38, 40], [52, 50], [66, 62], [80, 78], [92, 90]]} /> },
  diverging: { draw: () => <Mirrored rows={[[30, 70], [62, 38], [20, 84], [48, 50], [74, 22]]} /> },
  map: { draw: () => <Regions /> },
}

// The shimmer is a mask on the marks themselves: soft bands where they fade, moving across without a pause.
// Nothing is painted over the placeholder, so it has no edge of its own and works on any surface (page, card,
// colored panel). The mask is two periods wide and moves by one, which makes the loop seamless.
const shimmerCss = `
@keyframes chart-skeleton-shimmer { from { mask-position: 100% 0; -webkit-mask-position: 100% 0 } to { mask-position: 0% 0; -webkit-mask-position: 0% 0 } }
[data-slot="chart-skeleton"] {
  -webkit-mask-image: linear-gradient(90deg, #000 0%, rgb(0 0 0 / 0.3) 25%, #000 50%, rgb(0 0 0 / 0.3) 75%, #000 100%);
  mask-image: linear-gradient(90deg, #000 0%, rgb(0 0 0 / 0.3) 25%, #000 50%, rgb(0 0 0 / 0.3) 75%, #000 100%);
  -webkit-mask-size: 200% 100%;
  mask-size: 200% 100%;
  animation: chart-skeleton-shimmer 1.4s linear infinite;
}
@media (prefers-reduced-motion: reduce) { [data-slot="chart-skeleton"] { animation: none; -webkit-mask-image: none; mask-image: none; } }
`

/** A placeholder in the shape of the chart that is about to appear, with a soft shimmer while it waits. */
export function ChartSkeleton({
  kind,
  legend = false,
  label = "Loading chart",
  className,
  height,
  legendBelow = false,
  minHeight,
  below,
}: ChartSkeletonProps) {
  if (below && below > 8) {
    return (
      <div className="grid w-full grid-cols-1 gap-2" data-slot="chart-skeleton-group">
        <ChartSkeleton kind={kind} legend={legend} label={label} className={className} height={height} legendBelow={legendBelow} minHeight={minHeight} />
        <div aria-hidden data-slot="chart-skeleton-below" className="mx-3 rounded-md bg-muted/60" style={{ height: below - 8 }} />
      </div>
    )
  }
  const shape = shapes[kind]

  if (legend && legendBelow && height === undefined) {
    return (
      <div role="status" aria-busy="true" aria-label={label} data-slot="chart-skeleton" data-kind={kind} className="grid w-full gap-1 text-muted-foreground">
        <style>{shimmerCss}</style>
        <div className={cn("relative flex aspect-video w-full flex-col", className)} style={minHeight ? { minHeight } : undefined}>
          <div className={cn("relative min-h-0 flex-1", !shape.round && "mx-3 mt-2 mb-6")}>{shape.draw()}</div>
        </div>
        <div className="flex h-7 items-center justify-center gap-4" aria-hidden>
          {[0, 1].map((pill) => (
            <span key={pill} className="h-2.5 w-14 rounded-full bg-current opacity-15" />
          ))}
        </div>
      </div>
    )
  }

  const box = (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      data-slot="chart-skeleton"
      data-kind={kind}
      className={cn(
        "relative flex w-full flex-col gap-3 text-muted-foreground",
        height === undefined && ["aspect-video", className]
      )}
      style={height === undefined ? (minHeight ? { minHeight } : undefined) : { height }}
    >
      <style>{shimmerCss}</style>
      <div className={cn("relative min-h-0 flex-1", !shape.round && "mx-3 mt-2 mb-6")}>{shape.draw()}</div>
      {legend ? (
        <div className="flex shrink-0 justify-center gap-4 pb-1" aria-hidden>
          {[0, 1].map((pill) => (
            <span key={pill} className="h-2.5 w-14 rounded-full bg-current opacity-15" />
          ))}
        </div>
      ) : null}
    </div>
  )
  // a height in cqw needs the width of the box it sits in
  // (the size classes of the chart go on that box, so a max-width narrows it as it narrows the chart)
  return height === undefined ? box : <div className={cn("w-full [container-type:inline-size]", className)}>{box}</div>
}
