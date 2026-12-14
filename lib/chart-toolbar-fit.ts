/**
 * Which toolbar actions fit in a row and which go into the "More actions" menu. Plain numbers in, ids out, so it
 * runs anywhere and is easy to test; `ChartToolbar` measures the widths and calls it.
 */

/** "auto" moves into the menu when space runs out, "always" lives in the menu, "never" stays in the row. */
export type ToolbarOverflow = "auto" | "always" | "never"

export type ToolbarFitItem = {
  id: string
  /** The width of the action in the row, in pixels. */
  width: number
  /** Higher stays in the row longer. Default 50. */
  priority?: number
  overflow?: ToolbarOverflow
}

export type ToolbarFitOptions = {
  /** The width the toolbar may use. */
  available: number
  /** The width of the menu button. */
  menuWidth: number
  /** The space between two buttons. */
  gap?: number
  /** Below this width only the menu (and actions with `overflow: "never"`) stays in the row. */
  collapseBelow?: number
  /** Shows the menu even when every action fits, for example because it holds items of its own. */
  menuAlways?: boolean
}

export type ToolbarFit = {
  /** Ids shown in the row, in their order. */
  inline: string[]
  /** Ids shown in the menu, in their order. */
  menu: string[]
  /** Whether the menu button is shown. */
  showMenu: boolean
}

/** Priorities of the built-in actions: download, data view and explanation stay longest, full screen goes first. */
export const defaultActionPriority: Record<string, number> = {
  download: 100,
  data: 90,
  explain: 80,
  copy: 30,
  reset: 20,
  fullscreen: 10,
}

/** Priority of an action without one: between the data view and copy. */
export const fallbackPriority = 50

/** The width of a row of buttons with gaps between them. */
export function rowWidth(widths: readonly number[], gap = 0): number {
  if (!widths.length) return 0
  return widths.reduce((sum, width) => sum + width, 0) + gap * (widths.length - 1)
}

/** The width the toolbar needs to show every action that may be in the row (and the menu, when it has to show). */
export function fullWidth(items: readonly ToolbarFitItem[], options: Omit<ToolbarFitOptions, "available">): number {
  const row = items.filter((item) => item.overflow !== "always").map((item) => item.width)
  const menu = options.menuAlways || items.some((item) => item.overflow === "always")
  return rowWidth(menu ? [...row, options.menuWidth] : row, options.gap)
}

/**
 * Fills the row by priority (ties: earlier first) until the next action does not fit next to the menu button;
 * the rest goes into the menu. Stops at the first action that does not fit, so a lower priority never stays while
 * a higher one moves.
 */
export function fitToolbar(items: readonly ToolbarFitItem[], options: ToolbarFitOptions): ToolbarFit {
  const { available, menuWidth, gap = 0, collapseBelow = 0, menuAlways = false } = options
  const byId = (ids: Set<string>) => items.filter((item) => ids.has(item.id)).map((item) => item.id)
  const split = (inline: Set<string>): ToolbarFit => {
    const menu = items.filter((item) => !inline.has(item.id)).map((item) => item.id)
    return { inline: byId(inline), menu, showMenu: menu.length > 0 || menuAlways }
  }

  const always = items.filter((item) => item.overflow === "always")
  const never = items.filter((item) => item.overflow === "never")
  const auto = items.filter((item) => item.overflow !== "always" && item.overflow !== "never")

  // everything fits and nothing has to be in the menu: no menu button
  if (!always.length && !menuAlways && rowWidth([...never, ...auto].map((item) => item.width), gap) <= available) {
    return split(new Set([...never, ...auto].map((item) => item.id)))
  }

  // from here on something is in the menu, so the row keeps room for its button
  const inline = new Set(never.map((item) => item.id))
  if (available < collapseBelow) return split(inline)

  const used = [...never.map((item) => item.width)]
  const ranked = auto
    .map((item, index) => ({ item, index }))
    .sort((a, b) => (b.item.priority ?? fallbackPriority) - (a.item.priority ?? fallbackPriority) || a.index - b.index)
  for (const { item } of ranked) {
    if (rowWidth([...used, item.width, menuWidth], gap) > available) break
    used.push(item.width)
    inline.add(item.id)
  }
  return split(inline)
}
