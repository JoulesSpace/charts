/**
 * Zoom and pan round trips for long series: the client asks for the visible window at the detail its width can
 * show, the server answers with a payload for that window. This file holds the client logic without React:
 * window maths, clipping a payload to a window, a small cache that also serves a narrower window from a broader
 * answer when that answer has enough detail, and a store with debouncing, cancellation and "keep the old picture
 * while the new one loads". `useChartData` wraps it for React.
 *
 * A request travels as `?from=<a>&to=<b>&points=<n>` to a URL (points in time as ISO text, numbers as they are),
 * or as a `ChartDataRequest` to a function.
 */
import { formatIssue, type Issue } from "@/lib/core/catalogue"
import type { Locale } from "@/lib/core/data-types"
import { PayloadError } from "@/lib/core/payload/build"
import { checkPayload, payloadRows } from "@/lib/core/payload/read"
import { parseIsoTime } from "@/lib/core/payload/time"
import type { ChartDataRequest, ChartPayload, IndexValue, PayloadRow } from "@/lib/core/payload/types"

/** A window on the index axis as numbers (epoch milliseconds for points in time). */
export type NumericWindow = [number, number]

/** The index field of a payload and whether it holds points in time. */
export function indexOf(payload: ChartPayload): { key?: string; temporal: boolean } {
  const key = payload.encoding.index ?? payload.encoding.nameKey ?? payload.encoding.x
  if (typeof key !== "string") return { temporal: false }
  return { key, temporal: payload.meta.fields[key]?.type === "temporal" }
}

/** A position on the index axis as a number. */
export function indexNumber(value: IndexValue | null | undefined, temporal: boolean): number {
  if (typeof value === "number") return value
  if (typeof value !== "string") return Number.NaN
  return temporal ? (parseIsoTime(value) ?? Number.NaN) : Number(value)
}

const pairOf = (pair: readonly [IndexValue, IndexValue] | undefined, temporal: boolean): NumericWindow | undefined => {
  if (!pair) return undefined
  const a = indexNumber(pair[0], temporal)
  const b = indexNumber(pair[1], temporal)
  return Number.isFinite(a) && Number.isFinite(b) ? [Math.min(a, b), Math.max(a, b)] : undefined
}

/** The whole index range and the covered window of a payload, as numbers. */
export function payloadRange(payload: ChartPayload): { extent?: NumericWindow; window?: NumericWindow } {
  const { temporal } = indexOf(payload)
  return { extent: pairOf(payload.meta.extent, temporal), window: pairOf(payload.meta.window, temporal) }
}

/** Zoom by `factor` (below 1 zooms in) around a point given as a share of the window (0 left, 1 right). */
export function zoomWindow(window: NumericWindow, extent: NumericWindow, factor: number, center = 0.5): NumericWindow | null {
  const span = window[1] - window[0]
  const full = extent[1] - extent[0]
  const next = Math.max(full / 1e6, Math.min(full, span * factor))
  if (next >= full) return null
  const pivot = window[0] + span * center
  let from = pivot - next * center
  from = Math.max(extent[0], Math.min(extent[1] - next, from))
  return [from, from + next]
}

/** Move the window by a share of its width (negative: left), inside the extent. */
export function panWindow(window: NumericWindow, extent: NumericWindow, share: number): NumericWindow {
  const span = window[1] - window[0]
  const from = Math.max(extent[0], Math.min(extent[1] - span, window[0] + span * share))
  return [from, from + span]
}

/** The rows of a payload inside a window (plus one beyond each edge), as a payload of its own. */
export function clipPayload(payload: ChartPayload, window: NumericWindow | undefined): ChartPayload {
  if (!window) return payload
  const { key, temporal } = indexOf(payload)
  if (!key) return payload
  const rows = payloadRows(payload)
  const at = rows.map((row) => indexNumber(row[key] as IndexValue, temporal))
  let lo = at.findIndex((v) => v >= window[0])
  if (lo < 0) lo = rows.length
  let hi = rows.length - 1
  while (hi >= 0 && !(at[hi] <= window[1])) hi--
  const kept: PayloadRow[] = rows.slice(Math.max(0, lo - 1), Math.min(rows.length, hi + 2))
  const asIndex = (v: number): IndexValue => (temporal ? new Date(v).toISOString() : v)
  return {
    ...payload,
    data: { rows: kept },
    meta: { ...payload.meta, rows: kept.length, window: [asIndex(window[0]), asIndex(window[1])] },
  }
}

/** Was the payload thinned out (so a narrower window could show more detail)? */
export const isReduced = (payload: ChartPayload) => payload.meta.transforms.some((t) => t.op === "downsample" || t.op === "prereduce")

/** The request for a window, with points in time written as ISO text. */
export function windowRequest(window: NumericWindow | undefined, temporal: boolean, points: number, seq: number): ChartDataRequest {
  const req: ChartDataRequest = { points, seq }
  if (window) req.window = temporal ? [new Date(window[0]).toISOString(), new Date(window[1]).toISOString()] : [window[0], window[1]]
  return req
}

/** A URL with the request in its query: `from`, `to`, `points`. */
export function requestUrl(url: string, req: ChartDataRequest): string {
  const params: string[] = []
  if (req.window) params.push(`from=${encodeURIComponent(String(req.window[0]))}`, `to=${encodeURIComponent(String(req.window[1]))}`)
  if (req.points) params.push(`points=${req.points}`)
  if (!params.length) return url
  return `${url}${url.includes("?") ? "&" : "?"}${params.join("&")}`
}

// ---- cache --------------------------------------------------------------------------------------------------------

type Entry = { window?: NumericWindow; points: number; payload: ChartPayload; full: boolean }

/** Recent answers. A narrower window is served from an answer that covers it at about the same detail. */
export class PayloadCache {
  readonly max: number
  private entries: Entry[] = []
  constructor(max = 16) {
    this.max = max
  }
  get size() {
    return this.entries.length
  }
  clear() {
    this.entries = []
  }
  set(window: NumericWindow | undefined, points: number, payload: ChartPayload) {
    this.entries = this.entries.filter((e) => !(e.points === points && sameWindow(e.window, window)))
    this.entries.push({ window, points, payload, full: !isReduced(payload) })
    if (this.entries.length > this.max) this.entries.shift()
  }
  /** The answer that serves this window, clipped to it, or undefined. */
  get(window: NumericWindow | undefined, points: number, extent: NumericWindow | undefined): ChartPayload | undefined {
    for (let i = this.entries.length - 1; i >= 0; i--) {
      const e = this.entries[i]
      if (Math.abs(e.points - points) > points * 0.15) continue
      if (sameWindow(e.window, window)) return this.touch(i, e.payload)
      if (!window) continue
      const have = e.window ?? extent
      if (!have || have[0] > window[0] || have[1] < window[1]) continue
      // a thinned-out answer serves only a window of about its own width; a full one serves any window inside it
      if (!e.full && have[1] - have[0] > (window[1] - window[0]) * 1.25) continue
      return clipPayload(this.touch(i, e.payload), window)
    }
    return undefined
  }
  private touch(i: number, payload: ChartPayload) {
    const [e] = this.entries.splice(i, 1)
    this.entries.push(e)
    return payload
  }
}

const sameWindow = (a: NumericWindow | undefined, b: NumericWindow | undefined) => (!a && !b) || (!!a && !!b && a[0] === b[0] && a[1] === b[1])

// ---- store --------------------------------------------------------------------------------------------------------

/** Where a chart's data comes from: a payload URL, a function that answers requests, or a payload itself. */
export type ChartDataSource = string | ChartPayload | ((request: ChartDataRequest, signal: AbortSignal) => Promise<unknown> | unknown)

export type ChartDataStats = { fetches: number; cacheHits: number; aborted: number; stale: number; lastMs?: number }

export type ChartDataState = {
  /** What to draw, already clipped to the window. */
  payload?: ChartPayload
  /** Nothing to show yet. */
  loading: boolean
  /** Showing an older or coarser picture while a sharper one loads. */
  refining: boolean
  issue?: Issue
  window?: NumericWindow
  extent?: NumericWindow
  stats: ChartDataStats
}

export type ChartDataStoreOptions = {
  /** Pause after a zoom or pan before asking (ms, default 150); the first request goes out at once. */
  debounce?: number
  cacheSize?: number
  /** Extra options for `fetch` (headers, credentials). */
  init?: RequestInit
  /** A clock for the timing stats (default `performance.now`). */
  now?: () => number
}

/** Answers a request from a source. */
async function ask(source: ChartDataSource, req: ChartDataRequest, signal: AbortSignal, init?: RequestInit): Promise<ChartPayload> {
  if (typeof source === "string") {
    const url = requestUrl(source, req)
    let response: Response
    try {
      response = await fetch(url, { ...init, signal })
    } catch (error) {
      if (signal.aborted) throw error
      throw new PayloadError("DATA_E_PAYLOAD_FETCH", { status: "network error", url }, `could not reach ${url}`)
    }
    if (!response.ok) throw new PayloadError("DATA_E_PAYLOAD_FETCH", { status: String(response.status), url }, `${url} answered ${response.status}`)
    return validated(await response.json())
  }
  if (typeof source === "function") return validated(await source(req, signal))
  return validated(source)
}

function validated(value: unknown): ChartPayload {
  const checked = checkPayload(value)
  if (!checked.ok) throw new PayloadError(checked.issue.code, checked.issue.params, "invalid payload")
  return checked.payload
}

const issueOf = (error: unknown): Issue =>
  error instanceof PayloadError
    ? { code: error.code, severity: "error", params: error.params }
    : { code: "DATA_E_PAYLOAD_FETCH", severity: "error", params: { status: error instanceof Error ? error.message : String(error), url: "" } }

/** The message of a data problem for the person looking at the chart. */
export const issueMessage = (issue: Issue, locale: Locale = "en") => formatIssue(issue, { locale }).user

/** Debounced, cancellable, cached requests for one chart. */
export function createChartDataStore(options: ChartDataStoreOptions = {}) {
  const debounce = options.debounce ?? 150
  const now = options.now ?? (() => (typeof performance !== "undefined" ? performance.now() : Date.now()))
  const cache = new PayloadCache(options.cacheSize ?? 16)
  const listeners = new Set<() => void>()
  let state: ChartDataState = { loading: true, refining: false, stats: { fetches: 0, cacheHits: 0, aborted: 0, stale: 0 } }
  let source: ChartDataSource | undefined
  let sourceKey: unknown
  let points = 1000
  let temporal = false
  let seq = 0
  let shown = -1
  let timer: ReturnType<typeof setTimeout> | null = null
  let running: AbortController | null = null
  let stopped = false

  const emit = (patch: Partial<ChartDataState>) => {
    state = { ...state, ...patch, stats: { ...state.stats, ...patch.stats } }
    for (const listener of listeners) listener()
  }
  const bump = (key: keyof Omit<ChartDataStats, "lastMs">) => ({ ...state.stats, [key]: state.stats[key] + 1 })

  const run = (window: NumericWindow | undefined) => {
    timer = null
    if (!source) return
    if (running) {
      running.abort()
      emit({ stats: bump("aborted") })
    }
    const controller = new AbortController()
    running = controller
    const req = windowRequest(window, temporal, points, ++seq)
    const started = now()
    emit({ stats: bump("fetches") })
    ask(source, req, controller.signal, options.init).then(
      (payload) => {
        if (controller.signal.aborted) return
        if (running === controller) running = null
        if ((req.seq ?? 0) < shown) return emit({ stats: bump("stale") })
        shown = req.seq ?? 0
        const range = payloadRange(payload)
        temporal = indexOf(payload).temporal
        const extent = range.extent ?? state.extent
        cache.set(window, points, payload)
        emit({ payload: clipPayload(payload, window), loading: false, refining: running !== null, issue: undefined, extent, stats: { ...state.stats, lastMs: Math.round(now() - started) } })
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        if (running === controller) running = null
        emit({ issue: issueOf(error), loading: false, refining: false })
      }
    )
  }

  const request = (window: NumericWindow | undefined, immediate: boolean) => {
    if (timer) clearTimeout(timer)
    timer = null
    const hit = cache.get(window, points, state.extent)
    if (hit) {
      running?.abort()
      running = null
      shown = ++seq
      return emit({ payload: hit, window, loading: false, refining: false, issue: undefined, stats: bump("cacheHits") })
    }
    // a static payload is all there is: clip it
    if (source && typeof source === "object") {
      const payload = validatedOrIssue(source)
      if ("issue" in payload) return emit({ issue: payload.issue, loading: false, window })
      temporal = indexOf(payload.payload).temporal
      return emit({ payload: clipPayload(payload.payload, window), window, extent: payloadRange(payload.payload).extent, loading: false, refining: false, issue: undefined })
    }
    // keep the old picture, clipped to the new window, while the new one loads
    const old = state.payload
    emit({ window, refining: Boolean(old), payload: old && window ? clipPayload(old, window) : old })
    if (immediate || (!state.payload && !running)) run(window)
    else timer = setTimeout(() => run(window), debounce)
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getState: () => state,
    /** Use this source; a new `key` (or a new URL or payload) drops the cache and asks again. */
    setSource(next: ChartDataSource, key: unknown = next) {
      source = next
      if (key === sourceKey) {
        // started again after a stop (React runs effects twice in development): finish what was cut off
        if (stopped) {
          stopped = false
          if (!state.payload || state.refining) run(state.window)
        }
        return
      }
      stopped = false
      sourceKey = key
      cache.clear()
      shown = -1
      emit({ payload: undefined, loading: true, refining: false, issue: undefined, window: undefined, extent: undefined })
      request(undefined, true)
    },
    /** Points the answers may hold (from the plot width); asks again when it changes. */
    setPoints(next: number) {
      const rounded = Math.max(50, Math.round(next / 50) * 50)
      if (rounded === points) return
      points = rounded
      if (source) request(state.window, false)
    },
    /** Show this window (null: everything). */
    setWindow(window: NumericWindow | null) {
      const next = window && state.extent && window[0] <= state.extent[0] && window[1] >= state.extent[1] ? undefined : (window ?? undefined)
      if (sameWindow(next, state.window)) return
      request(next, false)
    },
    /** Ask again for the current window, past the cache. */
    reload() {
      cache.clear()
      run(state.window)
    },
    /** Cancel what is pending; `setSource` with the same key picks it up again. */
    stop() {
      stopped = true
      if (timer) clearTimeout(timer)
      timer = null
      running?.abort()
      running = null
    },
  }
}

function validatedOrIssue(value: unknown): { payload: ChartPayload } | { issue: Issue } {
  const checked = checkPayload(value)
  return checked.ok ? { payload: checked.payload } : { issue: checked.issue }
}

export type ChartDataStore = ReturnType<typeof createChartDataStore>
