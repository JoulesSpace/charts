"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { parseStepHash, readingPosition, scrollState, stepHash, wheelStyle, type ScrollState } from "@/lib/scrolly"
import { cn } from "@/lib/utils"

/** One step of the story: a short label beside its number, a few sentences, and the chart of this step. */
export type ScrollytellingStep = {
  /** A few words, shown beside the number and read out when the step becomes active. */
  label: string
  /** One to three sentences. */
  text: React.ReactNode
  /** The chart in this step. A step without one keeps the chart of the step before. */
  chart?: React.ReactNode
}

export type ScrollytellingLayout = "side" | "overlay" | "stepper"

/** What the chart of the story gets, when you draw it yourself with `chart`. */
export type ScrollytellingState = {
  /** The active step, from 0. */
  index: number
  step: ScrollytellingStep
  /** How far the active step is read, 0..1 (1 in the stepper). */
  progress: number
  /** How far the whole story is read, 0..1. */
  overall: number
  layout: ScrollytellingLayout
  /** True when the reader asked for reduced motion: show each state at once. */
  reduced: boolean
}

/** Texts of the story. `{n}`, `{total}` and `{label}` are filled in. */
export type ScrollytellingLabels = {
  steps: string
  chart: string
  skip: string
  stepOf: string
  goTo: string
  announce: string
  previous: string
  next: string
  reducedNote: string
}

export const defaultScrollytellingLabels: ScrollytellingLabels = {
  steps: "Steps of the story",
  chart: "Chart of the story",
  skip: "Skip to the chart",
  stepOf: "Step {n} of {total}",
  goTo: "Go to step {n}: {label}",
  announce: "Step {n} of {total}: {label}",
  previous: "Previous",
  next: "Next",
  reducedNote: "The story moves one step at a time.",
}

export type ScrollytellingProps = {
  steps: ScrollytellingStep[]
  /** Draw the chart yourself from the state (active step, progress). Without it, each step's `chart` is shown. */
  chart?: (state: ScrollytellingState) => React.ReactNode
  /** The name of the story, for screen readers. */
  title: string
  /**
   * "auto" (default): steps and chart side by side from `breakpoint`, step cards over the chart below it, and a
   * stepper with buttons when the reader asked for reduced motion. Or one layout for every case.
   */
  layout?: "auto" | ScrollytellingLayout
  /** Width of the story's own box in px from which steps and chart stand side by side. Default 600. */
  breakpoint?: number
  /** "auto" follows the reader's reduced-motion setting; "reduce" always uses the stepper; "full" never does. */
  motion?: "auto" | "reduce" | "full"
  /** Space in px above the sticky chart, for example below a sticky page header. Default 72. */
  stickyTop?: number
  /** Prefix of the step ids and deep links, so two stories on one page do not collide: "solar-" gives "#solar-step-3". */
  idPrefix?: string
  /** "read" (default): open the step named in the URL hash; "sync": also write the hash while reading; "off". */
  hash?: "read" | "sync" | "off"
  /** The step shown first when the hash names none. */
  defaultStep?: number
  onStepChange?: (index: number) => void
  labels?: Partial<ScrollytellingLabels>
  className?: string
}

const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match))

const reducedQuery = "(prefers-reduced-motion: reduce)"

function subscribeReduced(listener: () => void) {
  const query = window.matchMedia(reducedQuery)
  query.addEventListener("change", listener)
  return () => query.removeEventListener("change", listener)
}

/** True when the reader asked the system for reduced motion. */
function usePrefersReducedMotion() {
  return React.useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(reducedQuery).matches,
    () => false
  )
}

/** The width and height of an element, kept up to date; works when the element is swapped for another. */
function useSize<T extends HTMLElement>(): [(element: T | null) => void, { width: number; height: number }] {
  const [element, setElement] = React.useState<T | null>(null)
  const [size, setSize] = React.useState({ width: 0, height: 0 })
  React.useLayoutEffect(() => {
    if (!element) return
    const read = () => {
      const box = element.getBoundingClientRect()
      setSize((current) =>
        current.width === box.width && current.height === box.height ? current : { width: box.width, height: box.height }
      )
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])
  return [setElement, size]
}

const emptyState: ScrollState = { index: 0, progress: [], overall: 0 }

/** Measures the steps on every scroll and resize (one frame at a time, passive listeners; the page scrolls as always). */
function useScrollSteps(count: number, line: (viewport: number) => number, enabled: boolean) {
  const elements = React.useRef<(HTMLElement | null)[]>([])
  const [state, setState] = React.useState<ScrollState>(emptyState)
  const [viewport, setViewport] = React.useState(800)
  const lineRef = React.useRef(line)
  React.useLayoutEffect(() => {
    lineRef.current = line
  })

  React.useEffect(() => {
    if (!enabled) return
    let frame = 0
    const measure = () => {
      frame = 0
      const list = elements.current.slice(0, count)
      if (list.length < count || list.some((element) => !element)) return
      const height = window.innerHeight
      const next = scrollState(
        list.map((element) => {
          const box = element!.getBoundingClientRect()
          return { top: box.top, bottom: box.bottom }
        }),
        lineRef.current(height)
      )
      setViewport(height)
      setState((current) =>
        current.index === next.index &&
        Math.abs(current.overall - next.overall) < 0.001 &&
        next.progress.every((value, position) => Math.abs(value - (current.progress[position] ?? -1)) < 0.001)
          ? current
          : next
      )
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    // capture: scrolling in a nested container reaches us too
    document.addEventListener("scroll", schedule, { capture: true, passive: true })
    window.addEventListener("resize", schedule, { passive: true })
    return () => {
      document.removeEventListener("scroll", schedule, { capture: true })
      window.removeEventListener("resize", schedule)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [count, enabled])

  return { elements, state, viewport }
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"

/**
 * A story told in steps around a chart that stays in view. Wide: a vertical stepper on the left (numbers on a line
 * that fills while reading, the label beside each number; the step being read is fully there, its neighbours fade)
 * and the sticky chart on the right. Narrow: step cards scroll over the sticky chart. With reduced motion: a
 * stepper with buttons and instant states. Every step has a deep link; a live region reads the active step.
 * The page scrolls as always: the story only listens.
 */
export function Scrollytelling({
  steps,
  chart,
  title,
  layout: ownLayout = "auto",
  breakpoint = 600,
  motion = "auto",
  stickyTop = 72,
  idPrefix = "",
  hash = "read",
  defaultStep = 0,
  onStepChange,
  labels: ownLabels,
  className,
}: ScrollytellingProps) {
  const labels = { ...defaultScrollytellingLabels, ...ownLabels }
  const count = steps.length
  const [section, { width }] = useSize<HTMLElement>()
  const [chartBox, { height: chartHeight }] = useSize<HTMLDivElement>()
  const prefersReduced = usePrefersReducedMotion()
  const reduced = motion === "reduce" || (motion === "auto" && prefersReduced)
  const layout: ScrollytellingLayout =
    ownLayout !== "auto" ? ownLayout : reduced ? "stepper" : width > 0 && width < breakpoint ? "overlay" : "side"
  const scrolls = layout !== "stepper"
  const top = (viewport: number) => Math.max(stickyTop, (viewport - chartHeight) / 2)
  // the reading line: the middle of the window; with cards over the chart, the middle of the space below it
  const line = (viewport: number) =>
    layout === "overlay" ? Math.min(viewport * 0.85, (stickyTop + chartHeight + viewport) / 2) : viewport * 0.5
  const scroll = useScrollSteps(count, line, scrolls)

  // a step chosen by a click, focus or the hash wins until the scroll position names another one
  const [forced, setForced] = React.useState<number | null>(null)
  const [own, setOwn] = React.useState(defaultStep)
  const lastScrolled = React.useRef(scroll.state.index)
  React.useEffect(() => {
    if (lastScrolled.current === scroll.state.index) return
    lastScrolled.current = scroll.state.index
    setForced(null)
  }, [scroll.state.index])
  const measured = scroll.state.progress.length > 0
  const index = Math.max(
    0,
    Math.min(count - 1, scrolls ? (forced ?? (measured ? scroll.state.index : defaultStep)) : own)
  )

  // announce and report a new step (not on the first render)
  const [live, setLive] = React.useState("")
  const shown = React.useRef(index)
  const changeRef = React.useRef(onStepChange)
  React.useLayoutEffect(() => {
    changeRef.current = onStepChange
  })
  React.useEffect(() => {
    if (shown.current === index) return
    shown.current = index
    setLive(fill(labels.announce, { n: index + 1, total: count, label: steps[index]?.label ?? "" }))
    changeRef.current?.(index)
    if (hash === "sync") history.replaceState(null, "", `#${stepHash(index, idPrefix)}`)
  }, [index, count, hash, idPrefix, labels.announce, steps])

  const articles = React.useRef<(HTMLElement | null)[]>([])
  const goTo = React.useCallback(
    (target: number, scrollTo = true) => {
      const next = Math.max(0, Math.min(count - 1, target))
      setOwn(next)
      setForced(next)
      const element = articles.current[next]
      if (scrolls && scrollTo && element) {
        element.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" })
        element.focus({ preventScroll: true })
      }
    },
    [count, scrolls, reduced]
  )

  // deep links: open the step of the hash, now and when it changes
  React.useEffect(() => {
    if (hash === "off") return
    const read = () => {
      const target = parseStepHash(location.hash, count, idPrefix)
      if (target !== null) requestAnimationFrame(() => goTo(target))
    }
    read()
    window.addEventListener("hashchange", read)
    return () => window.removeEventListener("hashchange", read)
  }, [hash, count, idPrefix, goTo])

  const link = (target: number) => (event: React.MouseEvent) => {
    event.preventDefault()
    goTo(target)
    if (hash !== "off") history.replaceState(null, "", `#${stepHash(target, idPrefix)}`)
  }

  const progress = scrolls && forced === null ? (scroll.state.progress[index] ?? 0) : 1
  const state: ScrollytellingState = {
    index,
    step: steps[index],
    progress,
    overall: scrolls ? scroll.state.overall : count > 1 ? index / (count - 1) : 1,
    layout,
    reduced,
  }
  const stepChart = steps.slice(0, index + 1).findLast((step) => step.chart !== undefined)?.chart
  const chartNode = chart ? chart(state) : (stepChart ?? steps.find((step) => step.chart !== undefined)?.chart)

  const chartId = `${idPrefix}story-chart`
  const skip = (
    <a
      href={`#${chartId}`}
      onClick={(event) => {
        event.preventDefault()
        document.getElementById(chartId)?.focus()
      }}
      className={cn(
        "sr-only rounded-sm text-sm font-medium text-primary underline underline-offset-4 focus:not-sr-only focus:self-start",
        focusRing
      )}
    >
      {labels.skip}
    </a>
  )
  const chartRegion = (
    <div
      ref={chartBox}
      id={chartId}
      tabIndex={-1}
      role="region"
      aria-label={labels.chart}
      data-slot="scrollytelling-chart"
      className={cn("min-w-0 rounded-lg", focusRing)}
    >
      {chartNode}
    </div>
  )
  const liveRegion = (
    <div aria-live="polite" aria-atomic className="sr-only">
      {live}
    </div>
  )
  const stepOf = (position: number) => fill(labels.stepOf, { n: position + 1, total: count })
  const article = (position: number, extra: string, style?: React.CSSProperties, faded?: boolean) => (
    <article
      ref={(element) => {
        articles.current[position] = element
        scroll.elements.current[position] = element
      }}
      id={stepHash(position, idPrefix)}
      tabIndex={0}
      aria-current={position === index ? "step" : undefined}
      aria-labelledby={`${stepHash(position, idPrefix)}-label`}
      aria-describedby={`${stepHash(position, idPrefix)}-of`}
      onFocus={() => setForced(position)}
      data-state={position === index ? "active" : position < index ? "done" : "todo"}
      data-faded={faded ? "" : undefined}
      className={cn("min-w-0 scroll-my-24", focusRing, extra)}
      style={style}
    >
      <p id={`${stepHash(position, idPrefix)}-of`} className="sr-only">
        {stepOf(position)}
      </p>
      <h3
        id={`${stepHash(position, idPrefix)}-label`}
        className={cn(
          "text-base leading-8 font-semibold",
          position === index || layout === "overlay" ? "text-foreground" : "text-muted-foreground"
        )}
      >
        {steps[position].label}
      </h3>
      <div
        className={cn(
          "mt-1 text-sm leading-relaxed sm:text-base",
          position === index || layout === "overlay" ? "text-foreground" : "text-muted-foreground"
        )}
      >
        {steps[position].text}
      </div>
    </article>
  )

  const viewport = scroll.viewport

  if (layout === "side") {
    const at = forced === null ? readingPosition(scroll.state) : index + 0.5
    return (
      <section
        ref={section}
        aria-label={title}
        data-slot="scrollytelling"
        data-layout="side"
        className={cn("not-prose flex min-w-0 flex-col gap-4", className)}
      >
        {skip}
        <div className="grid min-w-0 grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-6 lg:gap-8">
          <ol
            aria-label={labels.steps}
            data-slot="scrollytelling-steps"
            className="flex min-w-0 flex-col [perspective:900px]"
            style={{ paddingTop: viewport * 0.35, paddingBottom: viewport * 0.4 }}
          >
            {steps.map((step, position) => {
              const filled =
                forced !== null
                  ? position < index
                    ? 1
                    : 0
                  : (scroll.state.progress[position] ?? (position < index ? 1 : 0))
              const wheel = reduced ? null : wheelStyle(position + 0.5 - at)
              const stepState = position === index ? "active" : position < index ? "done" : "todo"
              return (
                <li
                  key={position}
                  className="relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3"
                  style={{ paddingBottom: position < count - 1 ? viewport * 0.5 : 0 }}
                >
                  {position < count - 1 ? (
                    <span
                      aria-hidden
                      data-slot="scrollytelling-line"
                      className="absolute top-9 bottom-1 left-4 w-0.5 -translate-x-1/2 overflow-hidden rounded-full bg-border"
                    >
                      <span
                        className="block size-full origin-top bg-primary"
                        style={{ transform: `scaleY(${filled.toFixed(3)})` }}
                      />
                    </span>
                  ) : null}
                  <a
                    href={`#${stepHash(position, idPrefix)}`}
                    tabIndex={-1}
                    aria-label={fill(labels.goTo, { n: position + 1, label: step.label })}
                    onClick={link(position)}
                    data-state={stepState}
                    className={cn(
                      "relative z-10 inline-flex size-8 items-center justify-center rounded-full border-2 text-sm font-semibold tabular-nums transition-colors duration-200",
                      stepState === "active"
                        ? "border-primary bg-primary text-primary-foreground"
                        : stepState === "done"
                          ? "border-primary bg-background text-primary"
                          : "border-input bg-background text-muted-foreground hover:border-primary/60"
                    )}
                  >
                    {position + 1}
                  </a>
                  {article(
                    position,
                    "origin-left rounded-sm will-change-transform",
                    wheel
                      ? {
                          transform: `rotateX(${wheel.rotate.toFixed(1)}deg) scale(${wheel.scale.toFixed(3)})`,
                          opacity: position === index ? Math.max(0.85, wheel.opacity) : wheel.opacity,
                        }
                      : undefined,
                    wheel !== null && position !== index && wheel.opacity < 0.95
                  )}
                </li>
              )
            })}
          </ol>
          <div className="sticky min-w-0 self-start" style={{ top: top(viewport) }}>
            {chartRegion}
          </div>
        </div>
        {liveRegion}
      </section>
    )
  }

  if (layout === "overlay") {
    return (
      <section
        ref={section}
        aria-label={title}
        data-slot="scrollytelling"
        data-layout="overlay"
        className={cn("not-prose flex min-w-0 flex-col gap-4", className)}
      >
        {skip}
        <div className="relative min-w-0">
          <div className="sticky z-0 bg-background pb-2" style={{ top: stickyTop }}>
            {chartRegion}
          </div>
          <ol
            aria-label={labels.steps}
            data-slot="scrollytelling-steps"
            className="relative z-10 flex min-w-0 flex-col"
            style={{ paddingTop: viewport * 0.25, paddingBottom: viewport * 0.5, gap: viewport * 0.55 }}
          >
            {steps.map((step, position) => (
              <li key={position} className="flex min-w-0 gap-3">
                {article(
                  position,
                  cn(
                    "flex-1 rounded-xl border bg-card/95 p-4 shadow-md backdrop-blur-sm",
                    position === index && "border-primary"
                  )
                )}
              </li>
            ))}
          </ol>
        </div>
        {liveRegion}
      </section>
    )
  }

  // stepper: buttons and instant states
  return (
    <section
      ref={section}
      aria-label={title}
      data-slot="scrollytelling"
      data-layout="stepper"
      className={cn("not-prose flex min-w-0 flex-col gap-4", className)}
    >
      {skip}
      {reduced ? <p className="text-xs text-muted-foreground">{labels.reducedNote}</p> : null}
      <nav
        aria-label={labels.steps}
        data-slot="scrollytelling-nav"
        className="flex flex-wrap items-center gap-2"
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault()
            goTo(index + (event.key === "ArrowRight" ? 1 : -1), false)
          }
        }}
      >
        <Button variant="outline" size="sm" onClick={() => goTo(index - 1, false)} disabled={index === 0}>
          <ChevronLeft aria-hidden />
          {labels.previous}
        </Button>
        <ol className="flex flex-wrap items-center gap-1">
          {steps.map((step, position) => (
            <li key={position}>
              <button
                type="button"
                aria-label={fill(labels.goTo, { n: position + 1, label: step.label })}
                aria-current={position === index ? "step" : undefined}
                onClick={() => {
                  goTo(position, false)
                  if (hash !== "off") history.replaceState(null, "", `#${stepHash(position, idPrefix)}`)
                }}
                className={cn(
                  "relative inline-flex size-8 items-center justify-center rounded-full border-2 text-sm font-semibold tabular-nums after:absolute after:-inset-1.5",
                  focusRing,
                  position === index
                    ? "border-primary bg-primary text-primary-foreground"
                    : position < index
                      ? "border-primary bg-background text-primary"
                      : "border-input bg-background text-muted-foreground hover:border-primary/60"
                )}
              >
                {position + 1}
              </button>
            </li>
          ))}
        </ol>
        <Button
          variant={index === count - 1 ? "outline" : "default"}
          size="sm"
          onClick={() => goTo(index + 1, false)}
          disabled={index === count - 1}
        >
          {labels.next}
          <ChevronRight aria-hidden />
        </Button>
      </nav>
      <div className="grid min-w-0">
        {steps.map((step, position) => (
          <div
            key={position}
            id={stepHash(position, idPrefix)}
            hidden={position !== index}
            data-slot="scrollytelling-text"
            className="min-w-0"
          >
            <p className="text-xs font-medium text-muted-foreground">{stepOf(position)}</p>
            <h3 className="text-base font-semibold">{step.label}</h3>
            <div className="mt-1 text-sm leading-relaxed sm:text-base">{step.text}</div>
          </div>
        ))}
      </div>
      {chartRegion}
      {liveRegion}
    </section>
  )
}
