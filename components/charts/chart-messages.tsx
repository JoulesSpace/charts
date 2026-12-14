"use client"

import * as React from "react"

import {
  formatIssue,
  issueText,
  type ErrorOverrides,
  type FormattedIssue,
  type Issue,
} from "@/lib/core/catalogue"
import type { Locale } from "@/lib/core/data-types"
import type { ChartContract } from "@/lib/core/define"
import { blockingIssue, validateChart, type ChartProps } from "@/lib/core/validate"

/** App-wide settings for the messages charts show and log. */
export type ChartMessagesOptions = {
  /** Language of the built-in messages: "en" (default) or "de". */
  locale?: Locale
  /** Replace the message of any error code in every chart, such as `{ CHART_I_NO_ROWS: { user: "Nothing sold yet" } }`. */
  messages?: ErrorOverrides
  /** Called for every error and warning, for logging or tests. Replaces the console warnings in development. */
  onIssue?: (issue: FormattedIssue) => void
}

const ChartMessagesContext = React.createContext<ChartMessagesOptions>({})

/** Sets the language and message overrides for every chart inside it. */
export function ChartMessagesProvider({
  children,
  locale,
  messages,
  onIssue,
}: ChartMessagesOptions & { children: React.ReactNode }) {
  // the overrides are compared by content, so an inline object does not re-render every chart
  const key = JSON.stringify(messages ?? {})
  const stable = React.useMemo(() => JSON.parse(key) as ErrorOverrides, [key])
  const value = React.useMemo(() => ({ locale, messages: stable, onIssue }), [locale, stable, onIssue])
  return <ChartMessagesContext.Provider value={value}>{children}</ChartMessagesContext.Provider>
}

export const useChartMessages = () => React.useContext(ChartMessagesContext)

/** True when two prop objects hold the same values (shallow). */
/** The same value, or arrays with the same items: a default like `series = Object.keys(config)` is a new array on every render. */
function sameValue(a: unknown, b: unknown) {
  if (Object.is(a, b)) return true
  return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, index) => Object.is(item, b[index]))
}

function sameProps(a: ChartProps | undefined, b: ChartProps) {
  if (!a) return false
  const keys = Object.keys(b)
  return keys.length === Object.keys(a).length && keys.every((key) => sameValue(a[key], b[key]))
}

/** Validates a chart's props against its contract; runs again only when a prop changes. */
export function useChartIssues(contract: ChartContract, props: ChartProps): Issue[] {
  const [memo, setMemo] = React.useState<{ props: ChartProps; issues: Issue[] }>(() => ({
    props,
    issues: validateChart(contract, props),
  }))
  if (!sameProps(memo.props, props)) {
    const next = { props, issues: validateChart(contract, props) }
    setMemo(next)
    return next.issues
  }
  return memo.issues
}

/**
 * The message to show instead of the chart, if an error keeps it from drawing, and the console warnings for
 * developers (in development only, once per message). `messages` replaces texts for this chart.
 */
export function useChartProblem(issues: readonly Issue[], messages?: ErrorOverrides): FormattedIssue | undefined {
  const { locale = "en", messages: appMessages, onIssue } = useChartMessages()
  const overrides = React.useMemo(() => ({ ...appMessages, ...messages }), [appMessages, messages])
  const logged = React.useRef(new Set<string>())

  React.useEffect(() => {
    for (const issue of issues) {
      if (issue.severity === "info") continue
      const text = issueText(issue, { locale, overrides })
      if (logged.current.has(text)) continue
      logged.current.add(text)
      if (onIssue) onIssue(formatIssue(issue, { locale, overrides }))
      else if (process.env.NODE_ENV !== "production") console.warn(`[charts] ${text}`)
    }
  }, [issues, locale, overrides, onIssue])

  const blocking = blockingIssue(issues)
  return blocking ? formatIssue(blocking, { locale, overrides }) : undefined
}

/** The user message of the "no rows" state, with the app's language and overrides. */
export function useEmptyMessage(messages?: ErrorOverrides): string {
  const { locale = "en", messages: appMessages } = useChartMessages()
  return formatIssue(
    { code: "CHART_I_NO_ROWS", severity: "info", params: {} },
    { locale, overrides: { ...appMessages, ...messages } }
  ).user
}
