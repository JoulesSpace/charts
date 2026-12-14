import assert from "node:assert/strict"
import { describe, test } from "node:test"

import {
  defaultActionPriority,
  fitToolbar,
  fullWidth,
  rowWidth,
  type ToolbarFitItem,
} from "@/lib/chart-toolbar-fit"

// the built-in actions as the toolbar shows them: 32 px buttons, 2 px apart
const builtIns: ToolbarFitItem[] = ["download", "copy", "data", "fullscreen", "reset"].map((id) => ({
  id,
  width: 32,
  priority: defaultActionPriority[id],
}))
const options = { menuWidth: 32, gap: 2, collapseBelow: 80 }

describe("rowWidth", () => {
  test("adds widths and the gaps between them", () => {
    assert.equal(rowWidth([]), 0)
    assert.equal(rowWidth([32]), 32)
    assert.equal(rowWidth([32, 32, 32], 2), 100)
  })
})

describe("fitToolbar", () => {
  test("shows every action and no menu when they fit", () => {
    const fit = fitToolbar(builtIns, { ...options, available: 168 })
    assert.deepEqual(fit.inline, ["download", "copy", "data", "fullscreen", "reset"])
    assert.deepEqual(fit.menu, [])
    assert.equal(fit.showMenu, false)
  })

  test("moves full screen, reset and copy into the menu first", () => {
    // one pixel short of all five: the menu button takes the place of one, so three stay
    let fit = fitToolbar(builtIns, { ...options, available: 167 })
    assert.deepEqual(fit.inline, ["download", "copy", "data"])
    assert.deepEqual(fit.menu, ["fullscreen", "reset"])
    assert.equal(fit.showMenu, true)

    fit = fitToolbar(builtIns, { ...options, available: 120 })
    assert.deepEqual(fit.inline, ["download", "data"])
    assert.deepEqual(fit.menu, ["copy", "fullscreen", "reset"])
  })

  test("keeps the original order in the row and in the menu", () => {
    // reset ranks above full screen but stays behind it, as in the row
    const items = [...builtIns.slice(0, 3), builtIns[4], builtIns[3]]
    const fit = fitToolbar(items, { ...options, available: 167 })
    assert.deepEqual(fit.inline, ["download", "copy", "data"])
    assert.deepEqual(fit.menu, ["reset", "fullscreen"])
  })

  test("collapses everything into the menu below collapseBelow", () => {
    const fit = fitToolbar(builtIns, { ...options, available: 79 })
    assert.deepEqual(fit.inline, [])
    assert.equal(fit.menu.length, 5)
    assert.equal(fit.showMenu, true)
  })

  test("never stops at a lower priority while a higher one is in the menu", () => {
    const items: ToolbarFitItem[] = [
      { id: "wide", width: 200, priority: 95 },
      { id: "small", width: 32, priority: 10 },
    ]
    const fit = fitToolbar(items, { ...options, available: 120 })
    assert.deepEqual(fit.inline, [])
    assert.deepEqual(fit.menu, ["wide", "small"])
  })

  test("ties keep the earlier action in the row", () => {
    const items: ToolbarFitItem[] = ["a", "b", "c", "d"].map((id) => ({ id, width: 32 }))
    const fit = fitToolbar(items, { ...options, available: 100 })
    assert.deepEqual(fit.inline, ["a", "b"])
    assert.deepEqual(fit.menu, ["c", "d"])
  })

  test("overflow always lives in the menu, never stays in the row", () => {
    const items: ToolbarFitItem[] = [
      { id: "pinned", width: 32, priority: 0, overflow: "never" },
      { id: "download", width: 32, priority: 100 },
      { id: "export", width: 32, overflow: "always" },
    ]
    let fit = fitToolbar(items, { ...options, available: 500 })
    assert.deepEqual(fit.inline, ["pinned", "download"])
    assert.deepEqual(fit.menu, ["export"])
    assert.equal(fit.showMenu, true)

    fit = fitToolbar(items, { ...options, available: 40 })
    assert.deepEqual(fit.inline, ["pinned"])
    assert.deepEqual(fit.menu, ["download", "export"])
  })

  test("menuAlways shows the menu although every action fits", () => {
    const fit = fitToolbar(builtIns, { ...options, available: 500, menuAlways: true })
    assert.equal(fit.inline.length, 5)
    assert.equal(fit.showMenu, true)
  })

  test("is stable: the same width gives the same split, and more width never moves an action into the menu", () => {
    let previous = -1
    for (let available = 0; available <= 220; available += 1) {
      const fit = fitToolbar(builtIns, { ...options, available })
      assert.deepEqual(fit, fitToolbar(builtIns, { ...options, available }))
      assert.ok(fit.inline.length >= previous, `fewer actions at ${available} px`)
      previous = fit.inline.length
    }
  })
})

describe("fullWidth", () => {
  test("is the row with every action, plus the menu when it has to show", () => {
    assert.equal(fullWidth(builtIns, options), 168)
    assert.equal(fullWidth(builtIns, { ...options, menuAlways: true }), 202)
    assert.equal(fullWidth([...builtIns, { id: "x", width: 32, overflow: "always" }], options), 202)
  })
})

test("the explain view stays in the row after the data view and before copy", () => {
  assert.ok(defaultActionPriority.explain < defaultActionPriority.data)
  assert.ok(defaultActionPriority.explain > defaultActionPriority.copy)
})
