/**
 * Colour maths for chart palettes: parsing CSS colours (hex, rgb, hsl, the bare shadcn v3 "H S% L%" triple,
 * oklch, oklab), sRGB <-> OKLab / OKLCH with gamut mapping, WCAG 2.x contrast, colour-vision simulation and the
 * OKLab distance between two colours. Plain TypeScript: no DOM, no React, no other imports.
 *
 * OKLab after Björn Ottosson (https://bottosson.github.io/posts/oklab/). Colour-vision simulation after Machado,
 * Oliveira and Fernandes (2009), severity 1.0.
 */

export type Rgb = [number, number, number]

export type Oklch = {
  /** Lightness, 0 to 1. */
  l: number
  /** Chroma, 0 to about 0.37. */
  c: number
  /** Hue in degrees, 0 to 360. */
  h: number
}

export type Vision = "normal" | "protanopia" | "deuteranopia" | "tritanopia"

/** The three colour-vision deficiencies the checks simulate. */
export const deficiencies = ["protanopia", "deuteranopia", "tritanopia"] as const satisfies Vision[]

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const toLinear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
const toGamma = (value: number) => (value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055)

/** "#abc" or "#aabbcc" (alpha digits are dropped) as sRGB from 0 to 1. Throws on anything else. */
export function hexToRgb(hex: string): Rgb {
  let digits = hex.trim().replace(/^#/, "")
  if (digits.length === 3 || digits.length === 4) {
    digits = digits
      .slice(0, 3)
      .split("")
      .map((digit) => digit + digit)
      .join("")
  }
  if (digits.length === 8) digits = digits.slice(0, 6)
  if (!/^[0-9a-fA-F]{6}$/.test(digits)) throw new Error(`Not a hex colour: ${hex}`)
  return [0, 2, 4].map((start) => parseInt(digits.slice(start, start + 2), 16) / 255) as Rgb
}

export function rgbToHex([red, green, blue]: Rgb): string {
  const part = (value: number) =>
    Math.round(clamp01(value) * 255)
      .toString(16)
      .padStart(2, "0")
  return `#${part(red)}${part(green)}${part(blue)}`
}

export function linearRgbToOklab([r, g, b]: Rgb): Rgb {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

export function oklabToLinearRgb([lightness, a, b]: Rgb): Rgb {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

export function hexToLinearRgb(hex: string): Rgb {
  return hexToRgb(hex).map(toLinear) as Rgb
}

export function hexToOklch(hex: string): Oklch {
  const [l, a, b] = linearRgbToOklab(hexToLinearRgb(hex))
  const c = Math.hypot(a, b)
  const h = c < 1e-4 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360
  return { l, c, h }
}

function oklchToLinear({ l, c, h }: Oklch): Rgb {
  const angle = (h * Math.PI) / 180
  return oklabToLinearRgb([l, c * Math.cos(angle), c * Math.sin(angle)])
}

const inGamut = (rgb: Rgb) => rgb.every((value) => value >= -1e-4 && value <= 1 + 1e-4)

/** The largest chroma at this lightness and hue that still fits sRGB. */
export function maxChroma(l: number, h: number): number {
  let low = 0
  let high = 0.4
  for (let step = 0; step < 22; step++) {
    const middle = (low + high) / 2
    if (inGamut(oklchToLinear({ l, c: middle, h }))) low = middle
    else high = middle
  }
  return low
}

/** OKLCH as hex. A colour outside sRGB keeps its lightness and hue and loses chroma until it fits. */
export function oklchToHex(color: Oklch): string {
  const l = clamp01(color.l)
  const h = ((color.h % 360) + 360) % 360
  let c = Math.max(0, color.c)
  if (!inGamut(oklchToLinear({ l, c, h }))) c = maxChroma(l, h)
  return rgbToHex(oklchToLinear({ l, c, h }).map(toGamma) as Rgb)
}

/** A colour as `oklch(0.623 0.214 259.8)`, the notation of shadcn/ui v4 themes. */
export function formatOklch(hex: string): string {
  const { l, c, h } = hexToOklch(hex)
  const round = (value: number, digits: number) => String(Number(value.toFixed(digits)))
  return `oklch(${round(l, 3)} ${round(c, 3)} ${c < 1e-3 ? 0 : round(h, 1)})`
}

/** WCAG 2.x relative luminance. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToLinearRgb(hex)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG 2.x contrast ratio, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

/**
 * The colour with its OKLCH lightness moved as little as possible so it reaches `min`:1 against `background`.
 * Hue and chroma stay (chroma only shrinks where sRGB ends). `null` when no lightness reaches it.
 */
export function lightnessForContrast(hex: string, background: string, min: number): string | null {
  if (contrast(hex, background) >= min) return hex
  const color = hexToOklch(hex)
  for (let step = 1; step <= 100; step++) {
    for (const direction of [-1, 1]) {
      const l = color.l + direction * step * 0.005
      if (l < 0 || l > 1) continue
      const candidate = oklchToHex({ ...color, l })
      if (contrast(candidate, background) >= min) return candidate
    }
  }
  return null
}

/* Machado et al. 2009, severity 1.0; the rows map linear R, G and B. */
const machado: Record<Exclude<Vision, "normal">, number[][]> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
}

/** Linear sRGB of a colour as someone with the given vision sees it. */
export function simulateVision(hex: string, vision: Vision): Rgb {
  const rgb = hexToLinearRgb(hex)
  if (vision === "normal") return rgb
  return machado[vision].map((row) => clamp01(row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2])) as Rgb
}

/** The simulated colour as hex, for swatches. */
export function simulateHex(hex: string, vision: Vision): string {
  return rgbToHex(simulateVision(hex, vision).map(toGamma) as Rgb)
}

/**
 * The distance of two colours in OKLab, optionally as seen with a colour-vision deficiency. 0 is the same
 * colour, about 0.02 is just noticeable, chart colours want 0.08 and more.
 */
export function distance(a: string, b: string, vision: Vision = "normal"): number {
  const x = linearRgbToOklab(simulateVision(a, vision))
  const y = linearRgbToOklab(simulateVision(b, vision))
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])
}

const named: Record<string, string> = { black: "#000000", white: "#ffffff" }

const number = (text: string, percentScale: number) =>
  text.endsWith("%") ? (parseFloat(text) / 100) * percentScale : parseFloat(text)

const hue = (text: string) => {
  const value = parseFloat(text)
  if (text.endsWith("turn")) return value * 360
  if (text.endsWith("grad")) return value * 0.9
  if (text.endsWith("rad")) return (value * 180) / Math.PI
  return value
}

function hslToHex(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return rgbToHex([f(0), f(8), f(4)])
}

/** The arguments of a colour function, comma or space separated; alpha after "/" is dropped. */
function argumentsOf(body: string): string[] {
  const [main] = body.split("/")
  return main.replace(/,/g, " ").trim().split(/\s+/).filter(Boolean)
}

const numeric = /^-?(\d+\.?\d*|\.\d+)(e-?\d+)?(%|deg|rad|grad|turn)?$/i

/**
 * A CSS colour as sRGB hex, or `null` when it is none this parser knows: hex (3, 4, 6 or 8 digits), rgb(),
 * rgba(), hsl(), hsla(), oklch(), oklab(), black, white and the bare shadcn v3 triple "222.2 84% 4.9%". Colours
 * beyond sRGB are gamut mapped. `var()`, "transparent" and "currentColor" are not colours here.
 */
export function parseColor(input: string): string | null {
  const text = input
    .trim()
    .toLowerCase()
    .replace(/\s*!important$/, "")
  if (!text) return null
  if (named[text]) return named[text]
  if (text.startsWith("#")) {
    try {
      return rgbToHex(hexToRgb(text))
    } catch {
      return null
    }
  }

  const call = /^([a-z]+)\((.*)\)$/.exec(text)
  if (call) {
    const [, name, body] = call
    if (body.includes("var(") || body.includes("from ")) return null
    const args = argumentsOf(body)
    if (args.length < 3 || !args.slice(0, 3).every((arg) => numeric.test(arg))) return null
    if (name === "rgb" || name === "rgba") {
      return rgbToHex(args.slice(0, 3).map((arg) => number(arg, 255) / 255) as Rgb)
    }
    if (name === "hsl" || name === "hsla") {
      const percent = (arg: string) => clamp01(arg.endsWith("%") ? number(arg, 1) : parseFloat(arg) / 100)
      return hslToHex(hue(args[0]), percent(args[1]), percent(args[2]))
    }
    if (name === "oklch") return oklchToHex({ l: number(args[0], 1), c: number(args[1], 0.4), h: hue(args[2]) })
    if (name === "oklab") {
      const l = number(args[0], 1)
      const a = number(args[1], 0.4)
      const b = number(args[2], 0.4)
      const c = Math.hypot(a, b)
      return oklchToHex({ l, c, h: c < 1e-4 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 })
    }
    return null
  }

  // shadcn/ui v3: "222.2 84% 4.9%", the channels of hsl() without the function
  const parts = text.split(/\s+/)
  if (
    parts.length === 3 &&
    numeric.test(parts[0]) &&
    parts[1].endsWith("%") &&
    parts[2].endsWith("%") &&
    numeric.test(parts[1]) &&
    numeric.test(parts[2])
  ) {
    return hslToHex(hue(parts[0]), clamp01(parseFloat(parts[1]) / 100), clamp01(parseFloat(parts[2]) / 100))
  }
  return null
}

/** Every colour value in a free text, in order: hex values and colour functions. */
export function findColors(text: string): string[] {
  const pattern = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\([^)]*\)/g
  return [...text.matchAll(pattern)].map((match) => match[0])
}
