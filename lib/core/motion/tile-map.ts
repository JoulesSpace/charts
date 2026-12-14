/**
 * A choropleth over time on a tile grid map: every region is one square at a fixed grid position, coloured by its
 * value, one frame per step. A tile grid needs no map geometry, gives small regions the same room as big ones
 * and morphs cleanly; colours fade between steps, a note names what happened.
 */
import type { AnnotationPlace } from "@/lib/core/motion/annotations"
import { mix, type MarkColor } from "@/lib/core/motion/color"
import type { Frame, Mark } from "@/lib/core/motion/frame"
import { defaultNumberFormat, labelsAreNumbers, textWidth } from "@/lib/core/motion/scale"

export type Tile = {
  key: string
  /** Short text on the tile (default the key). */
  label?: string
  col: number
  row: number
}

export type TileStep = {
  label: string
  /** Value per tile key; missing or null draws the tile as "no value". */
  values: Record<string, number | null | undefined>
  /** What happened at this step, shown under the time label: "2004: ten countries join". */
  note?: string
}

export type TileMapOptions = {
  width: number
  height: number
  /** Value range of the colour scale; default the smallest and largest value of all steps. */
  min?: number
  max?: number
  format?: (value: number) => string
  /** The colour of the largest value (default `chart-1`); smaller values mix it with the muted colour. */
  color?: MarkColor
  fontSize?: number
  radius?: number
  /** Legend texts: what the scale measures and what an empty tile means. */
  legend?: { title?: string; empty?: string }
}

/** Words of `text` on at most `max` lines of `width`; the last line ends with an ellipsis when the text is longer. */
export function wrapLines(text: string, size: number, width: number, max: number): string[] {
  const lines: string[] = []
  let line = ""
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word
    if (!line || textWidth(next, size) <= width) line = next
    else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  const kept = lines.slice(0, max)
  const fit = (l: string, more: boolean) => {
    if (!more && textWidth(l, size) <= width) return l
    let cut = l
    while (cut.length > 1 && textWidth(`${cut}…`, size) > width) cut = cut.slice(0, -1)
    return `${cut.trimEnd()}…`
  }
  return kept.map((l, i) => fit(l, i === kept.length - 1 && lines.length > max))
}

/** The fill of a value: 20 % of the colour at the minimum up to 100 % at the maximum. */
export const tileFill = (share: number, color: MarkColor = "chart-1") => mix(color, 0.2 + 0.8 * Math.max(0, Math.min(1, share)), "muted")

export function tileMapFrames(tiles: readonly Tile[], steps: readonly TileStep[], options: TileMapOptions): Frame[] {
  const { width, height } = options
  const format = options.format ?? defaultNumberFormat
  const fontSize = options.fontSize ?? 12
  const color = options.color ?? "chart-1"
  const values = steps.flatMap((step) => Object.values(step.values).filter((value): value is number => Number.isFinite(value)))
  const min = options.min ?? (values.length ? Math.min(...values) : 0)
  const max = options.max ?? (values.length ? Math.max(...values) : 1)
  const share = (value: number) => (max > min ? (value - min) / (max - min) : 1)

  const timeSize = Math.max(20, Math.min(height * 0.12, width * 0.11, 96))
  // a note that is wider than the chart wraps onto a second line (and is cut after it), never past the edge
  const noteSize = fontSize * 1.1
  const notes = new Map(steps.filter((step) => step.note).map((step) => [step.note!, wrapLines(step.note!, noteSize, width, 2)]))
  const noteLines = Math.max(1, ...[...notes.values()].map((lines) => lines.length))
  const headerHeight = timeSize * 1.05 + fontSize * 1.8 + (noteLines - 1) * noteSize * 1.25

  // the legend: title, min, five swatches, max, then the empty tile; the empty tile wraps when it does not fit
  const legendSize = fontSize * 0.92
  const swatch = Math.min(fontSize * 1.4, width / 14)
  const legendItems: Mark[] = []
  let x = 0
  if (options.legend?.title) {
    legendItems.push({ kind: "text", key: "legend:title", x, y: swatch / 2, baseline: "middle", text: options.legend.title, size: legendSize, fill: "muted-foreground" })
    x += textWidth(options.legend.title, legendSize) + 8
  }
  legendItems.push({ kind: "text", key: "legend:min", x, y: swatch / 2, baseline: "middle", text: format(min), size: legendSize, fill: "muted-foreground", tabular: true })
  x += textWidth(format(min), legendSize) + 6
  for (let index = 0; index < 5; index++) {
    legendItems.push({ kind: "rect", key: `legend:${index}`, x: x + index * swatch, y: 0, width: swatch - 2, height: swatch, radius: 2, fill: tileFill(index / 4, color) })
  }
  x += 5 * swatch + 4
  legendItems.push({ kind: "text", key: "legend:max", x, y: swatch / 2, baseline: "middle", text: format(max), size: legendSize, fill: "muted-foreground", tabular: true })
  x += textWidth(format(max), legendSize) + 16
  let legendRows = 1
  if (options.legend?.empty) {
    const emptyWidth = swatch + 4 + textWidth(options.legend.empty, legendSize)
    let ex = x
    let ey = 0
    if (ex + emptyWidth > width) {
      ex = 0
      ey = swatch + 6
      legendRows = 2
    }
    legendItems.push(
      { kind: "rect", key: "legend:empty", x: ex, y: ey, width: swatch - 2, height: swatch, radius: 2, fill: "background", stroke: "border", strokeWidth: 1 },
      { kind: "text", key: "legend:empty-text", x: ex + swatch + 4, y: ey + swatch / 2, baseline: "middle", text: options.legend.empty, size: legendSize, fill: "muted-foreground" }
    )
  }
  const legendHeight = legendRows * (swatch + 6) + fontSize * 0.6
  const legendTop = height - legendHeight + fontSize * 0.6
  const legend: Mark[] = legendItems.map((mark) => (mark.kind === "rect" ? { ...mark, y: mark.y + legendTop } : mark.kind === "text" ? { ...mark, y: mark.y + legendTop } : mark))

  const columns = Math.max(1, ...tiles.map((tile) => tile.col + 1))
  const rows = Math.max(1, ...tiles.map((tile) => tile.row + 1))
  const gridTop = headerHeight
  const gridHeight = Math.max(10, height - headerHeight - legendHeight - fontSize * 0.4)
  const cell = Math.min(width / columns, gridHeight / rows)
  const gridLeft = (width - cell * columns) / 2
  const size = cell * 0.9
  const radius = Math.min(options.radius ?? 4, size / 4)
  const labelSize = Math.max(7, Math.min(fontSize, size * 0.34))
  const numeric = labelsAreNumbers(steps.map((step) => step.label))

  return steps.map((step) => {
    const marks: Mark[] = [
      {
        kind: "text",
        key: "time",
        x: 0,
        y: timeSize * 0.85,
        text: step.label,
        value: numeric ? Number(step.label) : undefined,
        format: numeric ? (value: number) => String(Math.round(value)) : undefined,
        size: timeSize,
        weight: 700,
        fill: "foreground",
        tabular: true,
      },
    ]
    if (step.note) {
      notes.get(step.note)!.forEach((line, index) => {
        const key = index ? `note:${step.note}:${index}` : `note:${step.note}`
        marks.push({ kind: "text", key, x: 0, y: timeSize * 1.05 + fontSize * 0.9 + index * noteSize * 1.25, text: line, size: noteSize, weight: 600, fill: color })
      })
    }
    for (const tile of tiles) {
      const value = step.values[tile.key]
      const has = Number.isFinite(value)
      const s = has ? share(value as number) : 0
      const left = gridLeft + tile.col * cell + (cell - size) / 2
      const top = gridTop + tile.row * cell + (cell - size) / 2
      marks.push(
        {
          kind: "rect",
          key: `tile:${tile.key}`,
          x: left,
          y: top,
          width: size,
          height: size,
          radius,
          fill: has ? tileFill(s, color) : "background",
          stroke: "border",
          strokeWidth: has ? 0 : 1,
        },
        {
          kind: "text",
          key: `tile-label:${tile.key}`,
          x: left + size / 2,
          y: top + size / 2,
          baseline: "middle",
          anchor: "middle",
          text: tile.label ?? tile.key,
          size: labelSize,
          weight: 600,
          fill: has && s > 0.45 ? "background" : has ? "foreground" : "muted-foreground",
        }
      )
    }
    return { width, height, marks: [...marks, ...legend] }
  })
}

/**
 * Where a map over time puts its annotations: notes at the top right, beside the big time label; labels with a
 * `target` (a tile key) above that tile, with a ring around it.
 */
export function tileMapAnnotationPlace(options: Pick<TileMapOptions, "width" | "height" | "fontSize">): AnnotationPlace {
  const fontSize = options.fontSize ?? 12
  return {
    width: options.width,
    height: options.height,
    fontSize,
    note: { x: options.width, y: fontSize * 1.1, anchor: "end", width: options.width * 0.45 },
  }
}
