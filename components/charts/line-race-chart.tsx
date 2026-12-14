"use client"

import * as React from "react"

import { ChartFrame, type ChartFrameProps } from "@/components/charts/chart-frame"
import { styleFormatter, type ChartStyleProps } from "@/components/charts/chart-style"
import { MotionChart, rowsToSteps, useMotion, type MotionTiming } from "@/components/charts/motion-chart"
import { TimelinePlayer, type TimelinePlayerLabels } from "@/components/charts/timeline-player"
import { useTimeline } from "@/components/charts/use-timeline"
import type { ChartConfig } from "@/components/ui/chart"
import type { RaceSeries } from "@/lib/core/motion/bar-race"
import { lineRaceFrame } from "@/lib/core/motion/line-race"
import { defaultNumberFormat } from "@/lib/core/motion/scale"
import { buildTimeline, sampleTimeline } from "@/lib/core/motion/timeline"

export type LineRaceChartProps<TData extends Record<string, unknown>> = ChartFrameProps &
  ChartStyleProps &
  MotionTiming & {
    data: TData[]
    /** The time column: one row per step. */
    index: keyof TData & string
    /** One entry per line with its label and an optional colour. */
    config: ChartConfig
    /** "leader" colours only the line in front (default); "all" every line in its own colour. */
    highlight?: "leader" | "all"
    format?: (value: number) => string
    autoPlay?: boolean
    loop?: boolean
    controls?: boolean
    /** Drive the chart from outside (seconds); hides the controls. */
    time?: number
    onTimeChange?: (seconds: number) => void
    labels?: Partial<TimelinePlayerLabels>
    className?: string
  }

/**
 * A line race: every line draws along the time axis, with its name and value at the head and only the leader in
 * colour. The time axis and the value scale from zero stay fixed, so the lines grow without the axes jumping.
 */
export function LineRaceChart<TData extends Record<string, unknown>>({
  data,
  index,
  config,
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
}: LineRaceChartProps<TData>) {
  const { style, motion, timeline: timing } = useMotion({ preset, tone, hold: hold ?? 0, transition })
  const keys = React.useMemo(() => Object.keys(config), [config])
  const valueFormat = format ?? styleFormatter(style) ?? defaultNumberFormat
  const series = React.useMemo<RaceSeries[]>(
    () => keys.map((key) => ({ key, label: String(config[key]?.label ?? key), color: config[key]?.color })),
    [keys, config]
  )
  const steps = React.useMemo(() => rowsToSteps(Array.isArray(data) ? data : [], index, keys), [data, index, keys])
  // a line grows steadily; with no tweening (research preset, reduced motion) it steps from point to point
  const timeline = React.useMemo(
    () => buildTimeline({ count: steps.length, hold: motion.tween ? timing.hold : Math.max(0.3, timing.hold ?? 0), transition: timing.transition, outro: 1.5 }),
    [steps.length, motion.tween, timing.hold, timing.transition]
  )
  const player = useTimeline({ duration: timeline.duration, autoPlay, loop, onTimeChange })
  const now = time ?? player.time
  const sample = sampleTimeline(timeline, now)
  // a line grows at a steady pace: eased steps would make it pulse at every point, and an overshoot would draw
  // past the data; the preset sets the pace (and whether it moves at all)
  const position = sample.kind === "transition" ? sample.from + (sample.to - sample.from) * sample.progress : sample.from
  const label = steps[sample.index]?.label ?? ""
  const name = typeof frame.title === "string" ? frame.title : "Line race"
  const current = series
    .map((item) => ({ item, value: steps[sample.index]?.values[item.key] }))
    .filter((entry): entry is { item: RaceSeries; value: number } => Number.isFinite(entry.value))
    .sort((a, b) => b.value - a.value)[0]

  return (
    <ChartFrame kind="line" label={name} empty={steps.length === 0} titleSize={style.titleSize} className={className ?? "aspect-video"} {...frame}>
      <div data-slot="line-race-chart" data-time={now.toFixed(3)} className="grid w-full min-w-0 gap-2">
        <MotionChart
          frame={(size) =>
            lineRaceFrame(steps, series, { ...size, highlight, format: valueFormat, fontSize: style.fontSize, strokeWidth: Math.max(1.5, style.strokeWidth) }, position)
          }
          label={`${name}, ${label}`}
          description={current ? `${label}: ${current.item.label} leads with ${valueFormat(current.value)}.` : label}
          className={className ?? "aspect-video"}
        />
        {controls && time === undefined ? <TimelinePlayer player={player} label={label} labels={labels} /> : null}
      </div>
    </ChartFrame>
  )
}
