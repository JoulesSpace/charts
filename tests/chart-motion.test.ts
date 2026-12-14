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

  test("races: continuous by default, stepped or none for research, overshoot for marketing, quick for dashboards", () => {
    assert.equal(chartMotion(defaultChartStyle).flow, "continuous")
    assert.equal(chartMotion(presetStyle("research")).flow, "stepped")
    assert.equal(chartMotion(presetStyle("business")).flow, "continuous")
    assert.equal(chartMotion(presetStyle("business")).rankOvershoot ?? 0, 0)
    assert.ok((chartMotion(presetStyle("marketing")).rankOvershoot ?? 0) > 0)
    assert.equal(chartMotion(presetStyle("marketing")).yDomain, "ease")
    const dashboard = chartMotion(presetStyle("dashboard"))
    assert.equal(dashboard.flow, "continuous")
    assert.ok(dashboard.transition < chartMotion(presetStyle("business")).transition)
    assert.ok((dashboard.rankTransition ?? 1) < (chartMotion(presetStyle("business")).rankTransition ?? 0))
    assert.equal(chartMotion(withTone(presetStyle("business"), "serious")).flow, "stepped")
    assert.ok((chartMotion(withTone(presetStyle("business"), "playful")).rankOvershoot ?? 0) > 0)
  })
})
