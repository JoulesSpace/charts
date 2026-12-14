"use client"

import * as React from "react"

import { useChartExplanation } from "@/components/charts/chart-annotations"
import { ChartFrame, type ChartFrameProps } from "@/components/charts/chart-frame"
import { useChartMessages } from "@/components/charts/chart-messages"
import { styleFormatter, type ChartStyleProps } from "@/components/charts/chart-style"
import {
  beatMarkers as markersOf,
  MotionChart,
  rowsToSteps,
  useBeatsReport,
  useLayoutBySize,
  useMotion,
  useRaceMotion,
  type MotionSize,
  type RaceAnnotationProps,
  type RaceTiming,
} from "@/components/charts/motion-chart"
import { TimelinePlayer, type TimelinePlayerLabels } from "@/components/charts/timeline-player"
import { useTimeline } from "@/components/charts/use-timeline"
import type { ChartConfig } from "@/components/ui/chart"
import { activeAnnotations } from "@/lib/core/motion/annotations"
import { barRaceFrameAt, barRaceModel, ladderFrames, raceTimeLabel, raceValueAt, type RaceSeries, type RankedBarsOptions } from "@/lib/core/motion/bar-race"
import { barRaceBeats, ladderBeats } from "@/lib/core/motion/beats"
import { timelineFrame } from "@/lib/core/motion/frame"
import { defaultNumberFormat } from "@/lib/core/motion/scale"
import { buildTimeline, positionAt, sampleTimeline } from "@/lib/core/motion/timeline"

export type BarRaceChartProps<TData extends Record<string, unknown>> = ChartFrameProps &
  ChartStyleProps &
  RaceTiming &
  RaceAnnotationProps & {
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
    /**
     * Steps a swap of two bars takes, centred on the moment their values cross; default from the preset (0.5,
     * or 1 when stepped). 0 swaps at once.
     */
    rankTransition?: number
    /** How far a bar runs past its new place on a swap, 0..1; default from the preset (marketing 0.35, else 0). */
    rankOvershoot?: number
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
    /**
     * "fill": rows take all the height and names and values grow with them, for tall frames such as 9:16.
     * Default "fit".
     */
    fit?: RankedBarsOptions["fit"]
    /** Room kept free above and below the bars in px, for a title over them and a text under them. */
    insets?: RankedBarsOptions["insets"]
    /** Size classes of the drawing (default `aspect-video`). */
    className?: string
  }

/**
 * A bar chart race: one bar per series, ranked at every step of time, the leader on top and in colour. Every
 * step uses the same scale from zero, so a bar's length means the same number all the way through. In a ladder,
 * the items appear smallest first and the biggest comes last. Each frame is a pure function of the time.
 *
 * By default the race flows: values and ranks interpolate between the data points with no pause, bars overtake
 * mid-way and the value labels count. A `hold` above 0 (or a stepped preset) stops at every step instead.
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
  easing,
  rankTransition,
  rankOvershoot,
  annotations,
  beatMarkers,
  onBeats,
  fit,
  insets,
  className,
  ...frame
}: BarRaceChartProps<TData>) {
  const race = useRaceMotion({ preset, tone, hold, transition, easing })
  const { style, timeline: timing, morph } = useMotion({ preset, tone, hold, transition })
  const keys = React.useMemo(() => Object.keys(config), [config])
  const valueFormat = format ?? styleFormatter(style) ?? defaultNumberFormat
  const explained = useChartExplanation("bar-race", data, { config, index }, { format: valueFormat })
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

  const motion = race.motion
  const ranks = rankTransition ?? motion.rankTransition ?? (race.flow === "stepped" ? 1 : 0.5)
  const overshoot = rankOvershoot ?? motion.rankOvershoot ?? 0
  // a race flows through its steps (continuous by default); a ladder reveals one item per step and holds
  const timeline = React.useMemo(
    () =>
      mode === "race"
        ? buildTimeline({ count, hold: race.hold, transition: race.transition, outro: 1.5 })
        : buildTimeline({ count, hold: timing.hold, transition: timing.transition, outro: 1.5 }),
    [mode, count, race.hold, race.transition, timing.hold, timing.transition]
  )
  const player = useTimeline({ duration: timeline.duration, autoPlay, loop, onTimeChange })
  const now = time ?? player.time

  const layout = useLayoutBySize(
    React.useCallback(
      (size: MotionSize) => {
        const options = { ...size, top, highlight, format: valueFormat, fontSize: style.fontSize, radius: Math.min(style.radius, 8), fit, insets }
        return mode === "race"
          ? { race: barRaceModel(steps, series, { ...options, rankTransition: ranks, rankOvershoot: overshoot, rankSnap: race.flow === "stepped" }), ladder: [] }
          : { race: undefined, ladder: ladderFrames(items, options) }
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [mode, steps, items, series, top, highlight, valueFormat, style.fontSize, style.radius, ranks, overshoot, race.flow, fit, insets?.top, insets?.bottom]
    )
  )

  // the beats come from the same timeline and race model as the frames (laid out at a nominal size: only the
  // number of bars on screen matters for them)
  const beats = React.useMemo(() => {
    if (mode === "ladder") return ladderBeats(sortedItems, timeline)
    const model = barRaceModel(steps, series, { width: 640, height: 360, top, rankTransition: ranks, rankSnap: race.flow === "stepped" })
    return barRaceBeats(model, timeline, { easing: race.easing, annotations })
  }, [mode, sortedItems, steps, series, top, ranks, race.flow, race.easing, timeline, annotations])
  useBeatsReport(beats, onBeats)
  const markers = React.useMemo(() => markersOf(beats, beatMarkers), [beats, beatMarkers])

  const de = useChartMessages().locale === "de"
  const sample = sampleTimeline(timeline, now)
  const position = positionAt(timeline, now, race.easing)
  const nearest = Math.max(0, Math.min(count - 1, Math.round(position)))
  const label = mode === "race" ? raceTimeLabel(steps, position) : (sortedItems[sample.index]?.label ?? "")
  const leader =
    mode === "race"
      ? series
          .map((item) => ({ item, value: raceValueAt(steps, item.key, position) }))
          .filter((entry): entry is { item: RaceSeries; value: number } => Number.isFinite(entry.value))
          .sort((a, b) => b.value - a.value)[0]
      : undefined
  const name = typeof frame.title === "string" ? frame.title : mode === "race" ? (de ? "Balkenrennen" : "Bar chart race") : de ? "Größenleiter" : "Size ladder"
  const nowDescription =
    mode === "race"
      ? leader
        ? de
          ? `${label}: ${leader.item.label} führt mit ${valueFormat(leader.value)}.`
          : `${label}: ${leader.item.label} leads with ${valueFormat(leader.value)}.`
        : label
      : sortedItems[sample.index]
        ? `${sortedItems[sample.index].label}: ${valueFormat(sortedItems[sample.index].value)}.`
        : ""
  const drawn = (size: MotionSize) => {
    const laid = layout(size)
    return laid.race ? barRaceFrameAt(laid.race, position, annotations) : timelineFrame(laid.ladder, timeline, now, morph)
  }

  return (
    <ChartFrame kind="bar-horizontal" label={name} empty={count === 0} titleSize={style.titleSize} className={className ?? "aspect-video"} explanation={explained} {...frame}>
      <div data-slot="bar-race-chart" data-time={now.toFixed(3)} data-position={mode === "race" ? position.toFixed(3) : undefined} data-step={mode === "race" ? nearest : sample.index} data-flow={mode === "race" ? race.flow : "stepped"} className="grid w-full min-w-0 gap-2">
        <MotionChart
          frame={drawn}
          label={`${name}, ${label}`}
          description={[nowDescription, ...(mode === "race" ? activeAnnotations(annotations, steps.map((step) => step.label), position) : [])].join(" ")}
          className={className ?? "aspect-video"}
        />
        {controls && time === undefined ? <TimelinePlayer player={player} label={label} labels={labels} markers={markers} /> : null}
      </div>
    </ChartFrame>
  )
}
