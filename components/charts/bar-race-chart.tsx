"use client"

import * as React from "react"

import { ChartFrame, type ChartFrameProps } from "@/components/charts/chart-frame"
import { styleFormatter, type ChartStyleProps } from "@/components/charts/chart-style"
import { MotionChart, rowsToSteps, useLayoutBySize, useMotion, type MotionSize, type MotionTiming } from "@/components/charts/motion-chart"
import { TimelinePlayer, type TimelinePlayerLabels } from "@/components/charts/timeline-player"
import { useTimeline } from "@/components/charts/use-timeline"
import type { ChartConfig } from "@/components/ui/chart"
import { barRaceFrames, ladderFrames, type RaceSeries } from "@/lib/core/motion/bar-race"
import { timelineFrame } from "@/lib/core/motion/frame"
import { defaultNumberFormat } from "@/lib/core/motion/scale"
import { buildTimeline, sampleTimeline } from "@/lib/core/motion/timeline"

export type BarRaceChartProps<TData extends Record<string, unknown>> = ChartFrameProps &
  ChartStyleProps &
  MotionTiming & {
    data: TData[]
    /** "race": `index` is the time column, every `config` key a competitor. "ladder": `index` names the items. */
    index: keyof TData & string
    /** One entry per series with its label and an optional colour; in a ladder the first key is the value. */
    config: ChartConfig
    /** "race" ranks the series at every time (default); "ladder" reveals the items smallest first. */
    mode?: "race" | "ladder"
    /** How many bars at once (default 10). */
    top?: number
    /** "leader" colours only the bar in front (default); "all" every series in its own colour. */
    highlight?: "leader" | "all"
    /** Number format of the values; default the style preset's, else whole numbers. */
    format?: (value: number) => string
    /** Start playing when the chart appears (never with reduced motion). */
    autoPlay?: boolean
    loop?: boolean
    /** Show the play, pause and scrub controls (default true). */
    controls?: boolean
    /** Drive the chart from outside (seconds), for example from a scroll position; hides the controls. */
    time?: number
    /** Called as the time changes, with the time in seconds. */
    onTimeChange?: (seconds: number) => void
    /** Texts of the controls. */
    labels?: Partial<TimelinePlayerLabels>
    /** Size classes of the drawing (default `aspect-video`). */
    className?: string
  }

/**
 * A bar chart race: one bar per series, ranked at every step of time, the leader on top and in colour. Every
 * step uses the same scale from zero, so a bar's length means the same number all the way through. In a ladder,
 * the items appear smallest first and the biggest comes last. Each frame is a pure function of the time.
 */
export function BarRaceChart<TData extends Record<string, unknown>>({
  data,
  index,
  config,
  mode = "race",
  top = 10,
  highlight = "leader",
  format,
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
}: BarRaceChartProps<TData>) {
  const { style, timeline: timing, morph } = useMotion({ preset, tone, hold, transition })
  const keys = React.useMemo(() => Object.keys(config), [config])
  const valueFormat = format ?? styleFormatter(style) ?? defaultNumberFormat
  const series = React.useMemo<RaceSeries[]>(
    () => keys.map((key) => ({ key, label: String(config[key]?.label ?? key), color: config[key]?.color })),
    [keys, config]
  )
  const rows = React.useMemo(() => (Array.isArray(data) ? data : []), [data])
  const steps = React.useMemo(() => (mode === "race" ? rowsToSteps(rows, index, keys) : []), [mode, rows, index, keys])
  const items = React.useMemo(
    () =>
      mode === "ladder"
        ? rowsToSteps(rows, index, keys.slice(0, 1))
            .map((step, order) => ({ key: `${order}:${step.label}`, label: step.label, value: step.values[keys[0]] as number }))
            .filter((item) => Number.isFinite(item.value))
        : [],
    [mode, rows, index, keys]
  )
  const sortedItems = React.useMemo(() => [...items].sort((a, b) => a.value - b.value), [items])
  const count = mode === "race" ? steps.length : items.length

  const timeline = React.useMemo(
    () => buildTimeline({ count, hold: timing.hold, transition: timing.transition, outro: 1.5 }),
    [count, timing.hold, timing.transition]
  )
  const player = useTimeline({ duration: timeline.duration, autoPlay, loop, onTimeChange })
  const now = time ?? player.time

  const layout = useLayoutBySize(
    React.useCallback(
    (size: MotionSize) => {
      const options = { ...size, top, highlight, format: valueFormat, fontSize: style.fontSize, radius: Math.min(style.radius, 8) }
      return mode === "race" ? barRaceFrames(steps, series, options) : ladderFrames(items, options)
    },
    [mode, steps, items, series, top, highlight, valueFormat, style.fontSize, style.radius]
    )
  )

  const sample = sampleTimeline(timeline, now)
  const label = mode === "race" ? (steps[sample.index]?.label ?? "") : (sortedItems[sample.index]?.label ?? "")
  const leader =
    mode === "race"
      ? series
          .map((item) => ({ item, value: steps[sample.index]?.values[item.key] }))
          .filter((entry): entry is { item: RaceSeries; value: number } => Number.isFinite(entry.value))
          .sort((a, b) => b.value - a.value)[0]
      : undefined
  const name = typeof frame.title === "string" ? frame.title : mode === "race" ? "Bar chart race" : "Size ladder"
  const nowDescription =
    mode === "race"
      ? leader
        ? `${label}: ${leader.item.label} leads with ${valueFormat(leader.value)}.`
        : label
      : sortedItems[sample.index]
        ? `${sortedItems[sample.index].label}: ${valueFormat(sortedItems[sample.index].value)}.`
        : ""

  return (
    <ChartFrame kind="bar-horizontal" label={name} empty={count === 0} titleSize={style.titleSize} className={className ?? "aspect-video"} {...frame}>
      <div data-slot="bar-race-chart" data-time={now.toFixed(3)} className="grid w-full min-w-0 gap-2">
        <MotionChart
          frame={(size) => timelineFrame(layout(size), timeline, now, morph)}
          label={`${name}, ${label}`}
          description={nowDescription}
          className={className ?? "aspect-video"}
        />
        {controls && time === undefined ? <TimelinePlayer player={player} label={label} labels={labels} /> : null}
      </div>
    </ChartFrame>
  )
}
