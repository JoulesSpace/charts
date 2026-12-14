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
  useRaceMotion,
  type MotionSize,
  type RaceAnnotationProps,
  type RaceTiming,
} from "@/components/charts/motion-chart"
import { TimelinePlayer, type TimelinePlayerLabels } from "@/components/charts/timeline-player"
import { useTimeline } from "@/components/charts/use-timeline"
import type { ChartConfig } from "@/components/ui/chart"
import { activeAnnotations } from "@/lib/core/motion/annotations"
import { raceTimeLabel, type RaceSeries } from "@/lib/core/motion/bar-race"
import { lineRaceBeats } from "@/lib/core/motion/beats"
import {
  lerpLineRaceState,
  lineRaceModel,
  lineRaceState,
  lineRaceStateFrame,
  type LineRaceCurve,
  type LineRaceDomain,
  type LineRaceOptions,
} from "@/lib/core/motion/line-race"
import { defaultNumberFormat } from "@/lib/core/motion/scale"
import { precompute } from "@/lib/core/motion/smooth"
import { buildTimeline, positionAt } from "@/lib/core/motion/timeline"

export type LineRaceChartProps<TData extends Record<string, unknown>> = ChartFrameProps &
  ChartStyleProps &
  RaceTiming &
  RaceAnnotationProps & {
    data: TData[]
    /** The time column: one row per step. */
    index: keyof TData & string
    /** One entry per line with its label and an optional colour. */
    config: ChartConfig
    /** "leader" colours only the line in front (default); "all" every line in its own colour. */
    highlight?: "leader" | "all"
    format?: (value: number) => string
    /** The shape between two points (default "monotone": smooth, never past the data; "step" holds each value). */
    curve?: LineRaceCurve
    /** How the value axis follows the data: "fixed" (default, from the preset), "grow" in round steps, "ease" glides. */
    yDomain?: LineRaceDomain
    /**
     * "realtime" computes each frame when it is drawn (default); "precomputed" computes every frame at `fps` up
     * front and looks them up: the same frames, cached, for long series and exports.
     */
    interpolation?: "realtime" | "precomputed"
    /** Frames per second of `interpolation="precomputed"` (default 60). */
    fps?: number
    /** A centred moving average over this many points before drawing (default 1: none). */
    smoothing?: number
    autoPlay?: boolean
    loop?: boolean
    controls?: boolean
    /** Drive the chart from outside (seconds); hides the controls. */
    time?: number
    onTimeChange?: (seconds: number) => void
    labels?: Partial<TimelinePlayerLabels>
    /** Room kept free above and below the plot in px, for a title over it and a text under it. */
    insets?: LineRaceOptions["insets"]
    className?: string
  }

/**
 * A line race: every line draws along the time axis, with its name and value at the head and only the leader in
 * colour. The head moves along the curve to the next point, so the lines grow smoothly; names glide past each
 * other when lines cross. The time axis stays fixed; the value axis stays fixed too unless `yDomain` says otherwise.
 */
export function LineRaceChart<TData extends Record<string, unknown>>({
  data,
  index,
  config,
  highlight = "leader",
  format,
  curve = "monotone",
  yDomain,
  interpolation = "realtime",
  fps = 60,
  smoothing,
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
  annotations,
  beatMarkers,
  onBeats,
  insets,
  className,
  ...frame
}: LineRaceChartProps<TData>) {
  const race = useRaceMotion({ preset, tone, hold, transition, easing })
  const style = race.style
  const domain = yDomain ?? race.motion.yDomain ?? "fixed"
  const keys = React.useMemo(() => Object.keys(config), [config])
  const valueFormat = format ?? styleFormatter(style) ?? defaultNumberFormat
  const explained = useChartExplanation("line-race", data, { config, index }, { format: valueFormat })
  const series = React.useMemo<RaceSeries[]>(
    () => keys.map((key) => ({ key, label: String(config[key]?.label ?? key), color: config[key]?.color })),
    [keys, config]
  )
  const steps = React.useMemo(() => rowsToSteps(Array.isArray(data) ? data : [], index, keys), [data, index, keys])
  const timeline = React.useMemo(
    () => buildTimeline({ count: steps.length, hold: race.hold, transition: race.transition, outro: 1.5 }),
    [steps.length, race.hold, race.transition]
  )
  const player = useTimeline({ duration: timeline.duration, autoPlay, loop, onTimeChange })
  const now = time ?? player.time
  const ease = race.easing

  const layout = useLayoutBySize(
    React.useCallback(
      (size: MotionSize) => {
        const model = lineRaceModel(steps, series, {
          ...size,
          highlight,
          format: valueFormat,
          fontSize: style.fontSize,
          strokeWidth: Math.max(1.5, style.strokeWidth),
          curve,
          yDomain: domain,
          smoothing,
          insets,
        })
        const stateAt = (seconds: number) => lineRaceState(model, positionAt(timeline, seconds, ease))
        // precomputed: every frame at `fps` once, then looked up; the same states as computed on the fly
        const keyframes = interpolation === "precomputed" ? precompute(stateAt, timeline.duration, fps, lerpLineRaceState) : undefined
        return { model, state: keyframes ?? stateAt }
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [steps, series, highlight, valueFormat, style.fontSize, style.strokeWidth, curve, domain, smoothing, timeline, ease, interpolation, fps, insets?.top, insets?.bottom]
    )
  )

  // the beats from the same timeline and model as the frames, laid out at a nominal size
  const beats = React.useMemo(
    () => lineRaceBeats(lineRaceModel(steps, series, { width: 640, height: 360, curve, smoothing }), timeline, { easing: ease, annotations }),
    [steps, series, curve, smoothing, timeline, ease, annotations]
  )
  useBeatsReport(beats, onBeats)
  const markers = React.useMemo(() => markersOf(beats, beatMarkers), [beats, beatMarkers])

  const position = positionAt(timeline, now, ease)
  const nearest = Math.max(0, Math.min(steps.length - 1, Math.round(position)))
  const label = raceTimeLabel(steps, position)
  const de = useChartMessages().locale === "de"
  const name = typeof frame.title === "string" ? frame.title : de ? "Linienrennen" : "Line race"
  const current = series
    .map((item) => ({ item, value: steps[nearest]?.values[item.key] }))
    .filter((entry): entry is { item: RaceSeries; value: number } => Number.isFinite(entry.value))
    .sort((a, b) => b.value - a.value)[0]

  return (
    <ChartFrame kind="line" label={name} empty={steps.length === 0} titleSize={style.titleSize} className={className ?? "aspect-video"} explanation={explained} {...frame}>
      <div
        data-slot="line-race-chart"
        data-time={now.toFixed(3)}
        data-position={position.toFixed(3)}
        data-flow={race.flow}
        className="grid w-full min-w-0 gap-2"
      >
        <MotionChart
          frame={(size) => {
            const laid = layout(size)
            return lineRaceStateFrame(laid.model, laid.state(now), annotations)
          }}
          label={`${name}, ${label}`}
          description={[
            current ? `${steps[nearest]?.label ?? label}: ${current.item.label} ${de ? "führt mit" : "leads with"} ${valueFormat(current.value)}.` : label,
            ...activeAnnotations(annotations, steps.map((step) => step.label), position),
          ].join(" ")}
          className={className ?? "aspect-video"}
        />
        {controls && time === undefined ? <TimelinePlayer player={player} label={label} labels={labels} markers={markers} /> : null}
      </div>
    </ChartFrame>
  )
}
