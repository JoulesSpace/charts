/**
 * Export a chart as a picture (PNG, SVG) or its data as CSV, download it or copy it to the clipboard.
 *
 * The picture is composed as one SVG: background, title, subtitle, legend, the chart itself with every colour
 * resolved, note, source and an optional credit. Colours are read when you export, so the picture shows the theme
 * on screen, or light or dark when you ask for it. Sizes: "auto" (the chart as on screen) or a fixed shape for
 * slides and social posts ("1:1", "4:5", "9:16", "16:9"). Works on any element that holds a Recharts chart.
 */

export type ChartExportSize = "auto" | "1:1" | "4:5" | "9:16" | "16:9"
export type ChartExportTheme = "auto" | "light" | "dark"
export type ChartExportFormat = "png" | "svg"

export type ChartExportText = {
  title?: string
  subtitle?: string
  note?: string
  source?: string
}

export type ChartExportOptions = {
  /** The shape of the picture. "auto" keeps the size of the chart on screen. Default "auto". */
  size?: ChartExportSize
  /** "auto" exports the theme on screen, "light" or "dark" that theme whatever the page shows. Default "auto". */
  theme?: ChartExportTheme
  /** A small credit in the corner: `true` for the default text, or your own text. Default off. */
  credit?: boolean | string
  /** Pixels per layout pixel of a PNG. Default 2 for "auto"; fixed sizes come out at 1080 px on the short side. */
  pixelRatio?: number
  /** Text around the chart. By default it is read from the chart's frame (`data-slot="chart-title"` and so on). */
  text?: ChartExportText
  /** The file name without extension. Default: the title in lower case with dashes, else "chart". */
  fileName?: string
}

export type ChartPicture = {
  /** The complete SVG document. */
  svg: string
  /** Size in layout pixels. */
  width: number
  height: number
  /** Pixels per layout pixel for a PNG. */
  pixelRatio: number
}

/** The text of the credit when `credit` is `true`. */
export const defaultCredit = "Made with joulesspace.github.io/charts"

/** Layout size in CSS pixels and the pixel ratio that gives 1080 px on the short side. */
export const exportSizes: Record<Exclude<ChartExportSize, "auto">, { width: number; height: number; pixelRatio: number }> = {
  "1:1": { width: 600, height: 600, pixelRatio: 1.8 },
  "4:5": { width: 600, height: 750, pixelRatio: 1.8 },
  "9:16": { width: 540, height: 960, pixelRatio: 2 },
  "16:9": { width: 960, height: 540, pixelRatio: 2 },
}

const SVG_NS = "http://www.w3.org/2000/svg"

/** Style properties copied from the screen into the exported SVG. */
const styleProps = [
  "fill",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-dasharray",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-opacity",
  "opacity",
  "font-size",
  "font-family",
  "font-weight",
  "text-anchor",
  "dominant-baseline",
  "visibility",
]

/** Parts of a chart that only make sense while the pointer is on it. */
const transientParts = ".recharts-tooltip-cursor, .recharts-active-dot, .recharts-tooltip-wrapper"

// ---------------------------------------------------------------------------------------------------------------
// colours and theme

let colorCanvas: CanvasRenderingContext2D | null = null
const colorCache = new Map<string, string>()

/**
 * Any CSS colour as `rgb()` or `rgba()`, so the SVG reads the same in every program (oklch and color-mix are not
 * understood everywhere). Uses a 1 px canvas.
 */
export function toRgb(color: string): string {
  const value = color.trim()
  if (!value || value === "none" || value === "transparent" || value.startsWith("url(")) return value
  if (/^rgba?\(/.test(value) || /^#[0-9a-f]{3,8}$/i.test(value)) return value
  const cached = colorCache.get(value)
  if (cached) return cached

  colorCanvas ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  if (!colorCanvas) return value
  colorCanvas.clearRect(0, 0, 1, 1)
  colorCanvas.fillStyle = "#000"
  colorCanvas.fillStyle = value
  colorCanvas.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = colorCanvas.getImageData(0, 0, 1, 1).data
  const rgb = a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${Math.round((a / 255) * 1000) / 1000})`
  colorCache.set(value, rgb)
  return rgb
}

/**
 * The custom properties of the page's stylesheets for one theme: the rules for `:root` (and `html`, `:host`) for
 * light, plus the rules for `.dark` for dark. Stylesheets from other origins cannot be read and are skipped.
 */
export function themeTokens(theme: "light" | "dark"): Record<string, string> {
  const light: Record<string, string> = {}
  const dark: Record<string, string> = {}

  const visit = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSStyleRule) {
        const selectors = rule.selectorText.split(",").map((selector) => selector.trim())
        const isRoot = selectors.some((selector) => selector === ":root" || selector === "html" || selector === ":host")
        const isDark = selectors.some((selector) => /^(:root|html)?\.dark$/.test(selector))
        if (!isRoot && !isDark) continue
        const into = isDark ? dark : light
        for (let index = 0; index < rule.style.length; index++) {
          const name = rule.style[index]
          if (name.startsWith("--")) into[name] = rule.style.getPropertyValue(name).trim()
        }
      } else if ("cssRules" in rule) {
        // layers and supports blocks; media blocks only when they apply
        if (rule instanceof CSSMediaRule && !matchMedia(rule.conditionText).matches) continue
        visit((rule as CSSGroupingRule).cssRules)
      }
    }
  }

  for (const sheet of Array.from(document.styleSheets)) {
    try {
      visit(sheet.cssRules)
    } catch {
      // a stylesheet from another origin
    }
  }
  return theme === "dark" ? { ...light, ...dark } : light
}

/** "dark" when the page around `element` is dark: by the `.dark` class, else by the background's lightness. */
function themeOnScreen(element: Element): "light" | "dark" {
  if (element.closest(".dark")) return "dark"
  const match = /rgba?\((\d+), (\d+), (\d+)/.exec(toRgb(resolveColor(element, "var(--background, Canvas)")))
  if (!match) return "light"
  const [r, g, b] = match.slice(1).map((channel) => Number(channel) / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.4 ? "dark" : "light"
}

/** A CSS colour expression (for example `var(--card)`) as the browser resolves it inside `element`. */
function resolveColor(element: Element, expression: string) {
  const probe = document.createElement("span")
  probe.style.display = "none"
  probe.style.color = expression
  element.appendChild(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color
}

/**
 * Runs `task` while `element` shows `theme`, then puts everything back. The page's root switches its `light` /
 * `dark` class (the way shadcn and next-themes set the theme), and the theme's custom properties are set on the
 * element, for pages that switch the theme some other way. Synchronous: the browser paints nothing in between, so
 * nothing flickers on screen.
 */
export function withTheme<T>(element: HTMLElement, theme: ChartExportTheme, task: () => T): T {
  if (theme === "auto" || themeOnScreen(element) === theme) return task()

  // colour transitions would report the old theme's colours for a moment: switch them off while the theme flips
  const still = document.createElement("style")
  still.textContent = "*,*::before,*::after{transition:none!important;animation-play-state:paused!important}"
  document.head.appendChild(still)

  const root = document.documentElement
  const rootClass = root.className
  const rootScheme = root.style.colorScheme
  root.classList.remove("light", "dark")
  root.classList.add(theme)
  root.style.colorScheme = theme

  const tokens = themeTokens(theme)
  const before = new Map<string, string>()
  for (const [name, value] of Object.entries(tokens)) {
    before.set(name, element.style.getPropertyValue(name))
    element.style.setProperty(name, value)
  }

  try {
    return task()
  } finally {
    for (const [name, value] of before) {
      if (value) element.style.setProperty(name, value)
      else element.style.removeProperty(name)
    }
    root.className = rootClass
    root.style.colorScheme = rootScheme
    // style once more without transitions, so the way back does not animate either
    void getComputedStyle(document.body).color
    setTimeout(() => still.remove(), 1)
  }
}

// ---------------------------------------------------------------------------------------------------------------
// reading the chart

/** The text of a chart's frame or card: the elements with `data-slot="chart-title"`, "chart-subtitle" and so on. */
export function chartText(root: Element): ChartExportText {
  const read = (slot: string) => {
    const element = root.querySelector(`[data-slot="${slot}"]`)
    const text = element?.textContent?.replace(/\s+/g, " ").trim()
    return text || undefined
  }
  return { title: read("chart-title"), subtitle: read("chart-subtitle"), note: read("chart-note"), source: read("chart-source") }
}

/** The drawing of the chart: the largest SVG inside the shadcn chart container. */
export function chartSvg(root: Element): SVGSVGElement | null {
  // charts drawn without Recharts mark their drawing with `data-chart-surface`
  const svgs = Array.from(root.querySelectorAll<SVGSVGElement>('[data-slot="chart"] svg.recharts-surface, svg.recharts-surface, svg[data-chart-surface]'))
  let best: SVGSVGElement | null = null
  let area = 0
  for (const svg of svgs) {
    const box = svg.getBoundingClientRect()
    if (box.width * box.height > area) {
      area = box.width * box.height
      best = svg
    }
  }
  return best
}

/** A legend entry: a colour swatch, or an icon (the pictogram's "1 icon = 1 million people") as inlined SVG. */
type LegendItem = { label: string; color: string; icon?: string }

/** The legend entries the chart shows as HTML next to its drawing (shadcn's legend is not part of the SVG). */
function chartLegend(root: Element): LegendItem[] {
  const wrapper = root.querySelector(".recharts-legend-wrapper") ?? root.querySelector('[data-slot="chart-legend"]')
  if (!wrapper) return []
  const items: LegendItem[] = []
  // the legend list of the charts: one entry per item, with a swatch or an icon in front of its label
  const entries = Array.from(wrapper.querySelectorAll<HTMLElement>('[data-slot="chart-legend"] > li'))
  if (entries.length) {
    for (const entry of entries) {
      const label = entry.textContent?.trim()
      if (!label) continue
      const icon = entry.querySelector<SVGSVGElement>(":scope > svg")
      if (icon) {
        items.push({ label, color: toRgb(getComputedStyle(icon).color), icon: inlineIcon(icon) })
        continue
      }
      const swatch = Array.from(entry.querySelectorAll<HTMLElement>("*")).find(isSwatch)
      if (swatch) items.push({ label, color: toRgb(getComputedStyle(swatch).backgroundColor) })
    }
    return items
  }
  // any other legend: an entry is the parent of a small coloured swatch; its text is the label
  for (const swatch of Array.from(wrapper.querySelectorAll<HTMLElement>("*"))) {
    if (!isSwatch(swatch)) continue
    const label = swatch.parentElement?.textContent?.trim()
    if (label) items.push({ label, color: toRgb(getComputedStyle(swatch).backgroundColor) })
  }
  return items
}

/** A small element filled with a colour: the swatch of a legend entry. */
function isSwatch(element: Element) {
  const background = getComputedStyle(element).backgroundColor
  const box = element.getBoundingClientRect()
  return Boolean(background) && background !== "rgba(0, 0, 0, 0)" && background !== "transparent" && box.width <= 20
}

/** A legend icon as an SVG fragment with its own view box and every colour written out, sized by the picture. */
function inlineIcon(icon: SVGSVGElement): string {
  const { markup } = inlineSvg(icon)
  const viewBox = icon.getAttribute("viewBox") ?? "0 0 24 24"
  // the icon's own drawing box, not the size it has on screen; colours come from the picture and the children
  return markup.replace(/^<svg\b[^>]*>/, (tag) =>
    tag.replace(/\s(?:fill|stroke|color|aria-hidden|focusable)="[^"]*"/g, "").replace(/viewBox="[^"]*"/, `viewBox="${viewBox}"`)
  )
}

/** The chart's SVG with every class replaced by the computed style, so it keeps its look outside the page. */
function inlineSvg(svg: SVGSVGElement): { markup: string; width: number; height: number } {
  const clone = svg.cloneNode(true) as SVGSVGElement
  const source = Array.from(svg.querySelectorAll("*"))
  const target = Array.from(clone.querySelectorAll("*"))

  source.forEach((element, index) => {
    const copy = target[index] as SVGElement
    const style = getComputedStyle(element)
    const declarations = styleProps
      .map((prop) => {
        let value = style.getPropertyValue(prop)
        if (!value) return null
        if (prop === "fill" || prop === "stroke") value = toRgb(value)
        if (prop === "font-family") value = `${value}, system-ui, sans-serif`
        return `${prop}:${value}`
      })
      .filter(Boolean)
    copy.removeAttribute("class")
    copy.removeAttribute("tabindex")
    copy.setAttribute("style", declarations.join(";"))
    // fills and strokes written as attributes may point to CSS variables
    for (const attribute of ["fill", "stroke", "stop-color"]) {
      const value = copy.getAttribute(attribute)
      if (value?.includes("var(")) copy.setAttribute(attribute, toRgb(resolveColor(element, value)))
    }
    if (element instanceof SVGStopElement) copy.setAttribute("stop-color", toRgb(style.getPropertyValue("stop-color")))
  })
  clone.querySelectorAll(transientParts).forEach((element) => element.remove())

  const { width, height } = svg.getBoundingClientRect()
  clone.removeAttribute("class")
  clone.removeAttribute("style")
  clone.removeAttribute("tabindex")
  clone.removeAttribute("role")
  // placed and sized by the picture around it
  for (const attribute of ["width", "height", "x", "y"]) clone.removeAttribute(attribute)
  clone.setAttribute("viewBox", `0 0 ${width} ${height}`)
  return { markup: new XMLSerializer().serializeToString(clone), width, height }
}

// ---------------------------------------------------------------------------------------------------------------
// composing the picture

let textCanvas: CanvasRenderingContext2D | null = null

/** `text` broken into lines that fit `width` in the given font. */
function wrap(text: string, font: string, width: number): string[] {
  textCanvas ??= document.createElement("canvas").getContext("2d")
  if (!textCanvas) return [text]
  textCanvas.font = font
  const lines: string[] = []
  let line = ""
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (line && textCanvas.measureText(next).width > width) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

function measure(text: string, font: string) {
  textCanvas ??= document.createElement("canvas").getContext("2d")
  if (!textCanvas) return text.length * 7
  textCanvas.font = font
  return textCanvas.measureText(text).width
}

const escapeXml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

type Block = { lines: string[]; size: number; weight: number; color: string; lineHeight: number }

/** The sizes of the layout for a picture `width` wide. */
function scaleFor(width: number) {
  const base = Math.max(0.75, Math.min(1.25, width / 640))
  return {
    pad: Math.round(24 * base),
    title: Math.round(20 * base),
    subtitle: Math.round(13 * base),
    small: Math.round(11 * base),
    gap: Math.round(12 * base),
  }
}

/**
 * Space the text takes above and below the chart in a picture `width` wide, so a chart can be drawn at exactly the
 * size that remains (used to render a chart for a fixed size before it is exported).
 */
export function chartArea(size: Exclude<ChartExportSize, "auto">, text: ChartExportText, options: { credit?: boolean | string; legend?: boolean } = {}) {
  const { width, height } = exportSizes[size]
  const layout = textLayout(width, text, options.credit, options.legend ? 1 : 0, "sans-serif")
  return { width: width - layout.pad * 2, height: Math.max(80, height - layout.top - layout.bottom) }
}

function textLayout(width: number, text: ChartExportText, credit: boolean | string | undefined, legendCount: number, family: string) {
  const s = scaleFor(width)
  const inner = width - s.pad * 2
  const font = (size: number, weight: number) => `${weight} ${size}px ${family}`
  const head: Block[] = []
  const foot: Block[] = []
  if (text.title) head.push({ lines: wrap(text.title, font(s.title, 600), inner), size: s.title, weight: 600, color: "fg", lineHeight: 1.25 })
  if (text.subtitle) head.push({ lines: wrap(text.subtitle, font(s.subtitle, 400), inner), size: s.subtitle, weight: 400, color: "muted", lineHeight: 1.4 })
  if (text.note) foot.push({ lines: wrap(text.note, font(s.small, 400), inner), size: s.small, weight: 400, color: "muted", lineHeight: 1.45 })
  if (text.source) foot.push({ lines: wrap(text.source, font(s.small, 400), inner), size: s.small, weight: 400, color: "muted", lineHeight: 1.45 })
  const creditText = credit === true ? defaultCredit : credit || ""

  const blockHeight = (blocks: Block[]) =>
    blocks.reduce((sum, block) => sum + block.lines.length * block.size * block.lineHeight, 0) + Math.max(0, blocks.length - 1) * 4
  const legendHeight = legendCount ? Math.round(s.small * 1.6) + s.gap : 0
  const top = s.pad + blockHeight(head) + (head.length ? s.gap : 0) + legendHeight
  const footHeight = blockHeight(foot) + (creditText ? s.small * 1.6 : 0)
  const bottom = s.pad + (footHeight ? footHeight + s.gap : 0)
  return { ...s, head, foot, creditText, top, bottom, legendHeight, font }
}

/**
 * The chart in `root` as one SVG picture, with its text, in the size and theme asked for. Reads the colours now, so
 * call it when the chart is drawn (not while it animates in).
 */
export function chartPicture(root: HTMLElement, options: ChartExportOptions = {}): ChartPicture {
  const { size = "auto", theme = "auto", credit = false } = options

  return withTheme(root, theme, () => {
    const svg = chartSvg(root)
    if (!svg) throw new Error("No chart to export: the element holds no drawn chart yet.")
    const text = { ...chartText(root), ...options.text }
    const chart = inlineSvg(svg)
    const legend = chartLegend(root)
    const family = `${getComputedStyle(root).fontFamily || "sans-serif"}, system-ui, sans-serif`

    const fixed = size === "auto" ? null : exportSizes[size]
    const width = fixed?.width ?? Math.round(chart.width + scaleFor(chart.width).pad * 2)
    const layout = textLayout(width, text, credit, legend.length, family)
    const height = fixed?.height ?? Math.round(layout.top + chart.height + layout.bottom)
    const pixelRatio = options.pixelRatio ?? fixed?.pixelRatio ?? 2

    const background = toRgb(resolveColor(root, "var(--card, var(--background, Canvas))"))
    const foreground = toRgb(resolveColor(root, "var(--card-foreground, var(--foreground, CanvasText))"))
    const muted = toRgb(resolveColor(root, "var(--muted-foreground, GrayText)"))
    const colorOf = (name: string) => (name === "fg" ? foreground : muted)

    const parts: string[] = [`<rect width="100%" height="100%" fill="${background}"/>`]
    const textAt = (block: Block, y: number) => {
      for (const line of block.lines) {
        y += block.size * block.lineHeight
        parts.push(
          `<text x="${layout.pad}" y="${(y - block.size * (block.lineHeight - 1) * 0.5 - block.size * 0.18).toFixed(1)}" font-family="${escapeXml(family)}" font-size="${block.size}" font-weight="${block.weight}" fill="${colorOf(block.color)}">${escapeXml(line)}</text>`
        )
      }
      return y + 4
    }

    let y = layout.pad
    for (const block of layout.head) y = textAt(block, y)

    // the legend as a row of swatches, left aligned like the title
    if (legend.length) {
      y = layout.top - layout.legendHeight
      let x = layout.pad
      const swatch = Math.round(layout.small * 0.8)
      const font = layout.font(layout.small, 400)
      for (const item of legend) {
        const top = (y + (layout.small * 1.6 - swatch) / 2).toFixed(1)
        if (item.icon) {
          // an icon of the key: a little larger than a swatch, so its shape reads
          const size = Math.round(layout.small * 1.1)
          const iconTop = (y + (layout.small * 1.6 - size) / 2).toFixed(1)
          parts.push(item.icon.replace(/^<svg\b/, `<svg x="${x}" y="${iconTop}" width="${size}" height="${size}" fill="${item.color}"`))
          x += size + 6
        } else {
          parts.push(`<rect x="${x}" y="${top}" width="${swatch}" height="${swatch}" rx="2" fill="${item.color}"/>`)
          x += swatch + 6
        }
        parts.push(
          `<text x="${x}" y="${(y + layout.small * 1.15).toFixed(1)}" font-family="${escapeXml(family)}" font-size="${layout.small}" fill="${foreground}">${escapeXml(item.label)}</text>`
        )
        x += measure(item.label, font) + 16
      }
    }

    // the chart, scaled to fit the space that is left and centred in it
    const areaWidth = width - layout.pad * 2
    const areaHeight = Math.max(1, height - layout.top - layout.bottom)
    parts.push(
      chart.markup.replace(
        /^<svg\b/,
        `<svg x="${layout.pad}" y="${layout.top.toFixed(1)}" width="${areaWidth}" height="${areaHeight.toFixed(1)}" preserveAspectRatio="xMidYMid meet"`
      )
    )

    y = height - layout.bottom + layout.gap
    for (const block of layout.foot) y = textAt(block, y)
    if (layout.creditText) {
      parts.push(
        `<text x="${width - layout.pad}" y="${(height - layout.pad).toFixed(1)}" text-anchor="end" font-family="${escapeXml(family)}" font-size="${layout.small}" fill="${muted}" opacity="0.8">${escapeXml(layout.creditText)}</text>`
      )
    }

    const svgText = `<svg xmlns="${SVG_NS}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${
      text.title ? `<title>${escapeXml(text.title)}</title>` : ""
    }${parts.join("")}</svg>`
    return { svg: svgText, width, height, pixelRatio }
  })
}

/** A picture as a PNG file, `width * pixelRatio` pixels wide. */
export async function pictureToPng(picture: ChartPicture): Promise<Blob> {
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(picture.svg)}`
  await image.decode()
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(picture.width * picture.pixelRatio)
  canvas.height = Math.round(picture.height * picture.pixelRatio)
  const context = canvas.getContext("2d")
  if (!context) throw new Error("This browser cannot draw a PNG.")
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The PNG could not be made."))), "image/png")
  )
}

// ---------------------------------------------------------------------------------------------------------------
// files and clipboard

/** A file name from a title: "Sign-ups doubled in April" becomes "sign-ups-doubled-in-april". */
export function fileNameFor(title: string | undefined, fallback = "chart") {
  const name = (title ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return name.slice(0, 60).replace(/-+$/, "") || fallback
}

/** Saves `blob` as a file through the browser's download. */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Saves a picture as a PNG or SVG file. `fileName` without extension. */
export async function downloadPicture(picture: ChartPicture, format: ChartExportFormat, fileName: string) {
  if (format === "svg") {
    downloadBlob(new Blob([picture.svg], { type: "image/svg+xml" }), `${fileName}.svg`)
  } else {
    downloadBlob(await pictureToPng(picture), `${fileName}.png`)
  }
}

/**
 * Copies a picture to the clipboard as PNG. Where the browser cannot copy pictures, the SVG markup is copied as
 * text. Pass the picture as a promise when it is still being made: it is handed to the clipboard at once, so the
 * click still counts as permission (Safari). Returns what was copied.
 */
export async function copyPicture(picture: ChartPicture | Promise<ChartPicture>): Promise<"image" | "svg"> {
  const pending = Promise.resolve(picture)
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": pending.then(pictureToPng) })])
      return "image"
    } catch {
      // fall through to text
    }
  }
  await navigator.clipboard.writeText((await pending).svg)
  return "svg"
}

/** The file name for an export: from the title, with the size when it is fixed ("sign-ups-9x16"). */
export function exportFileName(options: ChartExportOptions, title?: string) {
  const name = options.fileName ?? fileNameFor(options.text?.title ?? title)
  return options.size && options.size !== "auto" ? `${name}-${options.size.replace(":", "x")}` : name
}

/** Downloads the chart in `root` as PNG or SVG. */
export async function downloadChart(root: HTMLElement, format: ChartExportFormat, options: ChartExportOptions = {}) {
  await downloadPicture(chartPicture(root, options), format, exportFileName(options, chartText(root).title))
}

/** Copies the chart in `root` to the clipboard as a PNG picture (see `copyPicture`). */
export function copyChart(root: HTMLElement, options: ChartExportOptions = {}) {
  return copyPicture(chartPicture(root, options))
}

export type CsvColumn = { key: string; label?: string }

/**
 * Rows as CSV (RFC 4180: comma separated, quotes where needed, CRLF line ends). `columns` picks and names the
 * columns; by default every key of the rows, in the order they first appear.
 */
export function toCsv(rows: readonly object[], columns?: readonly CsvColumn[]) {
  const list =
    columns ??
    Array.from(new Set(rows.flatMap((row) => Object.keys(row)))).map((key) => ({ key, label: key }))
  const cell = (value: unknown) => {
    if (value === null || value === undefined) return ""
    const text = Array.isArray(value) ? value.join(" ") : value instanceof Date ? value.toISOString() : String(value)
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const lines = [list.map((column) => cell(column.label ?? column.key)).join(",")]
  for (const row of rows) lines.push(list.map((column) => cell((row as Record<string, unknown>)[column.key])).join(","))
  return lines.join("\r\n")
}

/** Downloads rows as a CSV file (with a byte order mark, so spreadsheet programs read accents right). */
export function downloadCsv(rows: readonly object[], fileName = "chart", columns?: readonly CsvColumn[]) {
  downloadBlob(new Blob(["﻿", toCsv(rows, columns)], { type: "text/csv;charset=utf-8" }), `${fileName}.csv`)
}

/** Copies rows to the clipboard as CSV text. */
export async function copyCsv(rows: readonly object[], columns?: readonly CsvColumn[]) {
  await navigator.clipboard.writeText(toCsv(rows, columns))
}
