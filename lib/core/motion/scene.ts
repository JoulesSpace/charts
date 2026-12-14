/**
 * The hand-over to video: an animation becomes a list of frames, one per video frame, as standalone SVG or as
 * a scene stream (JSON Lines) that a renderer turns into pixels. Nothing here encodes video; it only samples a
 * pure `(seconds) => Frame` function at exact frame times, so the same input always gives the same files.
 *
 * Scene stream: line 1 is a header `{"type":"header","format":"scene/0","width","height","fps",
 * "durationInFrames","background","fonts":[],"audio":[],"meta":{}}`, then one line per frame
 * `{"type":"frame","index":i,"root":{"kind":"group","children":[...]}}`, then `{"type":"end","frames":n}`. Nodes
 * are `rect` (x, y, w, h, radius, fill, stroke), `ellipse` (cx, cy, rx, ry, fill, stroke), `path` (d, fill,
 * stroke) and `text` (x, y as baseline, anchor, text, font, fill, stroke, paintOrder, features), each with an
 * optional `opacity` and `id` (the mark's key). Colours are plain (`#rrggbb`); a stroke is
 * `{"paint","width","join","cap"}`.
 */
import { cssColor, lightTokenColors, type ColorResolver } from "@/lib/core/motion/color"
import type { Frame, Mark } from "@/lib/core/motion/frame"
import { drawnPoints, frameToSvg, pathData, round2, textBaseline } from "@/lib/core/motion/svg"
import { frameTimes } from "@/lib/core/motion/timeline"

/** An animation: the frame at any time in seconds. Must be pure (no clock, no randomness). */
export type FrameSource = (seconds: number) => Frame

export type ExportFramesOptions = {
  /** Frames per second (default 30). */
  fps?: number
  /** Colours of tokens; default the light theme. Files cannot read the page's CSS variables. */
  colors?: ColorResolver
  /** Background token or colour (default "background"); `false` for a transparent background. */
  background?: string | false
  fontFamily?: string
}

export type ExportedFrame = {
  index: number
  /** Seconds. */
  time: number
  /** The frame as a standalone SVG. */
  svg: string
}

const colorsOf = (options: ExportFramesOptions) => options.colors ?? lightTokenColors

/** Every frame of an animation as SVG, at exact times i / fps from 0 to `duration`. */
export function exportFrames(source: FrameSource, duration: number, options: ExportFramesOptions = {}): ExportedFrame[] {
  const colors = colorsOf(options)
  const background = options.background === false ? undefined : (options.background ?? "background")
  return frameTimes(duration, options.fps ?? 30).map((time, index) => ({
    index,
    time,
    svg: frameToSvg(source(time), { colors, background, fontFamily: options.fontFamily }),
  }))
}

export type SceneStroke = { paint: string; width: number; join?: "round" | "miter" | "bevel"; cap?: "round" | "butt" | "square" }

export type SceneNode =
  | { kind: "group"; id?: string; opacity?: number; children: SceneNode[] }
  | { kind: "rect"; id?: string; opacity?: number; x: number; y: number; w: number; h: number; radius?: number; fill?: string; stroke?: SceneStroke }
  | { kind: "ellipse"; id?: string; opacity?: number; cx: number; cy: number; rx: number; ry: number; fill?: string; stroke?: SceneStroke }
  | { kind: "path"; id?: string; opacity?: number; d: string; fill?: string; stroke?: SceneStroke }
  | {
      kind: "text"
      id?: string
      opacity?: number
      x: number
      y: number
      anchor?: "start" | "middle" | "end"
      text: string
      font: { family: string; weight: number; size: number }
      fill: string
      stroke?: SceneStroke
      paintOrder?: "stroke-fill"
      features?: string[]
    }

type SceneOptions = { colors: ColorResolver; fontFamily: string }

function markToScene(mark: Mark, options: SceneOptions): SceneNode | undefined {
  const opacity = mark.opacity ?? 1
  if (opacity <= 0.001) return undefined
  const color = (value: string) => cssColor(value, options.colors)
  const base = { id: mark.key, ...(opacity < 0.999 ? { opacity: round2(opacity) } : {}) }
  switch (mark.kind) {
    case "rect":
      if (mark.width <= 0.01 || mark.height <= 0.01) return undefined
      return {
        kind: "rect",
        ...base,
        x: round2(mark.x),
        y: round2(mark.y),
        w: round2(mark.width),
        h: round2(mark.height),
        ...(mark.radius ? { radius: round2(Math.min(mark.radius, mark.width / 2, mark.height / 2)) } : {}),
        fill: color(mark.fill),
        ...(mark.stroke && (mark.strokeWidth ?? 1) > 0 ? { stroke: { paint: color(mark.stroke), width: round2(mark.strokeWidth ?? 1) } } : {}),
      }
    case "circle":
      if (mark.r <= 0.01) return undefined
      return {
        kind: "ellipse",
        ...base,
        cx: round2(mark.cx),
        cy: round2(mark.cy),
        rx: round2(mark.r),
        ry: round2(mark.r),
        fill: color(mark.fill),
        ...(mark.stroke && (mark.strokeWidth ?? 1) > 0 ? { stroke: { paint: color(mark.stroke), width: round2(mark.strokeWidth ?? 1) } } : {}),
      }
    case "path": {
      const points = drawnPoints(mark)
      if (points.length < 2) return undefined
      return { kind: "path", ...base, d: pathData(points), stroke: { paint: color(mark.stroke), width: round2(mark.strokeWidth), join: "round", cap: "round" } }
    }
    case "text":
      if (!mark.text) return undefined
      return {
        kind: "text",
        ...base,
        x: round2(mark.x),
        y: round2(textBaseline(mark)),
        ...(mark.anchor && mark.anchor !== "start" ? { anchor: mark.anchor } : {}),
        text: mark.text,
        font: { family: options.fontFamily, weight: mark.weight ?? 400, size: round2(mark.size) },
        fill: color(mark.fill),
        ...(mark.halo ? { stroke: { paint: color(mark.halo), width: round2(Math.max(2, mark.size / 4)), join: "round" as const }, paintOrder: "stroke-fill" as const } : {}),
        ...(mark.tabular ? { features: ["tnum"] } : {}),
      }
  }
}

/** One frame as a scene node tree with plain colours. */
export function frameToScene(frame: Frame, options: { colors?: ColorResolver; fontFamily?: string } = {}): SceneNode {
  const scene: SceneOptions = { colors: options.colors ?? lightTokenColors, fontFamily: options.fontFamily ?? "Inter" }
  const children: SceneNode[] = []
  for (const mark of frame.marks) {
    const node = markToScene(mark, scene)
    if (node) children.push(node)
  }
  return { kind: "group", children }
}

export type SceneStreamOptions = ExportFramesOptions & {
  /** Size of the video; frames are laid out for it by the source. Default the size of the first frame. */
  width?: number
  height?: number
  /** Free-form data for the renderer's logs (chart name, data hash). */
  meta?: Record<string, unknown>
}

/** An animation as a scene stream: the header, one JSON line per frame, the end line. */
export function sceneStream(source: FrameSource, duration: number, options: SceneStreamOptions = {}): string[] {
  const fps = options.fps ?? 30
  const colors = colorsOf(options)
  const times = frameTimes(duration, fps)
  const first = source(0)
  const background = options.background === false ? "#00000000" : cssColor(options.background ?? "background", colors)
  const header = {
    type: "header",
    format: "scene/0",
    width: Math.round(options.width ?? first.width),
    height: Math.round(options.height ?? first.height),
    fps,
    durationInFrames: times.length,
    background,
    fonts: [],
    audio: [],
    meta: options.meta ?? {},
  }
  const fontFamily = options.fontFamily ?? "Inter"
  const lines = [JSON.stringify(header)]
  times.forEach((time, index) => {
    lines.push(JSON.stringify({ type: "frame", index, root: frameToScene(source(time), { colors, fontFamily }) }))
  })
  lines.push(JSON.stringify({ type: "end", frames: times.length }))
  return lines
}
