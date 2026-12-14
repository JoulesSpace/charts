"use client"

import * as React from "react"

/**
 * Lets a surrounding element take over the reset control of a zoomable chart: a chart card shows "Reset zoom" in
 * its toolbar. The chart calls the function with its reset while it is zoomed in, and with null when it shows every
 * row again. With a provider the chart draws no reset button of its own; without one nothing happens.
 */
export const ChartZoomReport = React.createContext<((reset: (() => void) | null) => void) | null>(null)
