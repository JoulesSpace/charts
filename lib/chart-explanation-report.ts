"use client"

import * as React from "react"

/**
 * Lets a surrounding element learn the explanation of the chart inside it: a chart card shows it in its
 * "Explain" view. The chart calls the function with its generated explanation, or "" when it has none (loading,
 * empty, error). Without a provider nothing happens.
 */
export const ChartExplanationReport = React.createContext<((text: string) => void) | null>(null)
