"use client"

import * as React from "react"
import { Pause, Play, RotateCcw } from "lucide-react"

import type { TimelineControls } from "@/components/charts/use-timeline"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type TimelinePlayerLabels = {
  play: string
  pause: string
  replay: string
  time: string
  speed: string
}

export const defaultTimelinePlayerLabels: TimelinePlayerLabels = {
  play: "Play",
  pause: "Pause",
  replay: "Play again",
  time: "Time",
  speed: "Speed",
}

const TimelinePlayerLabelsContext = React.createContext<Partial<TimelinePlayerLabels> | undefined>(undefined)

/**
 * Texts for every `TimelinePlayer` inside, also the ones of the race charts and tile maps: wrap the app once to
 * show the buttons in its language. A `labels` prop on a player still wins.
 */
export function TimelinePlayerLabelsProvider({ labels, children }: { labels?: Partial<TimelinePlayerLabels>; children: React.ReactNode }) {
  return <TimelinePlayerLabelsContext.Provider value={labels}>{children}</TimelinePlayerLabelsContext.Provider>
}

export type TimelinePlayerProps = {
  player: TimelineControls
  /** The text for the current time, such as the year on screen; default seconds. */
  label?: string
  /** Speeds the speed button cycles through (default 0.5, 1, 2). */
  speeds?: number[]
  labels?: Partial<TimelinePlayerLabels>
  className?: string
}

const seconds = (value: number) => `${value.toFixed(1)} s`

/**
 * Controls of a timeline: play or pause, a slider to scrub, the current time and the speed. Space on the slider
 * plays or pauses; arrow keys step a tenth of the length, Home and End jump to the ends.
 */
export function TimelinePlayer({ player, label, speeds = [0.5, 1, 2], labels: own, className }: TimelinePlayerProps) {
  const shared = React.useContext(TimelinePlayerLabelsContext)
  const labels = { ...defaultTimelinePlayerLabels, ...shared, ...own }
  const atEnd = player.time >= player.duration && player.duration > 0
  const text = label ?? seconds(player.time)
  const step = player.duration / 10 || 0.1

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === " ") {
      event.preventDefault()
      player.toggle()
    } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault()
      player.seek(player.time + step)
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault()
      player.seek(player.time - step)
    }
  }

  return (
    <div data-slot="timeline-player" className={cn("flex w-full min-w-0 items-center gap-2", className)}>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        onClick={player.toggle}
        aria-label={player.playing ? labels.pause : atEnd ? labels.replay : labels.play}
        title={player.playing ? labels.pause : atEnd ? labels.replay : labels.play}
      >
        {player.playing ? <Pause /> : atEnd ? <RotateCcw /> : <Play />}
      </Button>
      <input
        type="range"
        min={0}
        max={player.duration}
        step="any"
        value={player.time}
        aria-label={labels.time}
        aria-valuetext={text}
        onChange={(event) => {
          if (player.playing) player.pause()
          player.seek(Number(event.currentTarget.value))
        }}
        onKeyDown={onKeyDown}
        className="h-1.5 min-w-0 flex-1 cursor-pointer accent-primary"
      />
      <span className="min-w-12 text-right text-xs text-muted-foreground tabular-nums" aria-hidden="true">
        {text}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="tabular-nums"
        aria-label={`${labels.speed}: ${player.speed}x`}
        title={labels.speed}
        onClick={() => player.setSpeed(speeds[(speeds.indexOf(player.speed) + 1) % speeds.length] ?? 1)}
      >
        {player.speed}x
      </Button>
    </div>
  )
}
