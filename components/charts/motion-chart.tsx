"use client"

import * as React from "react"

import { chartMotion, useChartStyle, type ChartMotion, type ChartStyle, type ChartStyleProps } from "@/components/charts/chart-style"
import type { EasingName } from "@/lib/core/motion/ease"
import type { Frame, MorphOptions } from "@/lib/core/motion/frame"
import { frameToNodes, type SvgNode } from "@/lib/core/motion/svg"
import type { TimelineOptions } from "@/lib/core/motion/timeline"
import { cn } from "@/lib/utils"

export type MotionSize = { width: number; height: number }

const reactName = (name: string) =>
  name.startsWith("data-") || name.startsWith("aria-") ? name : name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())

const styleObject = (text: string) =>
  Object.fromEntries(
    text
      .split(";")
      .filter(Boolean)
      .map((rule) => {
        const [name, value] = rule.split(":")
        return [reactName(name.trim()), value.trim()]
      })
  ) as React.CSSProperties

/** An SVG node tree as React elements. */
export function svgNodeToReact(node: SvgNode | string, key?: React.Key): React.ReactNode {
  if (typeof node === "string") return node
  const props: Record<string, unknown> = { key }
  for (const [name, value] of Object.entries(node.attrs)) {
    if (name === "style") props.style = styleObject(String(value))
    else if (name === "class") props.className = value
    else props[reactName(name)] = value
  }
  return React.createElement(node.tag, props, ...(node.children?.map((child, index) => svgNodeToReact(child, index)) ?? []))
}

/** The size of an element, followed as it changes. */
function useSize<T extends HTMLElement>() {
  const ref = React.useRef<T>(null)
  const [size, setSize] = React.useState<MotionSize>({ width: 0, height: 0 })
  React.useEffect(() => {
    const element = ref.current
    if (!element || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width)
      const height = Math.round(entry.contentRect.height)
      setSize((current) => (current.width === width && current.height === height ? current : { width, height }))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, size] as const
}

export type MotionChartProps = {
  /** The frame to show, laid out for the measured size. Must be pure: call it twice, get the same frame. */
  frame: (size: MotionSize) => Frame
  /** Accessible name of the picture. */
  label: string
  /** A text alternative of what the frame shows now, read on request. */
  description?: string
  /** Size classes; the chart fills the box (default `aspect-video w-full`). */
  className?: string
}

/**
 * Draws a frame of keyed marks as SVG, sized to its box. It holds no time of its own: give it the frame of the
 * current time (from `useTimeline`, a scroll position or a test), and the same time always draws the same SVG.
 * Colours are theme tokens, so it follows light and dark mode.
 */
export function MotionChart({ frame, label, description, className }: MotionChartProps) {
  const [ref, size] = useSize<HTMLDivElement>()
  const ready = size.width > 0 && size.height > 0
  const nodes = ready ? frameToNodes(frame(size)) : []
  return (
    <div ref={ref} data-slot="motion-chart" className={cn("relative aspect-video w-full min-w-0", className)}>
      {ready ? (
        <svg
          role="img"
          aria-label={label}
          width={size.width}
          height={size.height}
          viewBox={`0 0 ${size.width} ${size.height}`}
          className="absolute inset-0 overflow-visible font-sans"
        >
          {description ? <desc>{description}</desc> : null}
          {nodes.map((node, index) => svgNodeToReact(node, index))}
        </svg>
      ) : null}
    </div>
  )
}

/** The easing of each motion feel. */
export const motionEasings: Record<ChartMotion["easing"], EasingName> = {
  linear: "linear",
  calm: "cubic-in-out",
  quick: "cubic-out",
  lively: "back-out",
}

export type MotionTiming = {
  /** Seconds each state stays; default from the style preset. */
  hold?: number
  /** Seconds of a move between states; default from the style preset. */
  transition?: number
}

/**
 * The motion of an animated chart: its style (preset and tone, reduced motion included), the timeline options
 * and the morph options. Props win over the preset; reduced motion turns moves into cuts.
 */
export function useMotion({ preset, tone, hold, transition }: ChartStyleProps & MotionTiming): {
  style: ChartStyle
  motion: ChartMotion
  timeline: Pick<TimelineOptions, "hold" | "transition">
  morph: MorphOptions
} {
  const style = useChartStyle({ preset, tone })
  const motion = chartMotion(style)
  const still = !motion.tween
  return {
    style,
    motion,
    timeline: {
      hold: hold ?? motion.hold,
      transition: still ? 0 : (transition ?? motion.transition),
    },
    morph: { easing: motionEasings[motion.easing], stagger: motion.stagger > 0 ? 1 - motion.stagger : 1 },
  }
}

/** A layout function that remembers its result for the last size it was asked for. */
export function cacheBySize<T>(layout: (size: MotionSize) => T): (size: MotionSize) => T {
  const cache = new Map<string, T>()
  return (size) => {
    const id = `${size.width}x${size.height}`
    if (!cache.has(id)) {
      cache.clear()
      cache.set(id, layout(size))
    }
    return cache.get(id) as T
  }
}

/**
 * Remembers the result of a layout function for the last size it was asked for, so a playing chart lays out its
 * states once. Pass a stable function (`React.useCallback`); a new function starts afresh.
 */
export function useLayoutBySize<T>(layout: (size: MotionSize) => T): (size: MotionSize) => T {
  return React.useMemo(() => cacheBySize(layout), [layout])
}

/** Rows to race steps: one step per row, labelled by `index`, with a value per series key. */
export function rowsToSteps(data: readonly Record<string, unknown>[], index: string, keys: readonly string[]) {
  return data.map((row) => ({
    label: String(row[index] ?? ""),
    values: Object.fromEntries(
      keys.map((key) => {
        const value = row[key]
        const number = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN
        return [key, Number.isFinite(number) ? number : undefined]
      })
    ),
  }))
}
