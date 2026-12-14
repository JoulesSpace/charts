"use client"

import * as React from "react"

import { ChartFrame, type ChartFrameProps } from "@/components/charts/chart-frame"
import { styleFormatter, type ChartStyleProps } from "@/components/charts/chart-style"
import { MotionChart, useLayoutBySize, useMotion, type MotionSize, type MotionTiming } from "@/components/charts/motion-chart"
import { TimelinePlayer, type TimelinePlayerLabels } from "@/components/charts/timeline-player"
import { useTimeline } from "@/components/charts/use-timeline"
import { timelineFrame } from "@/lib/core/motion/frame"
import { defaultNumberFormat } from "@/lib/core/motion/scale"
import { tileMapFrames, type Tile, type TileStep } from "@/lib/core/motion/tile-map"
import { buildTimeline, sampleTimeline } from "@/lib/core/motion/timeline"

export type { Tile }

export type TileMapChartProps<TData extends Record<string, unknown>> = ChartFrameProps &
  ChartStyleProps &
  MotionTiming & {
    /** The regions: a key (the column in `data`), a short label and a place on the grid. */
    tiles: Tile[]
    /** One row per step of time: the `index` column and one value column per tile key. */
    data: TData[]
    /** The time column. */
    index: keyof TData & string
    /** A column with what happened at that step, shown under the time. */
    note?: keyof TData & string
    /** Value range of the colour scale; default the data's. */
    min?: number
    max?: number
    format?: (value: number) => string
    /** Colour of the largest value (default `chart-1`). */
    color?: string
    /** Legend texts: what the colour measures and what an empty tile means. */
    legend?: { title?: string; empty?: string }
    autoPlay?: boolean
    loop?: boolean
    controls?: boolean
    /** Drive the map from outside (seconds); hides the controls. */
    time?: number
    onTimeChange?: (seconds: number) => void
    labels?: Partial<TimelinePlayerLabels>
    className?: string
  }

/**
 * A choropleth over time on a tile grid: every region is a square in its place, coloured by its value at each
 * step; colours fade from step to step and a note names what happened. Needs no map geometry.
 */
export function TileMapChart<TData extends Record<string, unknown>>({
  tiles,
  data,
  index,
  note,
  min,
  max,
  format,
  color,
  legend,
  autoPlay = false,
  loop = false,
  controls = true,
  time,
  onTimeChange,
  labels,
  preset,
  tone,
  hold,
  transition,
  className,
  ...frame
}: TileMapChartProps<TData>) {
  const { style, timeline: timing, morph } = useMotion({ preset, tone, hold, transition })
  const valueFormat = format ?? styleFormatter(style) ?? defaultNumberFormat
  const steps = React.useMemo<TileStep[]>(
    () =>
      (Array.isArray(data) ? data : []).map((row) => ({
        label: String(row[index] ?? ""),
        note: note && row[note] ? String(row[note]) : undefined,
        values: Object.fromEntries(
          tiles.map((tile) => {
            const value = row[tile.key]
            return [tile.key, typeof value === "number" && Number.isFinite(value) ? value : undefined]
          })
        ),
      })),
    [data, index, note, tiles]
  )
  const timeline = React.useMemo(
    () => buildTimeline({ count: steps.length, hold: timing.hold, transition: timing.transition, outro: 1.5 }),
    [steps.length, timing.hold, timing.transition]
  )
  const player = useTimeline({ duration: timeline.duration, autoPlay, loop, onTimeChange })
  const now = time ?? player.time
  const legendTitle = legend?.title
  const legendEmpty = legend?.empty
  const layout = useLayoutBySize(
    React.useCallback(
      (size: MotionSize) =>
        tileMapFrames(tiles, steps, {
          ...size,
          min,
          max,
          format: valueFormat,
          color,
          legend: { title: legendTitle, empty: legendEmpty },
          fontSize: style.fontSize,
          radius: Math.min(style.radius, 6),
        }),
      [tiles, steps, min, max, valueFormat, color, legendTitle, legendEmpty, style.fontSize, style.radius]
    )
  )
  const sample = sampleTimeline(timeline, now)
  const step = steps[sample.index]
  const label = step?.label ?? ""
  const name = typeof frame.title === "string" ? frame.title : "Map over time"
  const filled = step ? Object.values(step.values).filter((value) => value !== undefined).length : 0

  return (
    <ChartFrame kind="bar" label={name} empty={steps.length === 0 || tiles.length === 0} titleSize={style.titleSize} className={className ?? "aspect-[4/3]"} {...frame}>
      <div data-slot="tile-map-chart" data-time={now.toFixed(3)} className="grid w-full min-w-0 gap-2">
        <MotionChart
          frame={(size) => timelineFrame(layout(size), timeline, now, morph)}
          label={`${name}, ${label}`}
          description={`${label}${step?.note ? `: ${step.note}` : ""}. ${filled} of ${tiles.length} with a value.`}
          className={className ?? "aspect-[4/3]"}
        />
        {controls && time === undefined ? <TimelinePlayer player={player} label={label} labels={labels} /> : null}
      </div>
    </ChartFrame>
  )
}
