/**
 * A stable colour per series name: "Revenue" gets the same chart colour in every chart that shares a registry,
 * whatever order the series come in. Plain TypeScript: no DOM and no React.
 *
 *   const colors = createSeriesColors({ overrides: { costs: "muted" } })
 *   const config = colors.config({ revenue: "Revenue", costs: "Costs" })
 *   // { revenue: { label: "Revenue", color: "var(--chart-3)" }, costs: { label: "Costs", color: "var(--chart-muted, …)" } }
 */

/** What a series can name as its colour: a categorical slot or a semantic role. */
export type SeriesColorToken =
  | `chart-${number}`
  | "brand"
  | "positive"
  | "negative"
  | "neutral"
  | "highlight"
  | "muted"

const roles = new Set(["brand", "positive", "negative", "neutral", "highlight", "muted"])

export function isSeriesColorToken(value: unknown): value is SeriesColorToken {
  return typeof value === "string" && (roles.has(value) || /^chart-\d+$/.test(value))
}

/**
 * A token as CSS. `chart-1..5` are shadcn/ui's tokens; higher slots and the roles read the extended palette
 * variables (`themeToCss` writes them) and fall back to shadcn/ui tokens where a theme lacks them.
 */
export function seriesColorCss(token: SeriesColorToken): string {
  switch (token) {
    case "brand":
      return "var(--chart-brand, var(--primary))"
    case "positive":
      return "var(--chart-positive, var(--chart-3))"
    case "negative":
      return "var(--chart-negative, var(--destructive))"
    case "neutral":
      return "var(--chart-neutral, var(--muted-foreground))"
    case "highlight":
      return "var(--chart-highlight, var(--chart-4))"
    case "muted":
      return "var(--chart-muted, color-mix(in oklab, var(--muted-foreground) 45%, var(--background)))"
    default: {
      const slot = Number(token.slice(6))
      // beyond the five shadcn tokens: a darker step of one of them
      return slot <= 5 ? `var(--${token})` : `var(--${token}, color-mix(in oklab, var(--chart-${((slot - 1) % 5) + 1}) 65%, var(--foreground)))`
    }
  }
}

/** FNV-1a, 32 bit: the same number for the same text on every machine and run. */
export function hashName(text: string): number {
  let hash = 0x811c9dc5
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash >>> 0
}

/** The colour token of one name on its own, without a registry: always the same slot for the same name. */
export function seriesColor(name: string, size = 5): SeriesColorToken {
  return `chart-${(hashName(name) % Math.max(1, size)) + 1}`
}

export type SeriesColors = {
  /** Number of categorical slots. */
  readonly size: number
  /**
   * The tokens of the series of one chart: fixed colours first, then remembered slots, then new slots (the
   * hash of the name, or the next free slot when another series of this chart has it). New names are remembered.
   */
  assign(names: readonly string[]): Record<string, SeriesColorToken>
  /** A `ChartConfig` for the series of one chart, from key to label. */
  config<TKey extends string>(labels: Record<TKey, string>): Record<TKey, { label: string; color: string }>
  /** Fix the colour of a name; wins over the automatic slot. */
  set(name: string, token: SeriesColorToken): void
  /** Every name the registry knows, with its token. */
  entries(): [string, SeriesColorToken][]
  /** Forget every name (fixed colours from the options stay). */
  reset(): void
}

export type SeriesColorOptions = {
  /** Categorical slots, 2 to 12 (default 5: shadcn/ui's `--chart-1..5`). */
  size?: number
  /** Fixed colours per name, for example `{ revenue: "brand", costs: "muted" }`. */
  overrides?: Record<string, SeriesColorToken>
}

/** A registry of series colours. Share one per page or app for "same name, same colour" across its charts. */
export function createSeriesColors({ size = 5, overrides = {} }: SeriesColorOptions = {}): SeriesColors {
  const count = Math.max(2, Math.min(12, Math.round(size)))
  const slots = new Map<string, number>()
  const fixed = new Map<string, SeriesColorToken>()
  const loadOverrides = () => {
    for (const [name, token] of Object.entries(overrides)) if (isSeriesColorToken(token)) fixed.set(name, token)
  }
  loadOverrides()
  const token = (slot: number): SeriesColorToken => `chart-${slot + 1}`

  const registry: SeriesColors = {
    size: count,
    assign(names) {
      const result: Record<string, SeriesColorToken> = {}
      const used = new Set<number>()
      for (const name of names) {
        const slot = slots.get(name)
        if (slot !== undefined && !fixed.has(name)) used.add(slot)
      }
      for (const name of names) {
        const own = fixed.get(name)
        if (own) {
          result[name] = own
          continue
        }
        let slot = slots.get(name)
        if (slot === undefined) {
          slot = hashName(name) % count
          for (let tries = 0; tries < count && used.has(slot); tries++) slot = (slot + 1) % count
          slots.set(name, slot)
        }
        used.add(slot)
        result[name] = token(slot)
      }
      return result
    },
    config(labels) {
      const keys = Object.keys(labels) as (keyof typeof labels)[]
      const tokens = registry.assign(keys as string[])
      return Object.fromEntries(
        keys.map((key) => [key, { label: labels[key], color: seriesColorCss(tokens[key as string]) }])
      ) as Record<keyof typeof labels, { label: string; color: string }>
    },
    set(name, value) {
      if (isSeriesColorToken(value)) fixed.set(name, value)
    },
    entries() {
      const names = new Set([...slots.keys(), ...fixed.keys()])
      return [...names].map((name) => [name, fixed.get(name) ?? token(slots.get(name)!)])
    },
    reset() {
      slots.clear()
      fixed.clear()
      loadOverrides()
    },
  }
  return registry
}
