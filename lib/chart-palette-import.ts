/**
 * Palette importers: one chart theme (light and dark) plus warnings, from whatever your design system has.
 * - shadcn/ui or tweakcn CSS: `:root { --chart-1: …; --background: … }` and `.dark { … }`, also inside @layer,
 *   with `[data-theme=dark]` or `@media (prefers-color-scheme: dark)`; oklch, hsl, hex and the shadcn v3 triple
 * - Tailwind: colour names ("blue-500, emerald-500") or a `@theme { --color-*: … }` block
 * - design tokens JSON (W3C format, Figma variables, Tokens Studio): `{ "$type": "color", "$value": … }`,
 *   aliases `{color.brand.500}`, modes as top-level sets (light / dark) or per token in `$extensions`
 * - plain lists of hex, rgb, hsl or oklch values
 * Every importer completes what is missing (`completeTheme`) and runs the checks (`checkTheme`).
 */
import { findColors, oklchToHex, parseColor } from "@/lib/chart-color"
import {
  checkTheme,
  completeTheme,
  make,
  semanticRoles,
  type ChartTheme,
  type PaletteWarning,
  type PartialChartTheme,
  type PartialModeTheme,
  type SemanticRole,
  type ThemeMode,
} from "@/lib/chart-palette"
import { tailwindColors, tailwindSteps } from "@/lib/tailwind-colors"

export type ImportFormat = "shadcn" | "tailwind" | "tokens" | "list"

export type ImportResult = {
  theme: ChartTheme
  warnings: PaletteWarning[]
  /** What the input held, before completion: shows which colours came from the input. */
  found: PartialChartTheme
}

export type ImportOptions = {
  /** Run `checkTheme` on the result (default true). */
  check?: boolean
  name?: string
}

const baseKeys = ["background", "card", "foreground", "muted", "border", "primary", "destructive"] as const
type BaseKey = (typeof baseKeys)[number]

const hasAny = (mode?: PartialModeTheme) =>
  !!mode &&
  Object.values(mode).some((value) =>
    Array.isArray(value) ? value.length : value && typeof value === "object" ? Object.keys(value).length : !!value
  )

function finish(found: PartialChartTheme, warnings: PaletteWarning[], options: ImportOptions): ImportResult {
  if (!hasAny(found.light) && !hasAny(found.dark)) warnings.push(make("warning", "import-empty", {}))
  // only dark given: use its colours for light too; completion fits them to the light background
  if (!hasAny(found.light) && hasAny(found.dark)) {
    found = { ...found, light: { categorical: found.dark!.categorical, roles: found.dark!.roles, primary: found.dark!.primary } }
  }
  const { theme, derived } = completeTheme({ ...found, name: options.name ?? found.name })
  const parts = [...new Set(derived)]
  if (parts.length && (hasAny(found.light) || hasAny(found.dark))) {
    warnings.push(make("info", "import-derived", { parts: parts.join(", ") }))
  }
  return { theme, warnings: options.check === false ? warnings : [...warnings, ...checkTheme(theme)], found }
}

const sorted = (items: [number, string][]) => items.sort((a, b) => a[0] - b[0]).map((item) => item[1])

// ---- CSS variables ----------------------------------------------------------------------------------------------

type CssBlock = { selector: string; media: string; variables: Record<string, string> }

/** The custom properties of every rule block, with the @media around it; comments removed. */
export function cssBlocks(css: string): CssBlock[] {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, "")
  const blocks: CssBlock[] = []
  const heads: string[] = []
  const parents: (CssBlock | null)[] = []
  let current: CssBlock | null = null
  let buffer = ""

  const declaration = (text: string, into: Record<string, string>) => {
    const match = /^\s*(--[\w-]+)\s*:\s*([\s\S]+?)\s*$/.exec(text)
    if (match) into[match[1]] = match[2]
  }

  for (const char of source) {
    if (char === "{") {
      const head = buffer.trim()
      buffer = ""
      heads.push(head)
      parents.push(current)
      current = head.startsWith("@")
        ? null
        : { selector: head, media: heads.filter((item) => item.startsWith("@media")).join(" "), variables: {} }
      if (current) blocks.push(current)
    } else if (char === "}") {
      if (current) declaration(buffer, current.variables)
      buffer = ""
      heads.pop()
      current = parents.pop() ?? null
    } else if (char === ";" && current) {
      declaration(buffer, current.variables)
      buffer = ""
    } else buffer += char
  }
  return blocks
}

const isDark = (selector: string, media: string) =>
  /\.dark\b|\[data-theme=["']?dark|\[data-mode=["']?dark|\[data-color-scheme=["']?dark/.test(selector) ||
  /prefers-color-scheme:\s*dark/.test(media)
const isRoot = (selector: string) =>
  /(^|,)\s*(:root|html|:host|\[data-theme=["']?light["']?\]|\.light)\s*(,|$)/.test(selector)

/** The chart and base colours of one block; variable names may carry a prefix such as `--color-`. */
function modeFromVariables(
  variables: Record<string, string>,
  prefix: string,
  warnings: PaletteWarning[],
  mode: ThemeMode
): PartialModeTheme {
  const theme: PartialModeTheme = {}
  const categorical: [number, string][] = []
  const sequential: [number, string][] = []
  const diverging: [number, string][] = []
  const roles: Partial<Record<SemanticRole, string>> = {}

  for (const [variable, value] of Object.entries(variables)) {
    if (!variable.startsWith(prefix)) continue
    const name = variable.slice(prefix.length)
    if (!/^chart-/.test(name) && !(baseKeys as readonly string[]).includes(name)) continue
    if (/var\(/.test(value)) continue
    const hex = parseColor(value)
    if (!hex) {
      warnings.push(make("warning", "import-invalid", { name: variable, value }, mode))
      continue
    }
    let match: RegExpExecArray | null
    if ((match = /^chart-(\d+)$/.exec(name))) categorical.push([+match[1], hex])
    else if ((match = /^chart-seq-(\d+)$/.exec(name))) sequential.push([+match[1], hex])
    else if ((match = /^chart-div-(\d+)$/.exec(name))) diverging.push([+match[1], hex])
    else if ((match = /^chart-([a-z]+)$/.exec(name)) && (semanticRoles as readonly string[]).includes(match[1])) {
      roles[match[1] as SemanticRole] = hex
    } else if ((baseKeys as readonly string[]).includes(name)) theme[name as BaseKey] = hex
  }

  if (categorical.length) theme.categorical = sorted(categorical)
  if (sequential.length) theme.sequential = sorted(sequential)
  if (diverging.length) theme.diverging = sorted(diverging)
  if (Object.keys(roles).length) theme.roles = roles
  return theme
}

/** A shadcn/ui or tweakcn theme: the `:root` (light) and `.dark` blocks, in any colour notation shadcn uses. */
export function importShadcnCss(css: string, options: ImportOptions = {}): ImportResult {
  const warnings: PaletteWarning[] = []
  const light: Record<string, string> = {}
  const dark: Record<string, string> = {}
  for (const block of cssBlocks(/\{/.test(css) ? css : `:root {${css}}`)) {
    if (isDark(block.selector, block.media)) Object.assign(dark, block.variables)
    else if (isRoot(block.selector)) Object.assign(light, block.variables)
  }
  return finish(
    {
      light: modeFromVariables(light, "--", warnings, "light"),
      dark: modeFromVariables(dark, "--", warnings, "dark"),
    },
    warnings,
    options
  )
}

// ---- Tailwind ---------------------------------------------------------------------------------------------------

/** A Tailwind colour name ("blue-500", "slate-950", "white", also "bg-blue-500") as hex, or null. */
export function tailwindColor(name: string): string | null {
  const text = name
    .trim()
    .toLowerCase()
    .replace(/^(bg|text|fill|stroke|border)-/, "")
  if (text === "white") return "#ffffff"
  if (text === "black") return "#000000"
  const match = /^([a-z]+)-(\d+)$/.exec(text)
  if (!match) return null
  const scale = tailwindColors[match[1]]
  const index = (tailwindSteps as readonly number[]).indexOf(+match[2])
  if (!scale || index < 0) return null
  // greys have no hue: Tailwind writes "none"
  return parseColor(`oklch(${scale[index].replace("none", "0")})`)
}

/** The dark-mode partner of a Tailwind name: 500 and darker go two steps lighter ("blue-600" to "blue-400"). */
function tailwindDarkPartner(name: string): string | null {
  const match = /^([a-z]+)-(\d+)$/.exec(name.trim().toLowerCase())
  if (!match) return null
  const index = (tailwindSteps as readonly number[]).indexOf(+match[2])
  const partner = index >= 5 ? Math.max(4, index - 2) : index
  return tailwindColor(`${match[1]}-${tailwindSteps[partner]}`)
}

/**
 * Tailwind colour names (separated by commas, spaces or lines) or a `@theme { --color-*: … }` block. Names: light
 * mode uses them as given, dark mode the partner shade. `@theme`: `--color-chart-N` and `--color-background` map by
 * name; otherwise every colour family with a 500 shade becomes one series colour, and a family named brand or
 * primary gives the sequential ramp.
 */
export function importTailwind(input: string | string[], options: ImportOptions = {}): ImportResult {
  const warnings: PaletteWarning[] = []
  const text = Array.isArray(input) ? input.join(",") : input

  if (/@theme\b|--color-/.test(text)) {
    const variables: Record<string, string> = {}
    for (const match of text.matchAll(/(--color-[\w-]+)\s*:\s*([^;}]+)/g)) variables[match[1]] ??= match[2].trim()
    const light = modeFromVariables(variables, "--color-", warnings, "light")
    if (!light.categorical?.length) {
      const families = new Map<string, Map<number, string>>()
      for (const [variable, value] of Object.entries(variables)) {
        const match = /^--color-([a-z][\w-]*?)-(\d{2,3})$/.exec(variable)
        if (!match) continue
        const hex = parseColor(value)
        if (!hex) {
          warnings.push(make("warning", "import-invalid", { name: variable, value }))
          continue
        }
        if (!families.has(match[1])) families.set(match[1], new Map())
        families.get(match[1])!.set(+match[2], hex)
      }
      const pick = (family: Map<number, string>, step: number) =>
        family.get(step) ?? [...family.entries()].sort((a, b) => Math.abs(a[0] - step) - Math.abs(b[0] - step))[0]?.[1]
      const colors = [...families.values()].map((family) => pick(family, 500)).filter(Boolean) as string[]
      if (colors.length) light.categorical = colors
      const brand = families.get("brand") ?? families.get("primary")
      if (brand) {
        light.sequential = sorted([...brand.entries()])
        light.roles = { ...light.roles, brand: pick(brand, 600) }
      }
    }
    return finish({ light }, warnings, options)
  }

  const lightColors: string[] = []
  const darkColors: string[] = []
  for (const name of text.split(/[\s,;]+/).filter(Boolean)) {
    const hex = tailwindColor(name)
    if (!hex) {
      warnings.push(make("warning", "import-unknown", { value: name }))
      continue
    }
    lightColors.push(hex)
    darkColors.push(tailwindDarkPartner(name) ?? hex)
  }
  return finish(
    lightColors.length ? { light: { categorical: lightColors }, dark: { categorical: darkColors } } : {},
    warnings,
    options
  )
}

// ---- design tokens ----------------------------------------------------------------------------------------------

type TokenNode = { [key: string]: unknown }
type FlatToken = { path: string; type?: string; value: unknown; modes?: Record<string, unknown> }

const isToken = (node: TokenNode) => "$value" in node || ("value" in node && ("type" in node || typeof node.value === "string"))

/** Every token of a tree with its dotted path. Groups pass `$type` down; Tokens Studio's `value` / `type` count too. */
function flatten(node: unknown, path: string[] = [], inherited?: string, into: FlatToken[] = []): FlatToken[] {
  if (!node || typeof node !== "object") return into
  const item = node as TokenNode
  const type = (item.$type ?? (isToken(item) ? item.type : undefined) ?? inherited) as string | undefined
  if (isToken(item)) {
    const extensions = item.$extensions as TokenNode | undefined
    const modes = (extensions?.mode ??
      extensions?.modes ??
      (extensions?.["com.figma"] as TokenNode | undefined)?.modes) as Record<string, unknown> | undefined
    into.push({ path: path.join("."), type, value: item.$value ?? item.value, ...(modes && typeof modes === "object" ? { modes } : {}) })
    return into
  }
  for (const [key, value] of Object.entries(item)) if (!key.startsWith("$")) flatten(value, [...path, key], type, into)
  return into
}

/** A token colour: a CSS string or the object form `{ colorSpace, components, hex }`. */
function tokenColor(value: unknown): string | null {
  if (typeof value === "string") return parseColor(value)
  if (value && typeof value === "object") {
    const color = value as { hex?: string; colorSpace?: string; components?: number[] }
    if (color.hex) return parseColor(color.hex)
    if (Array.isArray(color.components) && color.components.length >= 3) {
      const [a, b, c] = color.components
      if (!color.colorSpace || color.colorSpace === "srgb") return parseColor(`rgb(${a * 255} ${b * 255} ${c * 255})`)
      if (color.colorSpace === "oklch") return oklchToHex({ l: a, c: b, h: c })
      if (color.colorSpace === "hsl") return parseColor(`hsl(${a} ${b}% ${c}%)`)
    }
  }
  return null
}

const darkMode = /(^|[^a-z])dark([^a-z]|$)|night/i
const lightMode = /(^|[^a-z])light([^a-z]|$)|day/i

type TokenRole =
  | { kind: "categorical" | "sequential" | "diverging"; index: number }
  | { kind: "base"; key: BaseKey }
  | { kind: "role"; role: SemanticRole }

/** What a token stands for, read from the last segments of its name. */
function roleOfPath(path: string): TokenRole | null {
  const text = path.toLowerCase()
  const segments = text.split(/[./]/)
  let match: RegExpExecArray | null
  if ((match = /(?:^|[.\-/])chart[.\-/_]?(?:seq|sequential)[.\-/_]?(\d+)$/.exec(text))) return { kind: "sequential", index: +match[1] }
  if ((match = /(?:^|[.\-/])chart[.\-/_]?(?:div|diverging)[.\-/_]?(\d+)$/.exec(text))) return { kind: "diverging", index: +match[1] }
  if ((match = /(?:^|[.\-/])(?:chart|data|series|categorical)[.\-/_]?(\d+)$/.exec(text))) return { kind: "categorical", index: +match[1] }
  const name = segments.slice(-2).join("-")
  if (/(^|-)card$/.test(name)) return { kind: "base", key: "card" }
  if (/(^|-)(background|bg|surface|canvas)$/.test(name) && !/foreground/.test(name)) return { kind: "base", key: "background" }
  if (/(^|-)(foreground|fg|text|on-background)$/.test(name)) return { kind: "base", key: "foreground" }
  if (/(^|-)border$/.test(name)) return { kind: "base", key: "border" }
  if (/(^|-)(destructive|danger|error)$/.test(name)) return { kind: "base", key: "destructive" }
  if (/(^|-)primary$/.test(name)) return { kind: "base", key: "primary" }
  if (/(^|-)(success|positive)$/.test(name)) return { kind: "role", role: "positive" }
  if (/(^|-)negative$/.test(name)) return { kind: "role", role: "negative" }
  if (/(^|-)(warning|highlight)$/.test(name)) return { kind: "role", role: "highlight" }
  if (/(^|-)neutral$/.test(name)) return { kind: "role", role: "neutral" }
  if (/(^|-)muted$/.test(name)) return { kind: "base", key: "muted" }
  if (/(^|-)brand$/.test(name)) return { kind: "role", role: "brand" }
  return null
}

/**
 * Design tokens JSON (W3C format, Figma variables export, Tokens Studio). Modes are top-level sets whose name
 * says light or dark (other sets are shared), or per token in `$extensions.mode`. Aliases `{group.token}` resolve
 * across all sets. Tokens map by name: chart-N, data-N or series-N (series colours), chart-seq-N, chart-div-N,
 * background, card, foreground, muted, border, primary, destructive / danger / error, success / positive,
 * warning / highlight, neutral, brand. A brand or primary scale (50 to 950) gives the sequential ramp.
 */
export function importDesignTokens(json: string | object, options: ImportOptions = {}): ImportResult {
  const warnings: PaletteWarning[] = []
  let root: TokenNode
  try {
    root = (typeof json === "string" ? JSON.parse(json) : json) as TokenNode
  } catch (error) {
    warnings.push(make("error", "import-json", { error: (error as Error).message }))
    return finish({}, warnings, options)
  }
  if (!root || typeof root !== "object") return finish({}, warnings, options)

  const top = Object.fromEntries(Object.entries(root).filter(([key]) => !key.startsWith("$"))) as Record<string, unknown>
  const container =
    top.modes && typeof top.modes === "object" && Object.keys(top).length === 1 ? (top.modes as Record<string, unknown>) : top
  const sets = Object.keys(container)
  const darkSet = sets.find((name) => darkMode.test(name))
  const lightSet = sets.find((name) => lightMode.test(name))
  const shared = sets.filter((name) => name !== darkSet && name !== lightSet)
  const tokensOf = (names: string[]) => names.flatMap((name) => flatten(container[name]))

  // aliases: paths with and without the set name, so {color.brand.500} finds global.color.brand.500
  const lookupFor = (modeSet?: string) => {
    const map = new Map<string, FlatToken>()
    for (const name of shared) for (const token of flatten(container[name])) map.set(token.path, token)
    if (modeSet) for (const token of flatten(container[modeSet])) map.set(token.path, token)
    for (const name of shared) for (const token of flatten(container[name], [name])) map.set(token.path, token)
    return map
  }

  const resolve = (value: unknown, lookup: Map<string, FlatToken>, mode: string | undefined, name: string, seen = new Set<string>()): unknown => {
    if (typeof value !== "string") return value
    const match = /^\{([^}]+)\}$/.exec(value.trim())
    if (!match) return value
    const target = lookup.get(match[1])
    if (!target || seen.has(match[1])) {
      warnings.push(make("warning", "import-alias", { name, ref: value }))
      return undefined
    }
    seen.add(match[1])
    return resolve(mode && target.modes?.[mode] !== undefined ? target.modes[mode] : target.value, lookup, mode, name, seen)
  }

  const build = (tokens: FlatToken[], lookup: Map<string, FlatToken>, tokenMode: string | undefined, mode: ThemeMode) => {
    const theme: PartialModeTheme = {}
    const categorical: [number, string][] = []
    const sequential: [number, string][] = []
    const diverging: [number, string][] = []
    const scales = new Map<string, [number, string][]>()
    const roles: Partial<Record<SemanticRole, string>> = {}

    for (const token of tokens) {
      if (token.type && token.type !== "color") continue
      const raw = tokenMode && token.modes?.[tokenMode] !== undefined ? token.modes[tokenMode] : token.value
      const value = resolve(raw, lookup, tokenMode, token.path)
      if (value === undefined) continue
      const hex = tokenColor(value)
      if (!hex) {
        if (token.type === "color") {
          warnings.push(make("warning", "import-invalid", { name: token.path, value: typeof value === "string" ? value : JSON.stringify(value) }, mode))
        }
        continue
      }
      const scale = /(?:^|\.)(brand|primary)[.\-/](\d{2,3})$/i.exec(token.path)
      if (scale) {
        const key = scale[1].toLowerCase()
        if (!scales.has(key)) scales.set(key, [])
        scales.get(key)!.push([+scale[2], hex])
        continue
      }
      const role = roleOfPath(token.path)
      if (!role) continue
      if (role.kind === "categorical") categorical.push([role.index, hex])
      else if (role.kind === "sequential") sequential.push([role.index, hex])
      else if (role.kind === "diverging") diverging.push([role.index, hex])
      else if (role.kind === "base") theme[role.key] = hex
      else if (role.kind === "role") roles[role.role] = hex
    }

    if (categorical.length) theme.categorical = sorted(categorical)
    if (diverging.length) theme.diverging = sorted(diverging)
    const scale = scales.get("brand") ?? scales.get("primary")
    if (sequential.length) theme.sequential = sorted(sequential)
    else if (scale && scale.length >= 3) theme.sequential = mode === "light" ? sorted(scale) : sorted(scale).reverse()
    if (scale && !roles.brand) {
      const target = mode === "light" ? 600 : 400
      roles.brand = scale.slice().sort((a, b) => Math.abs(a[0] - target) - Math.abs(b[0] - target))[0][1]
    }
    if (Object.keys(roles).length) theme.roles = roles
    return theme
  }

  const found: PartialChartTheme = {}
  if (darkSet || lightSet) {
    found.light = build([...tokensOf(shared), ...(lightSet ? tokensOf([lightSet]) : [])], lookupFor(lightSet), undefined, "light")
    if (darkSet) found.dark = build([...tokensOf(shared), ...tokensOf([darkSet])], lookupFor(darkSet), undefined, "dark")
  } else {
    const all = flatten(root)
    const lookup = new Map(all.map((token) => [token.path, token]))
    const modes = [...new Set(all.flatMap((token) => Object.keys(token.modes ?? {})))]
    const light = modes.find((name) => lightMode.test(name)) ?? modes.find((name) => !darkMode.test(name))
    const dark = modes.find((name) => darkMode.test(name))
    found.light = build(all, lookup, light, "light")
    if (dark) found.dark = build(all, lookup, dark, "dark")
  }
  return finish(found, warnings, options)
}

// ---- plain lists ------------------------------------------------------------------------------------------------

/**
 * A plain list of colours (hex, rgb, hsl, oklch; separated by anything). A part after a line "dark:" is dark
 * mode; without one, dark mode is derived.
 */
export function importColorList(input: string | string[], options: ImportOptions = {}): ImportResult {
  const warnings: PaletteWarning[] = []
  let lightText = Array.isArray(input) ? input.join("\n") : input
  let darkText: string | undefined
  const split = /^\s*dark\s*:?\s*$/im.exec(lightText)
  if (split) {
    darkText = lightText.slice(split.index + split[0].length)
    lightText = lightText.slice(0, split.index)
  }

  const read = (text: string) => {
    for (const word of text.replace(/\b(?:rgba?|hsla?|oklch|oklab)\([^)]*\)/g, " ").split(/[\s,;]+/).filter(Boolean)) {
      if (/^light:?$|^dark:?$/i.test(word) || /^#[0-9a-f]{3,8}$/i.test(word)) continue
      warnings.push(make("warning", "import-unknown", { value: word }))
    }
    const colors: string[] = []
    for (const color of findColors(text)) {
      const hex = parseColor(color)
      if (hex) colors.push(hex)
      else warnings.push(make("warning", "import-unknown", { value: color }))
    }
    return colors
  }

  const light = read(lightText)
  const dark = darkText !== undefined ? read(darkText) : []
  return finish(
    { ...(light.length ? { light: { categorical: light } } : {}), ...(dark.length ? { dark: { categorical: dark } } : {}) },
    warnings,
    options
  )
}

// ---- one entry for all ------------------------------------------------------------------------------------------

/** A guess of the format: JSON is design tokens, CSS with blocks is shadcn, `@theme` or colour names is Tailwind. */
export function detectFormat(text: string): ImportFormat {
  const trimmed = text.trim()
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) return "tokens"
  // tweakcn exports carry an @theme inline block next to :root and .dark: the blocks decide
  if (/(:root|\.dark|html)\s*\{/.test(trimmed)) return "shadcn"
  if (/@theme\b/.test(trimmed)) return "tailwind"
  if (/[:.\w\]-]\s*\{[\s\S]*--[\w-]+\s*:/.test(trimmed) || /^--[\w-]+\s*:/m.test(trimmed)) return "shadcn"
  const words = trimmed.split(/[\s,;]+/).filter(Boolean)
  if (words.length && words.filter((word) => tailwindColor(word)).length >= words.length / 2) return "tailwind"
  return "list"
}

/** Imports any of the formats; `format` defaults to `detectFormat(text)`. */
export function importPalette(text: string, format: ImportFormat = detectFormat(text), options: ImportOptions = {}): ImportResult {
  if (format === "shadcn") return importShadcnCss(text, options)
  if (format === "tailwind") return importTailwind(text, options)
  if (format === "tokens") return importDesignTokens(text, options)
  return importColorList(text, options)
}
