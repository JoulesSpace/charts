"use client"

import * as React from "react"

import { useChartExplanation } from "@/components/charts/chart-annotations"
import { ChartFrame, type ChartFrameProps } from "@/components/charts/chart-frame"
import { useChartMessages } from "@/components/charts/chart-messages"
import { styleFormatter, type ChartStyleProps } from "@/components/charts/chart-style"
import {
  beatMarkers as markersOf,
  MotionChart,
  useBeatsReport,
  useLayoutBySize,
  useRaceMotion,
  type MotionSize,
  type RaceAnnotationProps,
  type RaceTiming,
} from "@/components/charts/motion-chart"
import { TimelinePlayer, type TimelinePlayerLabels } from "@/components/charts/timeline-player"
import { useTimeline } from "@/components/charts/use-timeline"
import { activeAnnotations, annotateFrame } from "@/lib/core/motion/annotations"
import { tileMapBeats } from "@/lib/core/motion/beats"
import { frameAtPosition } from "@/lib/core/motion/frame"
import { defaultNumberFormat } from "@/lib/core/motion/scale"
import { tileMapAnnotationPlace, tileMapFrames, type Tile, type TileStep } from "@/lib/core/motion/tile-map"
import { buildTimeline, positionAt } from "@/lib/core/motion/timeline"

export type { Tile }

export type TileMapChartProps<TData extends Record<string, unknown>> = ChartFrameProps &
  ChartStyleProps &
  RaceTiming &
  RaceAnnotationProps & {
    /** The regions: a key (the column in `data`), a short label and a place on the grid. */
    tiles: Tile[]
    /** One row per step of time: the `index` column and one value column per tile key. */
    data: TData[]
    /** The time column. */
    index: keyof TData & string
    /** A column with what happened at that step, shown under the time. */
    note?: keyof TData & string
    /**
     * Seconds the map stays at a step whose note is new, so it can be read while the rest flows on (default 1
     * when the map flows continuously; with a `hold`, every step holds anyway).
     */
    noteHold?: number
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
 * step; colours flow from step to step (or hold at every step with a `hold`) and a note names what happened.
 * Needs no map geometry.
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
  easing,
  noteHold,
  annotations,
  beatMarkers,
  onBeats,
  className,
  ...frame
}: TileMapChartProps<TData>) {
  const race = useRaceMotion({ preset, tone, hold, transition, easing })
  const style = race.style
  const valueFormat = format ?? styleFormatter(style) ?? defaultNumberFormat
  const explained = useChartExplanation(
    "tile-map",
    data,
    { index, series: tiles.map((tile) => tile.key) },
    { format: valueFormat, labels: Object.fromEntries(tiles.map((tile) => [tile.key, tile.label ?? tile.key])) }
  )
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
  // colours flow from year to year; a step with a new note stays a moment so the note can be read
  const pause = race.flow === "continuous" ? Math.max(0, noteHold ?? 1) : 0
  const holds = React.useMemo(
    () => steps.map((step, order) => (pause > 0 && step.note && step.note !== steps[order - 1]?.note ? Math.max(race.hold, pause) : undefined)),
    [steps, pause, race.hold]
  )
  const timeline = React.useMemo(
    () => buildTimeline({ count: steps.length, hold: race.hold, holds, transition: race.transition, outro: 1.5 }),
    [steps.length, race.hold, holds, race.transition]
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
  const beats = React.useMemo(() => tileMapBeats(steps, timeline, { easing: race.easing, annotations }), [steps, timeline, race.easing, annotations])
  useBeatsReport(beats, onBeats)
  const markers = React.useMemo(() => markersOf(beats, beatMarkers), [beats, beatMarkers])
  const labelsOfSteps = React.useMemo(() => steps.map((item) => item.label), [steps])

  const position = positionAt(timeline, now, race.easing)
  const step = steps[Math.max(0, Math.min(steps.length - 1, Math.round(position)))]
  const label = step?.label ?? ""
  const de = useChartMessages().locale === "de"
  const name = typeof frame.title === "string" ? frame.title : de ? "Karte im Zeitverlauf" : "Map over time"
  const filled = step ? Object.values(step.values).filter((value) => value !== undefined).length : 0

  return (
    <ChartFrame kind="bar" label={name} empty={steps.length === 0 || tiles.length === 0} titleSize={style.titleSize} className={className ?? "aspect-[4/3]"} explanation={explained} {...frame}>
      <div data-slot="tile-map-chart" data-time={now.toFixed(3)} data-position={position.toFixed(3)} data-flow={race.flow} className="grid w-full min-w-0 gap-2">
        <MotionChart
          frame={(size) => annotateFrame(frameAtPosition(layout(size), position), annotations, labelsOfSteps, position, tileMapAnnotationPlace({ ...size, fontSize: style.fontSize }))}
          label={`${name}, ${label}`}
          description={[
            `${label}${step?.note ? `: ${step.note}` : ""}. ${filled} ${de ? "von" : "of"} ${tiles.length} ${de ? "mit Wert" : "with a value"}.`,
            ...activeAnnotations(annotations, labelsOfSteps, position),
          ].join(" ")}
          className={className ?? "aspect-[4/3]"}
        />
        {controls && time === undefined ? <TimelinePlayer player={player} label={label} labels={labels} markers={markers} /> : null}
      </div>
    </ChartFrame>
  )
}
