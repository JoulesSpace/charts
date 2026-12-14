/** Small scale helpers shared by the animated charts: round ticks, zero-based domains, text width estimates. */

/** About `count` round values covering low..high (1, 2, 2.5 or 5 times a power of ten). */
export function niceTicks(low: number, high: number, count = 5): number[] {
  if (!Number.isFinite(low) || !Number.isFinite(high)) return []
  if (high < low) [low, high] = [high, low]
  if (high === low) return [low]
  const raw = (high - low) / Math.max(1, count)
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * power).find((value) => value >= raw) ?? 10 * power
  const ticks: number[] = []
  const start = Math.ceil(low / step - 1e-9) * step
  for (let index = 0; start + index * step <= high + step * 1e-9; index++) ticks.push(+(start + index * step).toFixed(10))
  return ticks
}

/** The top of one zero-based scale for every value: the largest value, rounded up to a round tick. */
export function niceMax(values: readonly number[], count = 5): number {
  const finite = values.filter((value) => Number.isFinite(value))
  const max = finite.length ? Math.max(0, ...finite) : 0
  if (max <= 0) return 1
  const ticks = niceTicks(0, max, count)
  const step = ticks.length > 1 ? ticks[1] - ticks[0] : max
  return Math.ceil(max / step - 1e-9) * step
}

/** A rough width of a text line: 0.58 em per character, enough to reserve room for labels. */
export const textWidth = (text: string, size: number) => text.length * size * 0.58

/** A number or undefined: null, empty and non-numbers become undefined. */
export const numberOrUndefined = (value: unknown): number | undefined => {
  if (value === null || value === undefined || value === "") return undefined
  const number = typeof value === "number" ? value : Number(value)
  return Number.isFinite(number) ? number : undefined
}

const plainFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 })

/** The default number format of the animated charts: en-US, whole numbers, so frames are the same everywhere. */
export const defaultNumberFormat = (value: number) => plainFormat.format(value)

/** True when every label is a whole number (years): then the label can count up as a number. */
export const labelsAreNumbers = (labels: readonly string[]) => labels.length > 0 && labels.every((label) => /^-?\d+$/.test(label.trim()))
