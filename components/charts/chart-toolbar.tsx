"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import { Check, Copy, Download, Maximize2, MessageSquareText, Minimize2, MoreHorizontal, RotateCcw, Table2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  chartPicture,
  chartText,
  copyCsv,
  copyPicture,
  downloadCsv,
  downloadPicture,
  exportFileName,
  fileNameFor,
  type ChartExportFormat,
  type ChartExportOptions,
  type ChartExportSize,
  type ChartExportText,
  type ChartExportTheme,
  type ChartPicture,
  type CsvColumn,
} from "@/lib/chart-export"
import {
  defaultActionPriority,
  fallbackPriority,
  fitToolbar,
  fullWidth,
  type ToolbarFit,
  type ToolbarFitItem,
  type ToolbarOverflow,
} from "@/lib/chart-toolbar-fit"
import { cn } from "@/lib/utils"

/** Every text the toolbar shows or reads out. Pass your own to translate it. */
export type ChartToolbarLabels = {
  toolbar: string
  download: string
  png: string
  svg: string
  csv: string
  copyData: string
  size: string
  sizeAuto: string
  theme: string
  themeAuto: string
  themeLight: string
  themeDark: string
  credit: string
  copy: string
  copied: string
  copiedData: string
  downloaded: string
  failed: string
  dataView: string
  explainView: string
  fullScreen: string
  exitFullScreen: string
  reset: string
  more: string
}

export const defaultToolbarLabels: ChartToolbarLabels = {
  toolbar: "Chart actions",
  download: "Download",
  png: "PNG image",
  svg: "SVG vector",
  csv: "CSV data",
  copyData: "Copy data as CSV",
  size: "Size",
  sizeAuto: "As shown",
  theme: "Theme",
  themeAuto: "As shown",
  themeLight: "Light",
  themeDark: "Dark",
  credit: "Add a small credit",
  copy: "Copy image",
  copied: "Image copied",
  copiedData: "Data copied",
  downloaded: "Downloaded",
  failed: "That did not work",
  dataView: "Show data",
  explainView: "Explain chart",
  fullScreen: "Full screen",
  exitFullScreen: "Exit full screen",
  reset: "Reset",
  more: "More actions",
}

/** What the download menu remembers between exports. */
export type ChartExportSettings = {
  size: ChartExportSize
  theme: ChartExportTheme
  credit: boolean
}

/** One action of the toolbar: a button, or anything you render yourself. */
export type ChartAction = {
  /** "download", "copy", "data", "explain", "fullscreen" and "reset" are the built-in ones. */
  id: string
  label: string
  icon?: React.ReactNode
  onSelect?: () => void
  /** A toggle: shown as pressed. */
  pressed?: boolean
  disabled?: boolean
  /** Renders the action instead of a button, for example a menu. */
  render?: () => React.ReactNode
  /**
   * Higher stays in the row longer when space runs out. Built-in: download 100, data 90, explain 80, copy 30, reset 20,
   * full screen 10; your own actions 50.
   */
  priority?: number
  /**
   * "auto" moves into the "More actions" menu when the row is full, "always" lives there, "never" stays in the row.
   * Default "auto"; "never" for an action with `render` but neither `onSelect` nor `renderMenuItem`.
   */
  overflow?: ToolbarOverflow
  /** The action as items of the "More actions" menu (`DropdownMenuItem`s), for actions with `render`. */
  renderMenuItem?: () => React.ReactNode
}

/** What a chart card shows: the chart, its rows as a table, or its explanation in words. */
export type ChartView = "chart" | "data" | "explain"

export type ChartToolbarProps = {
  /** The element that holds the chart (a chart frame or a card). Needed for pictures and full screen. */
  target?: React.RefObject<HTMLElement | null>
  /** Title, subtitle, note and source for pictures and file names; by default read from `target`. */
  text?: ChartExportText
  /** The rows behind the chart, for the CSV download and copy. Without rows there is no CSV. */
  data?: readonly object[]
  /** Picks and names the CSV columns. */
  columns?: readonly CsvColumn[]
  /** Makes the picture yourself, for example from a chart drawn at the export size. Default: `chartPicture(target)`. */
  renderPicture?: (options: ChartExportOptions) => Promise<ChartPicture> | ChartPicture
  /** The current view, for the view toggles. */
  view?: ChartView
  /** Shows the view toggles: what happens when one is pressed (pressed again, it goes back to the chart). */
  onViewChange?: (view: ChartView) => void
  /** Which view toggles to show with `onViewChange`. Default: `["data"]`. */
  views?: readonly Exclude<ChartView, "chart">[]
  /** The element that goes full screen; default `target`. */
  fullScreenTarget?: React.RefObject<HTMLElement | null>
  /** Shows a reset button, for example to undo zoom or filters. */
  onReset?: () => void
  /** Add, remove or reorder actions: gets the built-in ones and returns the list to show. */
  actions?: (actions: ChartAction[]) => ChartAction[]
  /** Starting values of the download menu. */
  defaultSettings?: Partial<ChartExportSettings>
  /** Items of the "More actions" menu (`DropdownMenuItem`s), after the actions that did not fit. Shows the menu. */
  menu?: React.ReactNode
  /** Below this width (pixels) only the menu button stays in the row. Default 80. */
  collapseBelow?: number
  labels?: Partial<ChartToolbarLabels>
  className?: string
}

const noSubscription = () => () => {}

/** The element of a ref, read when an action runs (never during render). */
const elementOf = (ref: React.RefObject<HTMLElement | null> | undefined) => ref?.current ?? null

const sizes: ChartExportSize[] = ["auto", "1:1", "4:5", "9:16", "16:9"]

/** Buttons of the row: 32 px, 44 px on touch screens. */
const buttonClass = "pointer-coarse:size-11"
/** Items of the menus: 44 px high on touch screens. */
const itemClass = "pointer-coarse:min-h-11"
/** Menus open without motion when the visitor asks for less. */
const contentClass = "motion-reduce:data-open:animate-none motion-reduce:data-closed:animate-none"

type Measured = {
  /** Widths of the actions in the row by id; kept while an action is in the menu. */
  widths: Record<string, number>
  menu: number
  gap: number
  /** The width the toolbar may take, 0 while not measured. */
  available: number
}

const near = (a: number, b: number) => Math.abs(a - b) < 0.5

/** Measures the actions in the row, the menu button and the space of the toolbar. Returns `previous` when nothing changed. */
function measureToolbar(root: HTMLElement, previous: Measured): Measured {
  // a hidden toolbar has no size: keep what we know
  if (!root.getClientRects().length) return previous
  const widths = { ...previous.widths }
  let changed = false
  root.querySelectorAll<HTMLElement>('[data-slot="chart-toolbar-item"]').forEach((item) => {
    const id = item.dataset.action
    const width = item.getBoundingClientRect().width
    if (!id) return
    if (widths[id] === undefined || !near(widths[id], width)) changed = true
    widths[id] = width
  })
  const button = root.querySelector<HTMLElement>("[data-more]")
  const menu = button ? button.getBoundingClientRect().width : previous.menu
  const gap = Number.parseFloat(getComputedStyle(root).columnGap) || 0
  const available = root.getBoundingClientRect().width
  if (!changed && near(menu, previous.menu) && near(gap, previous.gap) && near(available, previous.available)) return previous
  return { widths, menu, gap, available }
}

/** True while `element` is shown full screen. */
function useFullScreen(element: React.RefObject<HTMLElement | null> | undefined) {
  const [active, setActive] = React.useState(false)
  React.useEffect(() => {
    const update = () => setActive(Boolean(element?.current) && document.fullscreenElement === element?.current)
    document.addEventListener("fullscreenchange", update)
    return () => document.removeEventListener("fullscreenchange", update)
  }, [element])
  return active
}

/**
 * Buttons for a chart: download (PNG, SVG, CSV in four sizes, light or dark, with an optional credit), copy the
 * picture, show the data, full screen and reset. A toolbar for the keyboard: Tab reaches it, the arrow keys move
 * between its buttons. Pass `actions` to add or remove buttons.
 */
export function ChartToolbar({
  target,
  text,
  data,
  columns,
  renderPicture,
  view,
  onViewChange,
  views = ["data"],
  fullScreenTarget = target,
  onReset,
  actions,
  defaultSettings,
  menu,
  collapseBelow = 80,
  labels: ownLabels,
  className,
}: ChartToolbarProps) {
  const labels = { ...defaultToolbarLabels, ...ownLabels }
  const [settings, setSettings] = React.useState<ChartExportSettings>({
    size: "auto",
    theme: "auto",
    credit: false,
    ...defaultSettings,
  })
  const [status, setStatus] = React.useState<{ text: string; id: string } | null>(null)
  const fullScreen = useFullScreen(fullScreenTarget)
  // only the browser knows whether full screen is allowed (not in some iframes); the server renders without it
  const canFullScreen = React.useSyncExternalStore(
    noSubscription,
    () => document.fullscreenEnabled !== false,
    () => false
  )
  // the status shows for a moment, then goes
  React.useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(null), 1800)
    return () => clearTimeout(timer)
  }, [status])

  const say = (message: string, id: string) => {
    setStatus({ text: message, id })
  }

  const exportText = () => {
    const element = elementOf(target)
    return { ...(element ? chartText(element) : {}), ...text }
  }
  const options = (): ChartExportOptions => ({ ...settings, text: exportText() })

  const picture = async (): Promise<ChartPicture> => {
    if (renderPicture) return renderPicture(options())
    const element = elementOf(target)
    if (!element) throw new Error("ChartToolbar needs a `target` to make a picture.")
    return chartPicture(element, options())
  }

  const run = async (task: () => Promise<unknown>, done: string, id: string) => {
    try {
      await task()
      say(done, id)
    } catch (error) {
      console.error(error)
      say(labels.failed, id)
    }
  }

  const download = (format: ChartExportFormat) =>
    run(async () => downloadPicture(await picture(), format, exportFileName(options(), exportText().title)), labels.downloaded, "download")

  const fileBase = () => fileNameFor(exportText().title)

  // the download items, in their own menu or in a submenu of "More actions"
  const downloadItems = (
    <>
      <DropdownMenuItem className={itemClass} onSelect={() => download("png")}>{labels.png}</DropdownMenuItem>
      <DropdownMenuItem className={itemClass} onSelect={() => download("svg")}>{labels.svg}</DropdownMenuItem>
      {data ? (
        <>
          <DropdownMenuItem
            className={itemClass}
            onSelect={() => run(async () => downloadCsv(data, fileBase(), columns), labels.downloaded, "download")}
          >
            {labels.csv}
          </DropdownMenuItem>
          <DropdownMenuItem className={itemClass} onSelect={() => run(() => copyCsv(data, columns), labels.copiedData, "download")}>
            {labels.copyData}
          </DropdownMenuItem>
        </>
      ) : null}
      <DropdownMenuSeparator />
      <DropdownMenuLabel>{labels.size}</DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={settings.size}
        onValueChange={(size) => setSettings({ ...settings, size: size as ChartExportSize })}
      >
        {sizes.map((size) => (
          <DropdownMenuRadioItem key={size} value={size} className={itemClass} onSelect={(event) => event.preventDefault()}>
            {size === "auto" ? labels.sizeAuto : size}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <DropdownMenuLabel>{labels.theme}</DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={settings.theme}
        onValueChange={(theme) => setSettings({ ...settings, theme: theme as ChartExportTheme })}
      >
        <DropdownMenuRadioItem value="auto" className={itemClass} onSelect={(event) => event.preventDefault()}>
          {labels.themeAuto}
        </DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="light" className={itemClass} onSelect={(event) => event.preventDefault()}>
          {labels.themeLight}
        </DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="dark" className={itemClass} onSelect={(event) => event.preventDefault()}>
          {labels.themeDark}
        </DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <DropdownMenuCheckboxItem
        checked={settings.credit}
        onCheckedChange={(credit) => setSettings({ ...settings, credit: credit === true })}
        onSelect={(event) => event.preventDefault()}
        className={itemClass}
      >
        {labels.credit}
      </DropdownMenuCheckboxItem>
    </>
  )

  const downloadMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          data-slot="chart-toolbar-button"
          aria-label={labels.download}
          title={labels.download}
          className={buttonClass}
        >
          {status?.id === "download" ? <Check /> : <Download />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={cn("w-56", contentClass)}>
        {downloadItems}
      </DropdownMenuContent>
    </DropdownMenu>
  )

  // the built-in actions carry no handlers: a click on one runs `builtIn` by its id
  const defaults: ChartAction[] = [
    { id: "download", label: labels.download },
    {
      id: "copy",
      label: status?.id === "copy" ? status.text : labels.copy,
      icon: status?.id === "copy" ? <Check /> : <Copy />,
    },
  ]

  if (onViewChange && views.includes("data")) {
    defaults.push({
      id: "data",
      label: labels.dataView,
      icon: <Table2 />,
      pressed: view === "data",
    })
  }
  if (onViewChange && views.includes("explain")) {
    defaults.push({
      id: "explain",
      label: labels.explainView,
      icon: <MessageSquareText />,
      pressed: view === "explain",
    })
  }
  if (fullScreenTarget && canFullScreen) {
    defaults.push({
      id: "fullscreen",
      label: fullScreen ? labels.exitFullScreen : labels.fullScreen,
      icon: fullScreen ? <Minimize2 /> : <Maximize2 />,
      pressed: fullScreen,
    })
  }
  if (onReset) defaults.push({ id: "reset", label: labels.reset, icon: <RotateCcw /> })

  const builtIn = (id: string) => {
    if (id === "copy") void run(() => copyPicture(picture()), labels.copied, "copy")
    if (id === "data" || id === "explain") onViewChange?.(view === id ? "chart" : id)
    if (id === "reset") onReset?.()
    if (id === "fullscreen") {
      if (fullScreen) void document.exitFullscreen()
      else void elementOf(fullScreenTarget)?.requestFullscreen?.()
    }
  }

  const shown = actions ? actions(defaults) : defaults
  const select = (action: ChartAction) => (action.onSelect ? action.onSelect() : builtIn(action.id))

  // which actions fit in the row: measured after each render and on every resize, before the browser paints
  const root = React.useRef<HTMLDivElement>(null)
  const [measured, setMeasured] = React.useState<Measured>({ widths: {}, menu: 0, gap: 0, available: 0 })
  const measure = React.useCallback(() => {
    const element = root.current
    if (element) setMeasured((previous) => measureToolbar(element, previous))
  }, [])
  React.useLayoutEffect(measure)
  React.useLayoutEffect(() => {
    const element = root.current
    if (!element || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => flushSync(measure))
    observer.observe(element)
    return () => observer.disconnect()
  }, [measure])

  const items: ToolbarFitItem[] = shown.map((action) => ({
    id: action.id,
    width: measured.widths[action.id] ?? 0,
    priority: action.priority ?? defaultActionPriority[action.id] ?? fallbackPriority,
    overflow:
      action.overflow ?? (action.render && !action.onSelect && !action.renderMenuItem ? "never" : "auto"),
  }))
  const fitOptions = {
    menuWidth: measured.menu || Object.values(measured.widths)[0] || 32,
    gap: measured.gap,
    collapseBelow,
    menuAlways: Boolean(menu),
  }
  // an action not measured yet is shown in the row once (all of them, before the paint), then the row is fitted
  const measuring =
    !measured.available || items.some((item) => item.overflow !== "always" && measured.widths[item.id] === undefined)
  const fit: ToolbarFit = measuring
    ? {
        inline: items.filter((item) => item.overflow !== "always").map((item) => item.id),
        menu: items.filter((item) => item.overflow === "always").map((item) => item.id),
        showMenu: Boolean(menu) || items.some((item) => item.overflow === "always"),
      }
    : // half a pixel of slack: the row is exactly as wide as its actions when all of them fit
      fitToolbar(items, { ...fitOptions, available: measured.available + 0.5 })
  // the toolbar asks for the width of all its actions and shrinks from there, so it never depends on what it shows
  const width = measuring ? undefined : fullWidth(items, fitOptions)
  const inline = shown.filter((action) => fit.inline.includes(action.id))
  const overflowed = shown.filter((action) => fit.menu.includes(action.id))

  /** One action as items of the "More actions" menu: icon and label. */
  const menuItem = (action: ChartAction) => {
    if (action.renderMenuItem) return <React.Fragment key={action.id}>{action.renderMenuItem()}</React.Fragment>
    if (action.id === "download" && !action.onSelect) {
      return (
        <DropdownMenuSub key={action.id}>
          <DropdownMenuSubTrigger className={itemClass}>
            <Download aria-hidden />
            {action.label}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className={cn("w-56", contentClass)}>{downloadItems}</DropdownMenuSubContent>
        </DropdownMenuSub>
      )
    }
    if (action.pressed !== undefined) {
      return (
        <DropdownMenuCheckboxItem
          key={action.id}
          checked={action.pressed}
          disabled={action.disabled}
          onCheckedChange={() => select(action)}
          className={itemClass}
        >
          {action.icon}
          {action.label}
        </DropdownMenuCheckboxItem>
      )
    }
    return (
      <DropdownMenuItem key={action.id} disabled={action.disabled} onSelect={() => select(action)} className={itemClass}>
        {action.icon}
        {action.label}
      </DropdownMenuItem>
    )
  }

  /** Arrow keys, Home and End move the focus between the buttons. */
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[data-slot="chart-toolbar-button"]:not(:disabled)')
    )
    const current = buttons.indexOf(document.activeElement as HTMLElement)
    if (current === -1) return
    event.preventDefault()
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? buttons.length - 1
          : (current + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length
    buttons[next]?.focus()
  }

  return (
    <div
      ref={root}
      role="toolbar"
      aria-label={labels.toolbar}
      data-slot="chart-toolbar"
      onKeyDown={onKeyDown}
      style={{ width }}
      className={cn("flex max-w-full min-w-0 shrink items-center gap-0.5 text-muted-foreground", className)}
    >
      {inline.map((action) => (
        <div key={action.id} data-slot="chart-toolbar-item" data-action={action.id} className="flex shrink-0">
          {action.render ? (
            action.render()
          ) : action.id === "download" && !action.onSelect ? (
            downloadMenu
          ) : (
            <Button
              variant="ghost"
              size="icon-sm"
              data-slot="chart-toolbar-button"
              aria-label={action.label}
              aria-pressed={action.pressed}
              title={action.label}
              disabled={action.disabled}
              onClick={() => select(action)}
              className={cn("aria-pressed:bg-accent aria-pressed:text-accent-foreground", buttonClass)}
            >
              {action.icon}
            </Button>
          )}
        </div>
      ))}
      {fit.showMenu ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              data-slot="chart-toolbar-button"
              aria-label={labels.more}
              title={labels.more}
              className={cn("shrink-0", buttonClass)}
              // measured by the toolbar; a data-slot of its own would replace the button's
              data-more=""
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className={cn("w-56", contentClass)}>
            {overflowed.map(menuItem)}
            {overflowed.length && menu ? <DropdownMenuSeparator /> : null}
            {menu}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      <span role="status" className="sr-only">
        {status?.text}
      </span>
    </div>
  )
}
