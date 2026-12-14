/**
 * Chart palettes: one theme with light and dark mode, each with categorical colours (`--chart-1..n`), a
 * sequential and a diverging ramp and semantic roles (positive, negative, neutral, highlight, muted, brand).
 * - `generatePalette(brand)`: a full, checked theme from one brand colour
 * - `completeTheme(partial)`: fills what an importer did not find (dark mode, ramps, roles, more colours)
 * - `checkTheme(theme)`: contrast against page and card background and colour-vision checks, with fixes
 * - `themeToCss(theme)`: the CSS variables to paste into your global CSS
 * Plain TypeScript: no DOM and no React. Importers live in `chart-palette-import.ts`.
 */
import {
  contrast,
  deficiencies,
  distance,
  formatOklch,
  hexToOklch,
  lightnessForContrast,
  maxChroma,
  oklchToHex,
  parseColor,
  type Oklch,
  type Vision,
} from "@/lib/chart-color"

export type ThemeMode = "light" | "dark"
export type SemanticRole = "positive" | "negative" | "neutral" | "highlight" | "muted" | "brand"
export const semanticRoles: readonly SemanticRole[] = ["positive", "negative", "neutral", "highlight", "muted", "brand"]

/** The surfaces and text colours a chart sits on (shadcn/ui names). */
export type ChartBase = {
  background: string
  /** The surface of a card; checked too, since charts often sit in cards. */
  card?: string
  foreground: string
  muted?: string
  border?: string
  primary?: string
  destructive?: string
}

/** Every colour of one mode, as sRGB hex. */
export type ChartModeTheme = ChartBase & {
  /** Series colours in order: `--chart-1` to `--chart-n`. */
  categorical: string[]
  /** Low to high, `--chart-seq-1..9`; low values sit near the background in both modes. */
  sequential: string[]
  /** Negative end, quiet middle, positive end, `--chart-div-1..9`. */
  diverging: string[]
  roles: Record<SemanticRole, string>
}

export type ChartTheme = { name?: string; light: ChartModeTheme; dark: ChartModeTheme }

/** A theme as an importer finds it: any part may be missing; `completeTheme` fills the rest. */
export type PartialModeTheme = Partial<Omit<ChartModeTheme, "roles">> & {
  roles?: Partial<Record<SemanticRole, string>>
}
export type PartialChartTheme = { name?: string; light?: PartialModeTheme; dark?: PartialModeTheme }

export const rampSize = 9
/** Marks (lines, points, bars) need 3:1 against their surface (WCAG 2.2, success criterion 1.4.11). */
export const markContrast = 3

/** shadcn/ui's neutral theme: background, card, foreground, muted and border per mode. */
export const defaultBase: Record<ThemeMode, ChartBase> = {
  light: { background: "#ffffff", card: "#ffffff", foreground: "#0a0a0a", muted: "#f5f5f5", border: "#e5e5e5" },
  dark: { background: "#0a0a0a", card: "#171717", foreground: "#fafafa", muted: "#262626", border: "#2e2e2e" },
}

/** Fixed hues of the semantic roles, in OKLCH degrees: green, red, amber. */
const roleHue = { positive: 150, negative: 27, highlight: 75 } as const

const wrap = (h: number) => ((h % 360) + 360) % 360
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
const round = (value: number, digits: number) => Number(value.toFixed(digits))

/** The colour with its lightness moved until it has 3:1 against `background` (unchanged when it has). */
export function fitContrast(hex: string, background: string, min = markContrast): string {
  return lightnessForContrast(hex, background, min) ?? hex
}

/**
 * Hues for `count` categorical colours: evenly spaced around the circle, starting at the brand hue, but in an
 * order that puts neighbours far apart (a step of about 3/8 of the circle, coprime with the count).
 */
export function categoricalHues(baseHue: number, count: number): number[] {
  const step = 360 / count
  let jump = Math.max(1, Math.round(count * 0.375))
  while (gcd(jump, count) !== 1) jump++
  return Array.from({ length: count }, (_, index) => wrap(baseHue + ((index * jump) % count) * step))
}

/** The same chroma for every hue (clipped only where sRGB ends), lightness alternating so neighbours differ. */
function categoricalSet(brand: Oklch, count: number, mode: ThemeMode, background: string, stagger: number) {
  const base = mode === "light" ? 0.6 : 0.72
  const sign = mode === "light" ? 1 : -1
  const chroma = Math.min(0.19, Math.max(0.12, brand.c))
  return categoricalHues(brand.h, count).map((h, index) => {
    const l = base + sign * (index % 2 ? -stagger / 2 : stagger / 2)
    return fitContrast(oklchToHex({ l, c: Math.min(chroma, maxChroma(l, h)), h }), background)
  })
}

/** A ramp of one hue, low to high: light to dark in light mode, dark to light in dark mode. */
export function sequentialRamp(hex: string, mode: ThemeMode, size = rampSize): string[] {
  const color = hexToOklch(hex)
  const [low, high] = mode === "light" ? [0.95, 0.32] : [0.3, 0.93]
  return Array.from({ length: size }, (_, index) => {
    const t = size === 1 ? 1 : index / (size - 1)
    const c = Math.max(0.02, color.c) * (0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)))
    return oklchToHex({ l: low + (high - low) * t, c, h: color.h })
  })
}

/** A diverging ramp: the `negative` hue at the low end, a quiet middle, the `positive` hue at the high end. */
export function divergingRamp(negative: string, positive: string, mode: ThemeMode, size = rampSize): string[] {
  const a = hexToOklch(negative)
  const b = hexToOklch(positive)
  const half = Math.floor(size / 2)
  const [endL, middleL] = mode === "light" ? [0.42, 0.95] : [0.82, 0.32]
  return Array.from({ length: size }, (_, index) => {
    if (size % 2 && index === half) return oklchToHex({ l: middleL, c: 0.008, h: b.h })
    const side = index < half ? a : b
    const d = index < half ? (half - index) / half : (index - (size % 2 ? half : half - 1)) / half
    const c = Math.max(0.03, Math.min(0.17, side.c)) * (0.2 + 0.8 * d)
    return oklchToHex({ l: middleL + (endL - middleL) * d, c, h: side.h })
  })
}

function roleSet(brandHex: string, mode: ThemeMode, background: string): Record<SemanticRole, string> {
  const brand = hexToOklch(brandHex)
  const l = mode === "light" ? 0.55 : 0.75
  const role = (h: number, c: number, lightness = l) => fitContrast(oklchToHex({ l: lightness, c, h }), background)
  return {
    positive: role(roleHue.positive, 0.15),
    negative: role(roleHue.negative, 0.19),
    highlight: role(roleHue.highlight, 0.16, mode === "light" ? 0.62 : 0.8),
    neutral: role(brand.h, 0.015, mode === "light" ? 0.52 : 0.7),
    // context series, quiet on purpose: not held to 3:1
    muted: oklchToHex({ l: mode === "light" ? 0.78 : 0.42, c: 0.012, h: brand.h }),
    brand: fitContrast(brandHex, background),
  }
}

export type GenerateOptions = {
  /** Number of categorical colours, 2 to 12 (default 5, like shadcn/ui's `--chart-1..5`). */
  count?: number
  /** Page background per mode; the colours are fitted to 3:1 against it. */
  background?: Partial<Record<ThemeMode, string>>
  /** Card surface per mode, for the checks. */
  card?: Partial<Record<ThemeMode, string>>
  foreground?: Partial<Record<ThemeMode, string>>
  /** Lightness step between neighbours, so they stay apart without hue (default 0.08). */
  stagger?: number
  name?: string
}

function baseFor(mode: ThemeMode, options: GenerateOptions): ChartBase {
  const pick = (value: string | undefined, fallback: string | undefined) => (value && parseColor(value)) || fallback
  const base = defaultBase[mode]
  return {
    ...base,
    background: pick(options.background?.[mode], base.background)!,
    card: pick(options.card?.[mode], base.card),
    foreground: pick(options.foreground?.[mode], base.foreground)!,
  }
}

/**
 * A raw theme from one brand colour, without checks: categorical colours of evenly spaced hues with matched
 * chroma and staggered lightness (3:1 on the background), the brand hue as sequential ramp, a diverging ramp
 * from its complement to the brand, and semantic roles. The same input always gives the same theme. Throws on
 * an unreadable colour. Use `generatePalette`, which also runs the checks and fixes.
 */
export function generateTheme(brandColor: string, options: GenerateOptions = {}): ChartTheme {
  const brandHex = parseColor(brandColor)
  if (!brandHex) throw new Error(`Not a colour: ${brandColor}`)
  const count = Math.max(2, Math.min(12, options.count ?? 5))
  const stagger = options.stagger ?? 0.08
  const brand = hexToOklch(brandHex)

  const mode = (name: ThemeMode): ChartModeTheme => {
    const base = baseFor(name, options)
    const roles = roleSet(brandHex, name, base.background)
    const complement = oklchToHex({ l: brand.l, c: Math.max(0.1, brand.c), h: wrap(brand.h + 180) })
    const categorical = categoricalSet(brand, count, name, base.background, stagger)
    // the brand itself leads, where it is readable on this background (else at its nearest readable lightness)
    categorical[0] = roles.brand
    return {
      ...base,
      primary: roles.brand,
      destructive: roles.negative,
      categorical,
      sequential: sequentialRamp(brandHex, name),
      diverging: divergingRamp(complement, brandHex, name),
      roles,
    }
  }
  return { name: options.name, light: mode("light"), dark: mode("dark") }
}

/** A dark-mode partner of a light colour: same hue and chroma, lifted until it has 3:1 on the dark background. */
export function liftForDark(hex: string, darkBackground: string): string {
  const color = hexToOklch(hex)
  return fitContrast(oklchToHex({ ...color, l: Math.min(0.92, Math.max(color.l + 0.12, 0.62)) }), darkBackground)
}

/**
 * Fills what an importer did not find: surfaces, dark mode (lifted from light), ramps and roles (from the first
 * colour or the primary) and categorical colours up to `minCategorical`. Never changes a colour that is there.
 * Returns the names of the parts it derived.
 */
export function completeTheme(
  partial: PartialChartTheme,
  { minCategorical = 5 }: { minCategorical?: number } = {}
): { theme: ChartTheme; derived: string[] } {
  const derived: string[] = []
  const light = partial.light ?? {}
  let dark = partial.dark

  if (!dark || !Object.keys(dark).length) {
    derived.push("dark")
    const background = defaultBase.dark.background
    const lift = (value?: string) => (value ? liftForDark(value, background) : undefined)
    dark = {
      categorical: light.categorical?.map((color) => liftForDark(color, background)),
      roles: light.roles
        ? (Object.fromEntries(
            Object.entries(light.roles).map(([role, value]) => [role, role === "muted" ? value : lift(value)])
          ) as PartialModeTheme["roles"])
        : undefined,
      primary: lift(light.primary),
      destructive: lift(light.destructive),
    }
  }

  const fill = (mode: ThemeMode, found: PartialModeTheme): ChartModeTheme => {
    const fallback = defaultBase[mode]
    const base: ChartBase = {
      background: found.background ?? fallback.background,
      card: found.card ?? (found.background ? undefined : fallback.card),
      foreground: found.foreground ?? fallback.foreground,
      muted: found.muted ?? fallback.muted,
      border: found.border ?? fallback.border,
      ...(found.primary ? { primary: found.primary } : {}),
      ...(found.destructive ? { destructive: found.destructive } : {}),
    }
    if (!base.card) delete base.card
    if (!found.background) derived.push(`${mode}.background`)

    const seed = found.roles?.brand ?? found.primary ?? found.categorical?.[0] ?? "#2a78d6"
    const generated = generateTheme(seed, {
      background: { [mode]: base.background },
      foreground: { [mode]: base.foreground },
    })[mode]

    const categorical = found.categorical?.slice() ?? []
    if (categorical.length < minCategorical) {
      derived.push(`${mode}.categorical`)
      // generated colours that are not close to one already there first, the rest only if still short
      const candidates = generateTheme(seed, {
        count: 12,
        background: { [mode]: base.background },
        foreground: { [mode]: base.foreground },
      })[mode].categorical
      const apart = (color: string) => categorical.every((other) => distance(color, other) >= checkLimits.neighbour)
      for (const pass of [apart, (color: string) => !categorical.includes(color)]) {
        for (const color of candidates) {
          if (categorical.length >= minCategorical) break
          if (pass(color)) categorical.push(color)
        }
      }
    }
    if (!found.sequential?.length) derived.push(`${mode}.sequential`)
    if (!found.diverging?.length) derived.push(`${mode}.diverging`)

    const roles = { ...generated.roles }
    if (found.destructive && !found.roles?.negative) roles.negative = fitContrast(found.destructive, base.background)
    for (const role of semanticRoles) if (found.roles?.[role]) roles[role] = found.roles[role]!
    if (semanticRoles.some((role) => !found.roles?.[role])) derived.push(`${mode}.roles`)

    return {
      ...base,
      primary: base.primary ?? roles.brand,
      destructive: base.destructive ?? roles.negative,
      categorical,
      sequential: found.sequential?.length ? found.sequential : sequentialRamp(seed, mode),
      diverging: found.diverging?.length ? found.diverging : divergingRamp(roles.negative, roles.brand, mode),
      roles,
    }
  }

  return { theme: { name: partial.name, light: fill("light", light), dark: fill("dark", dark) }, derived }
}

// ---- output -----------------------------------------------------------------------------------------------------

export type CssOptions = {
  /** Selector of light mode (default ":root") and of dark mode (default ".dark", like shadcn/ui and tweakcn). */
  selector?: string
  darkSelector?: string
  /** "oklch" (default, like shadcn/ui v4) or "hex". */
  format?: "oklch" | "hex"
  /** Only `--chart-1..n`, what shadcn/ui charts read; leave out the ramps and roles. */
  categoricalOnly?: boolean
}

/** The CSS variables of one mode: `--chart-1..n`, `--chart-seq-*`, `--chart-div-*` and `--chart-<role>`. */
export function themeVariables(theme: ChartModeTheme, { categoricalOnly = false }: CssOptions = {}) {
  const variables: [string, string][] = theme.categorical.map((color, index) => [`--chart-${index + 1}`, color])
  if (categoricalOnly) return variables
  theme.sequential.forEach((color, index) => variables.push([`--chart-seq-${index + 1}`, color]))
  theme.diverging.forEach((color, index) => variables.push([`--chart-div-${index + 1}`, color]))
  for (const role of semanticRoles) variables.push([`--chart-${role}`, theme.roles[role]])
  return variables
}

/** The theme as CSS, `:root { … }` and `.dark { … }`, ready for your global CSS. */
export function themeToCss(theme: ChartTheme, options: CssOptions = {}): string {
  const format = (value: string) => (options.format === "hex" ? value : formatOklch(value))
  const block = (selector: string, mode: ChartModeTheme) =>
    `${selector} {\n${themeVariables(mode, options)
      .map(([name, value]) => `  ${name}: ${format(value)};`)
      .join("\n")}\n}`
  return `${block(options.selector ?? ":root", theme.light)}\n\n${block(options.darkSelector ?? ".dark", theme.dark)}\n`
}

// ---- checks -----------------------------------------------------------------------------------------------------

/** Limits of the checks; distances in OKLab, where 0.02 is about just noticeable. */
export const checkLimits = {
  /** Marks against page and card background. */
  markContrast,
  /** Any two categorical colours, full colour vision. */
  distinct: 0.06,
  /** Neighbours in order (they meet in stacks and legends), full colour vision. */
  neighbour: 0.1,
  /** Neighbours with a colour-vision deficiency. */
  cvdNeighbour: 0.05,
  /** Any two categorical colours with a colour-vision deficiency; below this they look the same. */
  cvdAny: 0.025,
} as const

export type WarningLevel = "error" | "warning" | "info"

export type PaletteFix =
  /** Replace one colour by `to`: lightness moved, hue and chroma kept. */
  | { kind: "lightness"; mode: ThemeMode; target: { categorical: number } | { role: SemanticRole }; from: string; to: string }
  /** Reorder the categorical colours (indexes into the current list), the same order in both modes. */
  | { kind: "reorder"; order: number[] }

export type PaletteWarning = {
  level: WarningLevel
  /** A stable code: "contrast", "similar", "cvd-similar", "reorder" or "import-…". */
  code: string
  mode?: ThemeMode
  params?: Record<string, string | number>
  /** The warning in English; `paletteWarningText` gives English or German. */
  message: string
  fix?: PaletteFix
}

const visions: Vision[] = ["normal", ...deficiencies]

function pairs(colors: string[]) {
  return colors.flatMap((a, i) =>
    colors.slice(i + 1).map((b, offset) => {
      const d = Object.fromEntries(visions.map((vision) => [vision, distance(a, b, vision)])) as Record<Vision, number>
      return { i, j: i + 1 + offset, d }
    })
  )
}

const isNeighbour = (i: number, j: number, count: number) => j === i + 1 || (i === 0 && j === count - 1 && count > 2)

function neighbourScore(order: number[], distances: number[][]) {
  let min = Infinity
  for (let k = 0; k < order.length; k++) min = Math.min(min, distances[order[k]][order[(k + 1) % order.length]])
  return min
}

/**
 * The order of the categorical colours that keeps neighbours furthest apart, in both modes and for every
 * vision. The first colour stays first. Exact up to 8 colours, greedy above.
 */
export function bestOrder(theme: ChartTheme): number[] {
  const count = Math.min(theme.light.categorical.length, theme.dark.categorical.length)
  const distances = Array.from({ length: count }, () => new Array<number>(count).fill(Infinity))
  for (const mode of ["light", "dark"] as const) {
    for (const pair of pairs(theme[mode].categorical.slice(0, count))) {
      const value = Math.min(pair.d.normal / 2, ...deficiencies.map((vision) => pair.d[vision]))
      distances[pair.i][pair.j] = distances[pair.j][pair.i] = Math.min(distances[pair.i][pair.j], value)
    }
  }
  const ids = Array.from({ length: count }, (_, index) => index)
  if (count <= 2) return ids

  let best = ids
  let bestScore = neighbourScore(ids, distances)
  if (count <= 8) {
    const permute = (prefix: number[], rest: number[]) => {
      if (!rest.length) {
        const order = [0, ...prefix]
        const score = neighbourScore(order, distances)
        if (score > bestScore + 1e-9) [best, bestScore] = [order, score]
        return
      }
      rest.forEach((id, index) => permute([...prefix, id], [...rest.slice(0, index), ...rest.slice(index + 1)]))
    }
    permute([], ids.slice(1))
    return best
  }

  const order = [0]
  const left = new Set(ids.slice(1))
  while (left.size) {
    const last = order[order.length - 1]
    let pick = -1
    for (const id of left) if (pick < 0 || distances[last][id] > distances[last][pick]) pick = id
    order.push(pick)
    left.delete(pick)
  }
  return neighbourScore(order, distances) > bestScore ? order : best
}

/** Colour `b` with its lightness moved until it is far enough from `a` for every vision and keeps 3:1. */
function separate(a: string, b: string, surfaces: string[], limitFor: (vision: Vision) => number) {
  const color = hexToOklch(b)
  const ok = (candidate: string) =>
    surfaces.every((surface) => contrast(candidate, surface) >= checkLimits.markContrast) &&
    visions.every((vision) => distance(a, candidate, vision) >= limitFor(vision))
  for (let step = 1; step <= 60; step++) {
    for (const direction of [1, -1]) {
      const l = color.l + direction * step * 0.005
      if (l <= 0 || l >= 1) continue
      const candidate = oklchToHex({ ...color, l })
      if (ok(candidate)) return candidate
    }
  }
  return null
}

/** A colour that reaches 3:1 against every surface, or null. */
function fitAll(hex: string, surfaces: string[]) {
  let color: string | null = hex
  for (let pass = 0; pass < 3 && color; pass++) {
    const failing = surfaces.find((surface) => contrast(color!, surface) < checkLimits.markContrast)
    if (!failing) return color
    color = lightnessForContrast(color, failing, checkLimits.markContrast)
  }
  return color && surfaces.every((surface) => contrast(color!, surface) >= checkLimits.markContrast) ? color : null
}

/**
 * Every problem of a theme in both modes, each with a concrete fix where one exists.
 * - error: a mark colour below 3:1 against the page or card background; two colours that look the same
 * - warning: neighbours too close, or any pair the same with a colour-vision deficiency
 * - info: an order exists that keeps neighbours further apart
 */
export function checkTheme(theme: ChartTheme): PaletteWarning[] {
  const warnings: PaletteWarning[] = []

  for (const mode of ["light", "dark"] as const) {
    const t = theme[mode]
    const surfaces: { name: "background" | "card"; hex: string }[] = [{ name: "background", hex: t.background }]
    if (t.card && t.card !== t.background) surfaces.push({ name: "card", hex: t.card })
    const surfaceHexes = surfaces.map((surface) => surface.hex)

    const checkContrast = (hex: string, target: { categorical: number } | { role: SemanticRole }) => {
      const color = "categorical" in target ? `chart-${target.categorical + 1}` : target.role
      for (const surface of surfaces) {
        const ratio = contrast(hex, surface.hex)
        if (ratio >= checkLimits.markContrast) continue
        const to = fitAll(hex, surfaceHexes)
        const params = { color, hex, surface: surface.name, ratio: round(ratio, 2), min: checkLimits.markContrast, ...(to ? { to } : {}) }
        warnings.push(
          make("error", "contrast", params, mode, to ? { kind: "lightness", mode, target, from: hex, to } : undefined)
        )
        return
      }
    }

    t.categorical.forEach((hex, index) => checkContrast(hex, { categorical: index }))
    for (const role of semanticRoles) if (role !== "muted") checkContrast(t.roles[role], { role })

    const count = t.categorical.length
    for (const pair of pairs(t.categorical)) {
      const neighbour = isNeighbour(pair.i, pair.j, count)
      const limitFor = (vision: Vision) =>
        vision === "normal"
          ? neighbour
            ? checkLimits.neighbour
            : checkLimits.distinct
          : neighbour
            ? checkLimits.cvdNeighbour
            : checkLimits.cvdAny
      const failing = visions.filter((vision) => pair.d[vision] < limitFor(vision))
      if (!failing.length) continue

      const worst = failing.reduce((x, y) => (pair.d[x] / limitFor(x) <= pair.d[y] / limitFor(y) ? x : y))
      const to = separate(t.categorical[pair.i], t.categorical[pair.j], surfaceHexes, limitFor)
      const normal = failing.includes("normal")
      const params = {
        a: `chart-${pair.i + 1}`,
        b: `chart-${pair.j + 1}`,
        vision: worst,
        distance: round(pair.d[worst], 3),
        min: limitFor(worst),
        neighbour: neighbour ? 1 : 0,
        ...(to ? { to } : {}),
      }
      const fix: PaletteFix | undefined = to
        ? { kind: "lightness", mode, target: { categorical: pair.j }, from: t.categorical[pair.j], to }
        : undefined
      warnings.push(make(normal && !neighbour ? "error" : "warning", normal ? "similar" : "cvd-similar", params, mode, fix))
    }
  }

  const order = bestOrder(theme)
  if (order.some((id, index) => id !== index) && warnings.some((warning) => warning.params?.neighbour === 1)) {
    const params = { order: order.map((id) => `chart-${id + 1}`).join(", ") }
    warnings.push(make("info", "reorder", params, undefined, { kind: "reorder", order }))
  }
  return warnings
}

/** The theme with one fix applied. */
export function applyFix(theme: ChartTheme, fix: PaletteFix): ChartTheme {
  if (fix.kind === "reorder") {
    const reorder = (mode: ChartModeTheme): ChartModeTheme => ({
      ...mode,
      categorical: [...fix.order.map((id) => mode.categorical[id]), ...mode.categorical.slice(fix.order.length)],
    })
    return { ...theme, light: reorder(theme.light), dark: reorder(theme.dark) }
  }
  const mode = theme[fix.mode]
  const target = fix.target
  const next: ChartModeTheme =
    "categorical" in target
      ? { ...mode, categorical: mode.categorical.map((color, index) => (index === target.categorical ? fix.to : color)) }
      : { ...mode, roles: { ...mode.roles, [target.role]: fix.to } }
  return { ...theme, [fix.mode]: next }
}

/** Applies contrast fixes, then the better order, then lightness fixes of close pairs, until nothing changes. */
export function fixTheme(theme: ChartTheme, { rounds = 6 }: { rounds?: number } = {}) {
  let current = theme
  for (let pass = 0; pass < rounds; pass++) {
    const warnings = checkTheme(current)
    const fix =
      warnings.find((warning) => warning.code === "contrast" && warning.fix)?.fix ??
      (pass === 0 ? warnings.find((warning) => warning.code === "reorder")?.fix : undefined) ??
      warnings.find((warning) => (warning.code === "similar" || warning.code === "cvd-similar") && warning.fix)?.fix
    if (!fix) break
    current = applyFix(current, fix)
  }
  return { theme: current, warnings: checkTheme(current) }
}

/** A checked theme from one brand colour: `generateTheme`, then `fixTheme`. The same input gives the same theme. */
export function generatePalette(brandColor: string, options: GenerateOptions = {}) {
  return fixTheme(generateTheme(brandColor, options))
}

// ---- warning texts ----------------------------------------------------------------------------------------------

export type PaletteLanguage = "en" | "de"

const words = {
  en: {
    mode: { light: "light", dark: "dark" },
    surface: { background: "page background", card: "card background" },
    vision: { normal: "full colour vision", protanopia: "protanopia", deuteranopia: "deuteranopia", tritanopia: "tritanopia" },
    part: { background: "background", categorical: "series colours", sequential: "sequential ramp", diverging: "diverging ramp", roles: "roles" } as Record<string, string>,
    darkMode: "dark mode",
  },
  de: {
    mode: { light: "hell", dark: "dunkel" },
    surface: { background: "Seitenhintergrund", card: "Kartenhintergrund" },
    vision: { normal: "normalem Farbsehen", protanopia: "Protanopie", deuteranopia: "Deuteranopie", tritanopia: "Tritanopie" },
    part: { background: "Hintergrund", categorical: "Reihenfarben", sequential: "sequenzielle Skala", diverging: "divergierende Skala", roles: "Rollen" } as Record<string, string>,
    darkMode: "dunkler Modus",
  },
}

/** A warning as a sentence in English or German. */
export function paletteWarningText(warning: Pick<PaletteWarning, "code" | "mode" | "params">, language: PaletteLanguage = "en"): string {
  const p = warning.params ?? {}
  const w = words[language]
  const de = language === "de"
  const n = (value: unknown) => (de ? String(value).replace(".", ",") : String(value))
  const mode = warning.mode ? w.mode[warning.mode] : ""

  switch (warning.code) {
    case "contrast": {
      const surface = w.surface[p.surface as "background" | "card"] ?? p.surface
      return de
        ? `${p.color} (${p.hex}) hat im Modus ${mode} nur ${n(p.ratio)}:1 zum ${surface}, Linien und Flächen brauchen ${p.min}:1.${p.to ? ` Vorschlag: ${p.to} (Helligkeit angepasst).` : ""}`
        : `${p.color} (${p.hex}) has ${p.ratio}:1 against the ${mode} ${surface}; lines and shapes need ${p.min}:1.${p.to ? ` Use ${p.to} (lightness adjusted).` : ""}`
    }
    case "similar":
    case "cvd-similar": {
      const vision = w.vision[p.vision as Vision]
      const neighbours = p.neighbour ? (de ? " (Nachbarn)" : " (neighbours)") : ""
      if (de) {
        const tip = p.to
          ? ` Vorschlag: ${p.b} als ${p.to} (Helligkeit angepasst)${p.neighbour ? " oder andere Reihenfolge" : ""}.`
          : p.neighbour
            ? " Vorschlag: andere Reihenfolge oder anderer Farbton."
            : " Vorschlag: anderer Farbton."
        return `${p.a} und ${p.b}${neighbours} sind im Modus ${mode} bei ${vision} schwer zu unterscheiden: Abstand ${n(p.distance)}, nötig sind ${n(p.min)}.${tip}`
      }
      const tip = p.to
        ? ` Make ${p.b} ${p.to} (lightness adjusted)${p.neighbour ? " or reorder" : ""}.`
        : p.neighbour
          ? " Reorder or pick another hue."
          : " Pick another hue."
      return `${p.a} and ${p.b}${neighbours} are hard to tell apart with ${vision} in ${mode} mode: distance ${p.distance}, needs ${p.min}.${tip}`
    }
    case "reorder":
      return de
        ? `In dieser Reihenfolge liegen Nachbarn weiter auseinander: ${p.order}.`
        : `Neighbours stay further apart in this order: ${p.order}.`
    case "import-invalid":
      return de
        ? `${p.name} ist keine lesbare Farbe (${p.value}) und wird übersprungen.`
        : `${p.name} is not a readable colour (${p.value}); skipped.`
    case "import-alias":
      return de
        ? `Der Verweis ${p.ref} in ${p.name} führt ins Leere oder im Kreis und wird übersprungen.`
        : `The alias ${p.ref} in ${p.name} does not resolve (missing or circular); skipped.`
    case "import-unknown":
      return de ? `Die Farbe ${p.value} ist unbekannt und wird übersprungen.` : `Unknown colour ${p.value}; skipped.`
    case "import-empty":
      return de
        ? "In der Eingabe steht keine lesbare Farbe. Gezeigt wird die Standardpalette."
        : "The input holds no readable colour; showing the default palette."
    case "import-json":
      return de ? `Das JSON lässt sich nicht lesen: ${p.error}` : `The JSON cannot be read: ${p.error}`
    case "import-derived": {
      const part = (item: string) => {
        if (item === "dark") return w.darkMode
        const [modeName, key] = item.split(".")
        return `${w.part[key] ?? key} (${w.mode[modeName as ThemeMode] ?? modeName})`
      }
      const list = String(p.parts).split(", ").map(part).join(", ")
      return de ? `Ergänzt, weil die Eingabe sie nicht enthält: ${list}.` : `Derived because the input does not have them: ${list}.`
    }
    default:
      return warning.code
  }
}

/** A warning with its English message. */
export function make(
  level: WarningLevel,
  code: string,
  params: Record<string, string | number>,
  mode?: ThemeMode,
  fix?: PaletteFix
): PaletteWarning {
  return {
    level,
    code,
    ...(mode ? { mode } : {}),
    params,
    message: paletteWarningText({ code, mode, params }, "en"),
    ...(fix ? { fix } : {}),
  }
}
