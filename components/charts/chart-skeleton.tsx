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

export type ChartSkeletonProps = {
  /** The kind of chart that will appear, so the placeholder has its shape. */
  kind: ChartSkeletonKind
  /** Draw a row of legend pills below the shape, when the chart will have a legend. */
  legend?: boolean
  /** Read out by screen readers while the chart loads. */
  label?: string
  /** The same size classes as the chart, so nothing jumps when the data arrives. */
  className?: string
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
}: ChartSkeletonProps) {
  const shape = shapes[kind]

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      data-slot="chart-skeleton"
      data-kind={kind}
      className={cn(
        "relative flex aspect-video w-full flex-col gap-3 text-muted-foreground",
        className
      )}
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
}
