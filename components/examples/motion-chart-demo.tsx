"use client"

import * as React from "react"

import { MotionChart } from "@/components/charts/motion-chart"
import { TimelinePlayer, type TimelinePlayerLabels } from "@/components/charts/timeline-player"
import { useTimeline } from "@/components/charts/use-timeline"
import type { Frame, Mark } from "@/lib/core/motion/frame"
import { timelineFrame } from "@/lib/core/motion/frame"
import { buildTimeline } from "@/lib/core/motion/timeline"

// made-up numbers for the example: three states of the same four items
export const sample = [
  { item: "A", first: 40, second: 70, third: 20 },
  { item: "B", first: 80, second: 30, third: 60 },
  { item: "C", first: 20, second: 90, third: 100 },
  { item: "D", first: 60, second: 50, third: 40 },
]

type Row = (typeof sample)[number]
const states = ["first", "second", "third"] as const

/** One state as keyed marks: a bar and a counting value per item, sorted by value. */
function stateFrame(rows: Row[], state: (typeof states)[number], width: number, height: number): Frame {
  const sorted = [...rows].sort((a, b) => b[state] - a[state])
  const band = height / Math.max(1, rows.length)
  const marks: Mark[] = sorted.flatMap((row, rank): Mark[] => [
    { kind: "rect", key: `bar:${row.item}`, x: 24, y: rank * band + band * 0.15, width: (row[state] / 100) * (width - 80), height: band * 0.7, radius: 6, fill: rank === 0 ? "chart-1" : "mix(muted-foreground 45%, background)" },
    { kind: "text", key: `name:${row.item}`, x: 8, y: rank * band + band / 2, baseline: "middle", text: row.item, size: 13, weight: 600, fill: "foreground" },
    { kind: "text", key: `value:${row.item}`, x: 30 + (row[state] / 100) * (width - 80), y: rank * band + band / 2, baseline: "middle", text: String(row[state]), value: row[state], format: (value) => value.toFixed(0), size: 13, fill: "muted-foreground", tabular: true },
  ])
  return { width, height, marks }
}

const timeline = buildTimeline({ count: states.length, hold: 1, transition: 0.9 })

type DemoProps = {
  data?: Row[]
  /** What the drawing shows, for screen readers. */
  label?: string
  /** The texts of the player's buttons. */
  labels?: Partial<TimelinePlayerLabels>
}

function Morph({ data = sample, label = "Four items changing rank over three states", labels }: DemoProps) {
  const player = useTimeline({ duration: timeline.duration, loop: true })
  return (
    <div className="grid w-full gap-2">
      <MotionChart
        label={label}
        className="aspect-[2/1]"
        frame={({ width, height }) =>
          timelineFrame(states.map((state) => stateFrame(data, state, width, height)), timeline, player.time, { easing: "back-out" })
        }
      />
      <TimelinePlayer player={player} labels={labels} />
    </div>
  )
}

/** The building blocks: keyed marks per state, a timeline, a frame for any time, a player. */
export function MotionChartDemo(props: DemoProps) {
  return <Morph {...props} />
}
