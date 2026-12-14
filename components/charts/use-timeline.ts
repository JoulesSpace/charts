"use client"

import * as React from "react"

import { useReducedMotion } from "@/components/charts/chart-style"

export type TimelineControls = {
  /** The current time in seconds: everything drawn is a function of it. */
  time: number
  duration: number
  playing: boolean
  speed: number
  loop: boolean
  /** True when the visitor asked for less motion: the player starts at the end and never plays by itself. */
  reduced: boolean
  play: () => void
  pause: () => void
  toggle: () => void
  /** Jumps to a time in seconds (clamped to 0..duration). */
  seek: (seconds: number) => void
  setSpeed: (speed: number) => void
  setLoop: (loop: boolean) => void
}

export type UseTimelineOptions = {
  /** Length of the animation in seconds. */
  duration: number
  /** Start playing on mount; never with reduced motion. */
  autoPlay?: boolean
  /** Start again at the end. */
  loop?: boolean
  /** Playback speed (default 1). */
  speed?: number
  /** Where to start in seconds (default 0; the end with reduced motion). */
  initialTime?: number
  /** Called with the time whenever it changes, for a caption or a scroll position. */
  onTimeChange?: (seconds: number) => void
}

/**
 * A player for a timeline. It is the only place with a clock: `requestAnimationFrame` moves `time` forward,
 * and the chart draws the frame of that time, so pausing, scrubbing and playing backwards all show the same
 * frames. With reduced motion the player shows the end state and waits for a press on play.
 */
export function useTimeline({
  duration,
  autoPlay = false,
  loop: initialLoop = false,
  speed: initialSpeed = 1,
  initialTime,
  onTimeChange,
}: UseTimelineOptions): TimelineControls {
  const reduced = useReducedMotion()
  const length = Math.max(0, Number.isFinite(duration) ? duration : 0)
  const [ownTime, setTime] = React.useState(() => Math.max(0, initialTime ?? 0))
  const [ownPlaying, setPlaying] = React.useState(autoPlay)
  const [speed, setSpeed] = React.useState(initialSpeed)
  const [loop, setLoop] = React.useState(initialLoop)
  // until the visitor presses something, reduced motion shows the end state and nothing plays by itself
  const [touched, setTouched] = React.useState(false)
  const still = reduced && !touched
  const time = still ? length : Math.min(length, ownTime)
  const playing = ownPlaying && !still
  const timeRef = React.useRef(time)
  const onChange = React.useRef(onTimeChange)

  React.useEffect(() => {
    onChange.current = onTimeChange
    timeRef.current = time
  })

  const update = React.useCallback((next: number) => {
    timeRef.current = next
    setTime(next)
    onChange.current?.(next)
  }, [])

  React.useEffect(() => {
    if (!playing || typeof requestAnimationFrame === "undefined") return
    let last: number | undefined
    let frame = 0
    const tick = (now: number) => {
      const step = last === undefined ? 0 : ((now - last) / 1000) * speed
      last = now
      let next = Math.min(length, timeRef.current) + step
      if (next >= length) {
        if (loop && length > 0) next %= length
        else {
          update(length)
          setPlaying(false)
          return
        }
      }
      update(next)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, speed, loop, length, update])

  const play = React.useCallback(() => {
    setTouched(true)
    if (timeRef.current >= length) update(0)
    setPlaying(true)
  }, [length, update])

  const pause = React.useCallback(() => {
    setTouched(true)
    setPlaying(false)
  }, [])

  const seek = React.useCallback(
    (seconds: number) => {
      setTouched(true)
      update(Math.max(0, Math.min(length, Number.isFinite(seconds) ? seconds : 0)))
    },
    [length, update]
  )

  return {
    time,
    duration: length,
    playing,
    speed,
    loop,
    reduced,
    play,
    pause,
    toggle: () => (playing ? pause() : play()),
    seek,
    setSpeed,
    setLoop,
  }
}
