/**
 * Colours of animated marks. A mark's colour is a theme token ("chart-1", "muted-foreground"), a CSS colour, or
 * a mix of two made while morphing, written `mix(<a> <percent of a>%, <b>)`. On screen a token becomes
 * `var(--chart-1)` and a mix `color-mix(in oklab, ...)`, so marks follow the theme. For files (SVG frames, scenes)
 * tokens resolve to plain colours and mixes are computed here, in oklab like the browser does.
 */
import { clamp01 } from "@/lib/core/motion/ease"

export type MarkColor = string

/** A colour per token for files outside the page; the light and dark values of the default theme. */
export type TokenColors = Record<string, string>

export const lightTokenColors: TokenColors = {
  background: "#ffffff",
  foreground: "#0a0a0a",
  card: "#ffffff",
  muted: "#f5f5f5",
  "muted-foreground": "#737373",
  border: "#e5e5e5",
  "chart-1": "#2a78d6",
  "chart-2": "#eb6834",
  "chart-3": "#1baf7a",
  "chart-4": "#eda100",
  "chart-5": "#e87ba4",
}

export const darkTokenColors: TokenColors = {
  background: "#0a0a0a",
  foreground: "#fafafa",
  card: "#171717",
  muted: "#262626",
  "muted-foreground": "#a1a1a1",
  border: "#2e2e2e",
  "chart-1": "#3987e5",
  "chart-2": "#d95926",
  "chart-3": "#199e70",
  "chart-4": "#c98500",
  "chart-5": "#d55181",
}

/** Splits `mix(a p%, b)` into its parts; nested mixes stay whole. */
export function parseMix(color: MarkColor): { a: MarkColor; share: number; b: MarkColor } | undefined {
  if (!color.startsWith("mix(") || !color.endsWith(")")) return undefined
  const inner = color.slice(4, -1)
  let depth = 0
  for (let index = 0; index < inner.length; index++) {
    const char = inner[index]
    if (char === "(") depth++
    else if (char === ")") depth--
    else if (char === "," && depth === 0) {
      const left = inner.slice(0, index).trim()
      const b = inner.slice(index + 1).trim()
      const match = /^(.*)\s([\d.]+)%$/.exec(left)
      if (!match) return undefined
      return { a: match[1], share: Number(match[2]) / 100, b }
    }
  }
  return undefined
}

const tenth = (value: number) => Math.round(value * 1000) / 10

/** `share` of `a` mixed with the rest of `b`, as a mark colour. */
export const mix = (a: MarkColor, share: number, b: MarkColor): MarkColor => {
  const s = clamp01(share)
  if (a === b || s >= 1) return a
  if (s <= 0) return b
  return `mix(${a} ${tenth(s)}%, ${b})`
}

/**
 * The colour between `from` and `to` at t (0..1). Two mixes of the same pair interpolate their share, so a tile
 * fading from 30 % to 80 % of a colour stays one simple mix.
 */
export function mixColor(from: MarkColor, to: MarkColor, t: number): MarkColor {
  const k = clamp01(t)
  if (from === to || k >= 1) return to
  if (k <= 0) return from
  const pair = parseMix(from) ?? parseMix(to)
  if (pair) {
    // a plain colour that is one end of the other mix counts as that mix at 100 % or 0 %
    const shareOf = (color: MarkColor) => {
      const parts = parseMix(color)
      if (parts) return parts.a === pair.a && parts.b === pair.b ? parts.share : undefined
      return color === pair.a ? 1 : color === pair.b ? 0 : undefined
    }
    const a = shareOf(from)
    const b = shareOf(to)
    if (a !== undefined && b !== undefined) return mix(pair.a, a + (b - a) * k, pair.b)
  }
  return mix(from, 1 - k, to)
}

// ---- plain colours -------------------------------------------------------------------------------------------------

type Rgba = [number, number, number, number]

const hex2 = (value: number) =>
  Math.round(Math.max(0, Math.min(1, value)) * 255)
    .toString(16)
    .padStart(2, "0")

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

function rgbToOklab([r, g, b]: Rgba): [number, number, number] {
  const lr = toLinear(r)
  const lg = toLinear(g)
  const lb = toLinear(b)
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

function oklabToRgb(L: number, A: number, B: number): [number, number, number] {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  return [
    toGamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    toGamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    toGamma(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ]
}

const number = (text: string, percentScale = 1) =>
  text.endsWith("%") ? (Number(text.slice(0, -1)) / 100) * percentScale : Number(text)

/** Reads `#rgb`, `#rrggbb(aa)`, `rgb()`, `oklch()` and `oklab()` into sRGB 0..1 and alpha; else undefined. */
export function parseColor(color: string): Rgba | undefined {
  const text = color.trim().toLowerCase()
  const hex = /^#([0-9a-f]{3,8})$/.exec(text)
  if (hex) {
    const digits = hex[1]
    const full = digits.length <= 4 ? [...digits].map((d) => d + d).join("") : digits
    if (full.length !== 6 && full.length !== 8) return undefined
    const channel = (index: number) => parseInt(full.slice(index * 2, index * 2 + 2), 16) / 255
    return [channel(0), channel(1), channel(2), full.length === 8 ? channel(3) : 1]
  }
  const fn = /^(rgba?|oklch|oklab)\(([^)]*)\)$/.exec(text)
  if (!fn) return undefined
  const [values, alphaText] = fn[2].split("/").map((part) => part.trim())
  const parts = values.split(/[\s,]+/).filter(Boolean)
  if (parts.length < 3) return undefined
  const alpha = alphaText !== undefined ? number(alphaText) : parts[3] !== undefined ? number(parts[3]) : 1
  if (fn[1].startsWith("rgb")) {
    const [r, g, b] = parts.slice(0, 3).map((part) => number(part, 255) / 255)
    return [r, g, b, alpha]
  }
  const L = number(parts[0])
  let a: number
  let b: number
  if (fn[1] === "oklch") {
    const chroma = number(parts[1], 0.4)
    const hue = (Number(parts[2].replace("deg", "")) * Math.PI) / 180
    a = chroma * Math.cos(hue)
    b = chroma * Math.sin(hue)
  } else {
    a = number(parts[1], 0.4)
    b = number(parts[2], 0.4)
  }
  const [r, g, bl] = oklabToRgb(L, a, b)
  return [r, g, bl, alpha]
}

/** sRGB 0..1 as `#rrggbb`, or `#rrggbbaa` when not opaque. */
export const formatHex = ([r, g, b, a]: Rgba) => `#${hex2(r)}${hex2(g)}${hex2(b)}${a < 1 ? hex2(a) : ""}`

/** Two plain colours mixed in oklab like CSS `color-mix(in oklab, a p%, b)`; undefined when one is not plain. */
export function mixPlain(a: string, share: number, b: string): string | undefined {
  const x = parseColor(a)
  const y = parseColor(b)
  if (!x || !y) return undefined
  const s = clamp01(share)
  const p = rgbToOklab(x)
  const q = rgbToOklab(y)
  const [r, g, bl] = oklabToRgb(p[0] * s + q[0] * (1 - s), p[1] * s + q[1] * (1 - s), p[2] * s + q[2] * (1 - s))
  return formatHex([r, g, bl, x[3] * s + y[3] * (1 - s)])
}

/** How a token becomes CSS: a function, a table (missing tokens fall back to `var(--token)`), or nothing. */
export type ColorResolver = ((token: string) => string | undefined) | TokenColors | undefined

const tokenOf = (color: string) => {
  const variable = /^var\(--([\w-]+)\)$/.exec(color)
  if (variable) return variable[1]
  return /^[a-z][\w-]*$/.test(color) && !/^(transparent|none|currentcolor|white|black)$/.test(color) ? color : undefined
}

/**
 * A mark colour as CSS. Tokens resolve through `resolve` (else `var(--token)`); mixes of plain colours are
 * computed, other mixes become `color-mix(in oklab, ...)`.
 */
export function cssColor(color: MarkColor, resolve?: ColorResolver): string {
  const parts = parseMix(color)
  if (parts) {
    const a = cssColor(parts.a, resolve)
    const b = cssColor(parts.b, resolve)
    return mixPlain(a, parts.share, b) ?? `color-mix(in oklab, ${a} ${tenth(parts.share)}%, ${b})`
  }
  const token = tokenOf(color)
  if (!token) return color
  const value = typeof resolve === "function" ? resolve(token) : resolve?.[token]
  return value ?? `var(--${token})`
}
