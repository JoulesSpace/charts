import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { chartMotion, defaultChartMotion, defaultChartStyle, presetStyle, resolveChartStyle, withTone } from "@/components/charts/chart-style"

describe("motion tokens of the presets", () => {
  test("research does not move, marketing overshoots, business is calm", () => {
    assert.equal(chartMotion(presetStyle("research")).tween, false)
    assert.equal(chartMotion(presetStyle("marketing")).easing, "lively")
    assert.ok(chartMotion(presetStyle("marketing")).stagger > 0)
    assert.equal(chartMotion(presetStyle("business")).easing, "calm")
    assert.equal(chartMotion(presetStyle("business")).stagger, 0)
  })

  test("without a preset the library default applies", () => {
    assert.deepEqual(chartMotion(defaultChartStyle), defaultChartMotion)
  })

  test("tone moves the motion: serious cuts, playful overshoots", () => {
    assert.equal(chartMotion(withTone(presetStyle("business"), "serious")).tween, false)
    assert.equal(chartMotion(withTone(presetStyle("business"), "playful")).easing, "lively")
    assert.equal(chartMotion(presetStyle("research", "neutral")).tween, true)
    assert.ok(chartMotion(presetStyle("research", "neutral")).transition > 0)
  })

  test("a provider can set its own motion", () => {
    const style = resolveChartStyle({ motion: { tween: true, transition: 2, hold: 0, easing: "linear", stagger: 0 } }, { preset: "business" })
    assert.equal(chartMotion(style).transition, 2)
  })
})
