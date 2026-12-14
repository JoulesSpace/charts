/**
 * Downsampling of long series: which points of a sorted series to keep so the line still looks the same.
 *
 * - `lttb`: Largest-Triangle-Three-Buckets (Steinarsson 2013): one point per bucket of equal count, the one that
 *   spans the largest triangle with its neighbours. Keeps the shape, the default for lines and areas.
 * - `minmax`: the lowest and the highest point of every bucket of equal width on the x axis. Keeps every spike, two
 *   points per bucket.
 * - `mean`: one point per bucket of equal width: the first x of the bucket and the mean of the values (`meanBuckets`;
 *   with `envelope` also how far the lowest and highest value lie below and above it).
 * - `stride`: every k-th point, for scatter charts.
 *
 * Inputs are typed arrays: `x` sorted ascending, `y` with NaN for missing values. The Python package runs the same
 * arithmetic in the same order, so both keep the same points.
 */

/** Indices of the points LTTB keeps, `threshold` at most (first and last always). */
export function lttbIndices(x: ArrayLike<number>, y: ArrayLike<number>, threshold: number): number[] {
  const n = x.length
  if (threshold >= n || threshold < 3) return Array.from({ length: n }, (_, i) => i)
  const kept = [0]
  const every = (n - 2) / (threshold - 2)
  let a = 0
  for (let i = 0; i < threshold - 2; i++) {
    // the average of the next bucket is the third corner of the triangle
    const avgStart = Math.floor((i + 1) * every) + 1
    const avgEnd = Math.min(Math.floor((i + 2) * every) + 1, n)
    let avgX = 0
    let avgY = 0
    let count = 0
    for (let j = avgStart; j < avgEnd; j++) {
      if (y[j] !== y[j]) continue
      avgX += x[j]
      avgY += y[j]
      count++
    }
    const ax = x[a]
    const ay = y[a]
    if (count > 0) {
      avgX /= count
      avgY /= count
    } else {
      avgX = x[Math.min(avgStart, n - 1)]
      avgY = ay
    }
    const from = Math.floor(i * every) + 1
    const to = Math.floor((i + 1) * every) + 1
    let best = from
    let bestArea = -1
    for (let j = from; j < to; j++) {
      const area = Math.abs((ax - avgX) * (y[j] - ay) - (ax - x[j]) * (avgY - ay)) * 0.5
      if (area > bestArea) {
        bestArea = area
        best = j
      }
    }
    kept.push(best)
    a = best
  }
  kept.push(n - 1)
  return kept
}

/** The bucket of every point when `[x[0], x[n-1]]` is cut into `buckets` parts of equal width. */
function bucketOf(x: ArrayLike<number>, buckets: number): (value: number) => number {
  const lo = x[0]
  const span = x[x.length - 1] - lo
  return (value) => (span > 0 ? Math.min(buckets - 1, Math.floor(((value - lo) / span) * buckets)) : 0)
}

/** Indices of the lowest and highest point of every bucket of equal width, plus the first and last point. */
export function minmaxIndices(x: ArrayLike<number>, y: ArrayLike<number>, threshold: number): number[] {
  const n = x.length
  if (threshold >= n || threshold < 4) return Array.from({ length: n }, (_, i) => i)
  const buckets = Math.floor((threshold - 2) / 2)
  const bucket = bucketOf(x, buckets)
  const lo = new Int32Array(buckets).fill(-1)
  const hi = new Int32Array(buckets).fill(-1)
  for (let i = 0; i < n; i++) {
    const v = y[i]
    if (v !== v) continue
    const b = bucket(x[i])
    if (lo[b] < 0 || v < y[lo[b]]) lo[b] = i
    if (hi[b] < 0 || v > y[hi[b]]) hi[b] = i
  }
  const kept = new Set<number>([0, n - 1])
  for (let b = 0; b < buckets; b++) {
    if (lo[b] >= 0) kept.add(lo[b])
    if (hi[b] >= 0) kept.add(hi[b])
  }
  return [...kept].sort((p, q) => p - q)
}

/** Every k-th index so at most `threshold` remain. */
export function strideIndices(n: number, threshold: number): number[] {
  if (threshold >= n || threshold < 1) return Array.from({ length: n }, (_, i) => i)
  const step = Math.ceil(n / threshold)
  const kept: number[] = []
  for (let i = 0; i < n; i += step) kept.push(i)
  return kept
}

/** One bucket of `meanBuckets`: the index of its first point, and per series the mean, lowest and highest value. */
export type MeanBucket = { first: number; mean: (number | null)[]; min: (number | null)[]; max: (number | null)[] }

/** Buckets of equal width with the mean (and range) of every series. */
export function meanBuckets(x: ArrayLike<number>, ys: ArrayLike<number>[], buckets: number): MeanBucket[] {
  const n = x.length
  if (n === 0) return []
  const bucket = bucketOf(x, Math.max(1, buckets))
  const out: MeanBucket[] = []
  let current = -1
  let sums: number[] = []
  let counts: number[] = []
  let mins: number[] = []
  let maxs: number[] = []
  const flush = () => {
    const last = out[out.length - 1]
    last.mean = sums.map((s, k) => (counts[k] > 0 ? s / counts[k] : null))
    last.min = mins.map((m, k) => (counts[k] > 0 ? m : null))
    last.max = maxs.map((m, k) => (counts[k] > 0 ? m : null))
  }
  for (let i = 0; i < n; i++) {
    const b = bucket(x[i])
    if (b !== current) {
      if (out.length) flush()
      out.push({ first: i, mean: [], min: [], max: [] })
      current = b
      sums = ys.map(() => 0)
      counts = ys.map(() => 0)
      mins = ys.map(() => Infinity)
      maxs = ys.map(() => -Infinity)
    }
    for (let k = 0; k < ys.length; k++) {
      const v = ys[k][i]
      if (v !== v) continue
      sums[k] += v
      counts[k]++
      if (v < mins[k]) mins[k] = v
      if (v > maxs[k]) maxs[k] = v
    }
  }
  flush()
  return out
}

/** Indices kept by LTTB or min-max for several series at once: the union, in order. */
export function seriesIndices(method: "lttb" | "minmax", x: ArrayLike<number>, ys: ArrayLike<number>[], threshold: number): number[] {
  const pick = method === "lttb" ? lttbIndices : minmaxIndices
  if (ys.length === 1) return pick(x, ys[0], threshold)
  // share the budget between the series, then merge
  const each = Math.max(method === "lttb" ? 3 : 4, Math.floor(threshold / ys.length))
  const kept = new Set<number>()
  for (const y of ys) for (const i of pick(x, y, each)) kept.add(i)
  return [...kept].sort((p, q) => p - q)
}
