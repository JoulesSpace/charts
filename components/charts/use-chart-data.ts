"use client"

import * as React from "react"

import { useChartMessages } from "@/components/charts/chart-messages"
import type { Issue } from "@/lib/core/catalogue"
import type { Locale } from "@/lib/core/data-types"
import { payloadToProps, type PayloadProps } from "@/lib/core/payload/read"
import type { ChartPayload } from "@/lib/core/payload/types"
import {
  createChartDataStore,
  panWindow,
  zoomWindow,
  type ChartDataSource,
  type ChartDataStats,
  type NumericWindow,
} from "@/lib/core/payload/window"

export type UseChartDataOptions = {
  /** Points an answer may hold. Default: one and a half per pixel of `width`, else 1000. */
  points?: number
  /** Width of the plot in CSS pixels, to ask for the detail it can show. */
  width?: number
  /** Language of the formatters and messages; defaults to the ChartMessagesProvider, else English. */
  locale?: Locale
  /** Ask again when this changes (needed for a function source, whose identity changes on every render). */
  key?: unknown
  /** Pause after a zoom or pan before asking, in ms (default 150). */
  debounce?: number
  cacheSize?: number
  /** Extra options for `fetch` (headers, credentials). */
  init?: RequestInit
}

export type ChartData = {
  /**
   * Props for the chart the payload names: rows, config, channels, formatters and the payload's settings, plus
   * `loading` (shows the skeleton) and `issue` (shows the catalogue message). Spread them onto the chart.
   */
  props: PayloadProps & { loading: boolean; issue?: Issue }
  /** The payload as drawn, clipped to the window. */
  payload?: ChartPayload
  /** No data yet. */
  loading: boolean
  /** Showing the previous picture while a sharper one loads. */
  refining: boolean
  issue?: Issue
  /** The visible window and the whole axis, as numbers (epoch ms for points in time); no window means all. */
  window?: NumericWindow
  extent?: NumericWindow
  setWindow: (window: NumericWindow | null) => void
  /** Zoom by a factor (0.5 shows half as much) around a share of the window (0 left, 1 right). */
  zoom: (factor: number, center?: number) => void
  /** Move by a share of the window's width (negative: left). */
  pan: (share: number) => void
  reset: () => void
  reload: () => void
  stats: ChartDataStats
}

const noRows: PayloadProps = { data: [], config: {} }

/**
 * Loads a chart payload (from a URL, a function or a payload object) and keeps it in step with the visible window:
 * zoom and pan ask for the window at the right detail, answers are cached, the old picture stays while a new one
 * loads, and an older answer arriving late is dropped.
 *
 * ```tsx
 * const chart = useChartData("/api/sensor", { width: 800 })
 * <LineChart index="time" {...chart.props} />
 * ```
 */
export function useChartData(source: ChartDataSource, options: UseChartDataOptions = {}): ChartData {
  const { debounce, cacheSize, init } = options
  const [store] = React.useState(() => createChartDataStore({ debounce, cacheSize, init }))
  const state = React.useSyncExternalStore(store.subscribe, store.getState, store.getState)
  const { locale: appLocale } = useChartMessages()
  const locale = options.locale ?? appLocale ?? "en"

  const points = options.points ?? (options.width ? Math.round(options.width * 1.5) : 1000)
  React.useEffect(() => {
    store.setPoints(points)
  }, [store, points])

  const key = options.key ?? (typeof source === "function" ? "function" : source)
  React.useEffect(() => {
    store.setSource(source, key)
  }, [store, source, key])
  React.useEffect(() => () => store.stop(), [store])

  const payload = state.payload
  const props = React.useMemo(() => (payload ? payloadToProps(payload, { locale }) : noRows), [payload, locale])
  const { window, extent } = state

  return {
    props: { ...props, loading: state.loading && !state.issue, ...(state.issue ? { issue: state.issue } : {}) },
    payload,
    loading: state.loading,
    refining: state.refining,
    issue: state.issue,
    window,
    extent,
    setWindow: store.setWindow,
    zoom: (factor, center) => {
      if (!extent) return
      store.setWindow(zoomWindow(window ?? extent, extent, factor, center))
    },
    pan: (share) => {
      if (!extent || !window) return
      store.setWindow(panWindow(window, extent, share))
    },
    reset: () => store.setWindow(null),
    reload: store.reload,
    stats: state.stats,
  }
}
