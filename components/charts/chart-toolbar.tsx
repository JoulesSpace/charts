"use client"

import * as React from "react"
import { Check, Copy, Download, Maximize2, Minimize2, RotateCcw, Table2 } from "lucide-react"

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
  fullScreen: string
  exitFullScreen: string
  reset: string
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
  fullScreen: "Full screen",
  exitFullScreen: "Exit full screen",
  reset: "Reset",
}

/** What the download menu remembers between exports. */
export type ChartExportSettings = {
  size: ChartExportSize
  theme: ChartExportTheme
  credit: boolean
}

/** One action of the toolbar: a button, or anything you render yourself. */
export type ChartAction = {
  /** "download", "copy", "data", "fullscreen" and "reset" are the built-in ones. */
  id: string
  label: string
  icon?: React.ReactNode
  onSelect?: () => void
  /** A toggle: shown as pressed. */
  pressed?: boolean
  disabled?: boolean
  /** Renders the action instead of a button, for example a menu. */
  render?: () => React.ReactNode
}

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
  /** Shows the "data" toggle: the current view and what happens when it is pressed. */
  view?: "chart" | "data"
  onViewChange?: (view: "chart" | "data") => void
  /** The element that goes full screen; default `target`. */
  fullScreenTarget?: React.RefObject<HTMLElement | null>
  /** Shows a reset button, for example to undo zoom or filters. */
  onReset?: () => void
  /** Add, remove or reorder actions: gets the built-in ones and returns the list to show. */
  actions?: (actions: ChartAction[]) => ChartAction[]
  /** Starting values of the download menu. */
  defaultSettings?: Partial<ChartExportSettings>
  labels?: Partial<ChartToolbarLabels>
  className?: string
}

const noSubscription = () => () => {}

/** The element of a ref, read when an action runs (never during render). */
const elementOf = (ref: React.RefObject<HTMLElement | null> | undefined) => ref?.current ?? null

const sizes: ChartExportSize[] = ["auto", "1:1", "4:5", "9:16", "16:9"]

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
  fullScreenTarget = target,
  onReset,
  actions,
  defaultSettings,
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

  const downloadMenu = (
    <DropdownMenu key="download">
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          data-slot="chart-toolbar-button"
          aria-label={labels.download}
          title={labels.download}
        >
          {status?.id === "download" ? <Check /> : <Download />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onSelect={() => download("png")}>{labels.png}</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => download("svg")}>{labels.svg}</DropdownMenuItem>
        {data ? (
          <>
            <DropdownMenuItem
              onSelect={() => run(async () => downloadCsv(data, fileBase(), columns), labels.downloaded, "download")}
            >
              {labels.csv}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => run(() => copyCsv(data, columns), labels.copiedData, "download")}>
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
            <DropdownMenuRadioItem key={size} value={size} onSelect={(event) => event.preventDefault()}>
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
          <DropdownMenuRadioItem value="auto" onSelect={(event) => event.preventDefault()}>
            {labels.themeAuto}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="light" onSelect={(event) => event.preventDefault()}>
            {labels.themeLight}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark" onSelect={(event) => event.preventDefault()}>
            {labels.themeDark}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem
          checked={settings.credit}
          onCheckedChange={(credit) => setSettings({ ...settings, credit: credit === true })}
          onSelect={(event) => event.preventDefault()}
        >
          {labels.credit}
        </DropdownMenuCheckboxItem>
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

  if (onViewChange) {
    defaults.push({
      id: "data",
      label: labels.dataView,
      icon: <Table2 />,
      pressed: view === "data",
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
    if (id === "data") onViewChange?.(view === "data" ? "chart" : "data")
    if (id === "reset") onReset?.()
    if (id === "fullscreen") {
      if (fullScreen) void document.exitFullscreen()
      else void elementOf(fullScreenTarget)?.requestFullscreen?.()
    }
  }

  const shown = actions ? actions(defaults) : defaults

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
      role="toolbar"
      aria-label={labels.toolbar}
      data-slot="chart-toolbar"
      onKeyDown={onKeyDown}
      className={cn("flex items-center gap-0.5 text-muted-foreground", className)}
    >
      {shown.map((action) =>
        action.render ? (
          <React.Fragment key={action.id}>{action.render()}</React.Fragment>
        ) : action.id === "download" && !action.onSelect ? (
          downloadMenu
        ) : (
          <Button
            key={action.id}
            variant="ghost"
            size="icon-sm"
            data-slot="chart-toolbar-button"
            aria-label={action.label}
            aria-pressed={action.pressed}
            title={action.label}
            disabled={action.disabled}
            onClick={action.onSelect ?? (() => builtIn(action.id))}
            className="aria-pressed:bg-accent aria-pressed:text-accent-foreground"
          >
            {action.icon}
          </Button>
        )
      )}
      <span role="status" className="sr-only">
        {status?.text}
      </span>
    </div>
  )
}
