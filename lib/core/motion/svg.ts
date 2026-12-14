/**
 * A frame as a small SVG tree: React renders the tree on screen, `nodesToSvg` writes it as a string for files
 * and tests. Both come from the same nodes, so the screen and an exported frame show the same picture. Numbers
 * are rounded to 1/100 px, so the same frame always gives the same string.
 */
import { cssColor, type ColorResolver } from "@/lib/core/motion/color"
import type { Frame, Mark, PathMark, TextMark } from "@/lib/core/motion/frame"

export type SvgNode = { tag: string; attrs: Record<string, string | number>; children?: (SvgNode | string)[] }

export type SvgOptions = {
  /** How tokens become colours: default `var(--token)`, which follows the theme of the page. */
  colors?: ColorResolver
  /** A background rectangle in this colour (default none). */
  background?: string
  /** Font family of every text (default the system UI font). */
  fontFamily?: string
  /** Accessible name of the picture. */
  title?: string
}

export const defaultFontFamily = "ui-sans-serif, system-ui, -apple-system, Segoe UI, Helvetica, Arial, sans-serif"

/** Rounded to 1/100: stable strings, small files. */
export const round2 = (value: number) => {
  const rounded = Math.round(value * 100) / 100
  return Object.is(rounded, -0) ? 0 : rounded
}

/** The first `share` of a polyline by length, so a line draws in without dash tricks. */
export function truncatePolyline(points: readonly [number, number][], share: number): [number, number][] {
  if (share >= 1 || points.length < 2) return points.map((point) => [point[0], point[1]])
  if (share <= 0) return [[points[0][0], points[0][1]]]
  const lengths = points.slice(1).map((point, index) => Math.hypot(point[0] - points[index][0], point[1] - points[index][1]))
  let left = lengths.reduce((sum, length) => sum + length, 0) * share
  const out: [number, number][] = [[points[0][0], points[0][1]]]
  for (let index = 0; index < lengths.length; index++) {
    const [x0, y0] = points[index]
    const [x1, y1] = points[index + 1]
    if (left >= lengths[index]) {
      out.push([x1, y1])
      left -= lengths[index]
      continue
    }
    const k = lengths[index] ? left / lengths[index] : 0
    out.push([x0 + (x1 - x0) * k, y0 + (y1 - y0) * k])
    break
  }
  return out
}

/** SVG path data of a polyline. */
export const pathData = (points: readonly [number, number][]) =>
  points.map((point, index) => `${index ? "L" : "M"}${round2(point[0])} ${round2(point[1])}`).join("")

/**
 * The baseline of a text mark: "middle" moves down by 0.35 em. Computed here instead of `dominant-baseline`, so
 * every renderer (browser, file, video) puts the text in the same place.
 */
export const textBaseline = (mark: TextMark) => (mark.baseline === "middle" ? mark.y + mark.size * 0.35 : mark.y)

const visible = (mark: Mark) => (mark.opacity ?? 1) > 0.001

function markNode(mark: Mark, colors: ColorResolver): SvgNode | undefined {
  if (!visible(mark)) return undefined
  const color = (value: string) => cssColor(value, colors)
  const opacity = mark.opacity ?? 1
  const common: Record<string, string | number> = { "data-key": mark.key }
  if (opacity < 0.999) common.opacity = round2(opacity)

  switch (mark.kind) {
    case "rect": {
      if (mark.width <= 0.01 || mark.height <= 0.01) return undefined
      const radius = Math.min(mark.radius ?? 0, mark.width / 2, mark.height / 2)
      const attrs: Record<string, string | number> = {
        x: round2(mark.x),
        y: round2(mark.y),
        width: round2(mark.width),
        height: round2(mark.height),
        fill: color(mark.fill),
        ...common,
      }
      if (radius > 0.01) attrs.rx = round2(radius)
      if (mark.stroke && (mark.strokeWidth ?? 1) > 0) {
        attrs.stroke = color(mark.stroke)
        attrs["stroke-width"] = round2(mark.strokeWidth ?? 1)
      }
      return { tag: "rect", attrs }
    }
    case "circle": {
      if (mark.r <= 0.01) return undefined
      const attrs: Record<string, string | number> = {
        cx: round2(mark.cx),
        cy: round2(mark.cy),
        r: round2(mark.r),
        fill: color(mark.fill),
        ...common,
      }
      if (mark.stroke && (mark.strokeWidth ?? 1) > 0) {
        attrs.stroke = color(mark.stroke)
        attrs["stroke-width"] = round2(mark.strokeWidth ?? 1)
      }
      return { tag: "circle", attrs }
    }
    case "path": {
      const points = drawnPoints(mark)
      if (points.length < 2) return undefined
      const attrs: Record<string, string | number> = {
        d: pathData(points),
        fill: "none",
        stroke: color(mark.stroke),
        "stroke-width": round2(mark.strokeWidth),
        "stroke-linejoin": "round",
        "stroke-linecap": "round",
        ...common,
      }
      if (mark.dash) attrs["stroke-dasharray"] = mark.dash
      return { tag: "path", attrs }
    }
    case "text": {
      if (!mark.text) return undefined
      const attrs: Record<string, string | number> = {
        x: round2(mark.x),
        y: round2(textBaseline(mark)),
        "font-size": round2(mark.size),
        fill: color(mark.fill),
        ...common,
      }
      if (mark.weight && mark.weight !== 400) attrs["font-weight"] = mark.weight
      if (mark.anchor && mark.anchor !== "start") attrs["text-anchor"] = mark.anchor
      if (mark.tabular) attrs.style = "font-variant-numeric:tabular-nums"
      if (mark.halo) {
        attrs.stroke = color(mark.halo)
        attrs["stroke-width"] = round2(Math.max(2, mark.size / 4))
        attrs["stroke-linejoin"] = "round"
        attrs["paint-order"] = "stroke"
      }
      return { tag: "text", attrs, children: [mark.text] }
    }
  }
}

/** The points of a path mark as drawn (its `drawn` share). */
export const drawnPoints = (mark: PathMark) => truncatePolyline(mark.points, mark.drawn ?? 1)

/** The nodes of a frame's marks, in drawing order; invisible marks are left out. */
export function frameToNodes(frame: Frame, options: SvgOptions = {}): SvgNode[] {
  const nodes: SvgNode[] = []
  for (const mark of frame.marks) {
    const node = markNode(mark, options.colors)
    if (node) nodes.push(node)
  }
  return nodes
}

/** A whole standalone SVG of a frame. */
export function frameToSvgNode(frame: Frame, options: SvgOptions = {}): SvgNode {
  const width = round2(frame.width)
  const height = round2(frame.height)
  const children: (SvgNode | string)[] = []
  if (options.title) children.push({ tag: "title", attrs: {}, children: [options.title] })
  if (options.background) {
    children.push({ tag: "rect", attrs: { width, height, fill: cssColor(options.background, options.colors) } })
  }
  children.push(...frameToNodes(frame, options))
  return {
    tag: "svg",
    attrs: {
      xmlns: "http://www.w3.org/2000/svg",
      width,
      height,
      viewBox: `0 0 ${width} ${height}`,
      "font-family": options.fontFamily ?? defaultFontFamily,
    },
    children,
  }
}

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

/** Nodes as SVG markup. */
export function nodesToSvg(node: SvgNode | string): string {
  if (typeof node === "string") return escape(node)
  const attrs = Object.entries(node.attrs)
    .map(([name, value]) => ` ${name}="${escape(String(value))}"`)
    .join("")
  const children = node.children?.map(nodesToSvg).join("") ?? ""
  return children ? `<${node.tag}${attrs}>${children}</${node.tag}>` : `<${node.tag}${attrs}/>`
}

/** A frame as a standalone SVG string. */
export const frameToSvg = (frame: Frame, options: SvgOptions = {}) => nodesToSvg(frameToSvgNode(frame, options))
