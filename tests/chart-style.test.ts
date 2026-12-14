import assert from "node:assert/strict"
import { describe, test } from "node:test"

import {
  axisProps,
  charsThatFit,
  chartMinHeight,
  rowsPlotHeight,
  MIN_PLOT_HEIGHT,
  indexLabel,
  legendEntry,
  chartPresets,
  chartStyleCode,
  defaultChartStyle,
  presetStyle,
  presetStyles,
  resolveChartStyle,
  showLegendFor,
  styledConfig,
  styleFormatter,
  withTone,
} from "@/components/charts/chart-style"

describe("presets", () => {
  test("every preset sets no colour", () => {
    for (const preset of chartPresets) {
      const text = JSON.stringify(presetStyles[preset])
      assert.doesNotMatch(text, /#[0-9a-f]{3,6}\b|oklch|rgb\(|hsl\(/i, preset)
    }
  })

  test("each purpose has its own tone", () => {
    assert.equal(presetStyle("research").tone, "serious")
    assert.equal(presetStyle("marketing").tone, "playful")
    assert.equal(presetStyle("business").tone, "neutral")
  })

  test("research is still and thin, marketing bold and moving", () => {
    assert.equal(presetStyle("research").animation, false)
    assert.ok(presetStyle("marketing").strokeWidth > presetStyle("research").strokeWidth)
    assert.ok(presetStyle("marketing").radius > presetStyle("business").radius)
  })
})

describe("tone", () => {
  test("playful is bolder and rounder, serious thinner, squarer and still", () => {
    const business = presetStyle("business")
    const playful = withTone(business, "playful")
    const serious = withTone(business, "serious")
    assert.ok(playful.strokeWidth > business.strokeWidth && business.strokeWidth > serious.strokeWidth)
    assert.ok(playful.radius > business.radius && business.radius > serious.radius)
    assert.equal(serious.animation, false)
    assert.equal(playful.areaFill, "gradient")
  })

  test("a preset at its own tone stays as it is", () => {
    assert.equal(withTone(presetStyle("research"), "serious"), presetStyle("research"))
  })

  test("research can be made playful, two steps", () => {
    const style = presetStyle("research", "playful")
    assert.equal(style.tone, "playful")
    assert.ok(style.animation)
    assert.ok(style.radius > 0)
  })
})

describe("resolution order", () => {
  test("without anything it is the library default", () => {
    assert.deepEqual(resolveChartStyle(undefined), defaultChartStyle)
  })

  test("the chart's preset wins over the provider's", () => {
    assert.equal(resolveChartStyle({ preset: "business" }, { preset: "research" }).preset, "research")
    assert.equal(resolveChartStyle({ preset: "business" }).preset, "business")
  })

  test("tone: chart, then provider, then the preset's own", () => {
    assert.equal(resolveChartStyle({ tone: "playful" }, { preset: "research" }).tone, "playful")
    assert.equal(resolveChartStyle({ tone: "playful" }, { preset: "research", tone: "neutral" }).tone, "neutral")
    assert.equal(resolveChartStyle({ preset: "marketing" }, { preset: "research" }).tone, "serious")
  })

  test("the provider's single knobs stay on top of any preset", () => {
    const style = resolveChartStyle({ preset: "business", radius: 0, export: { credit: true } as never }, { preset: "marketing" })
    assert.equal(style.radius, 0)
    assert.equal(style.export.credit, true)
    assert.equal(style.export.formats[0], "png")
  })
})

describe("helpers", () => {
  test("legend: own prop wins, then the style, only for more than one series", () => {
    const business = presetStyle("business")
    assert.equal(showLegendFor(business, false, 3), false)
    assert.equal(showLegendFor(business, undefined, 3), true)
    assert.equal(showLegendFor(business, undefined, 1), false)
    assert.equal(showLegendFor(defaultChartStyle, undefined, 3), false)
  })

  test("highlight keeps the first series in colour and greys the rest", () => {
    const config = { a: { label: "A", color: "var(--chart-1)" }, b: { label: "B", color: "var(--chart-2)" } }
    const shown = styledConfig(config, ["a", "b"], presetStyle("editorial"))
    assert.equal(shown.a.color, "var(--chart-1)")
    assert.match(shown.b.color, /--chart-muted/)
    assert.equal(shown.b.label, "B")
    assert.equal(styledConfig(config, ["a", "b"], presetStyle("business")), config)
  })

  test("number formats", () => {
    assert.equal(styleFormatter(defaultChartStyle), undefined)
    assert.match(styleFormatter(presetStyle("business"))!(1234567), /1[.,]2\s?M/)
    assert.equal(styleFormatter(presetStyle("research"))!(0.12345), (0.12).toLocaleString())
  })

  test("research draws axis lines and ticks, marketing none", () => {
    assert.ok(axisProps(presetStyle("research"), "value").axisLine)
    assert.equal(axisProps(presetStyle("marketing"), "index").axisLine, false)
    assert.equal(axisProps(presetStyle("business"), "index").axisLine !== false, true)
  })

  test("copy as code", () => {
    assert.equal(chartStyleCode({ preset: "editorial", tone: "playful" }), '<ChartStyleProvider preset="editorial" tone="playful">\n  …\n</ChartStyleProvider>')
  })
})

describe("tooltip titles and legend labels", () => {
  const payload = [{ payload: { region: "South", sales: 12 } }]
  test("a tooltip title takes the config label, else the index formatter, else the category", () => {
    assert.equal(indexLabel({ South: { label: "Süd" } }, "region")("South", payload), "Süd")
    assert.equal(indexLabel({}, "region", (value) => (value === "South" ? "Süd" : value))("South", payload), "Süd")
    assert.equal(indexLabel({}, "region")("South", payload), "South")
    assert.equal(indexLabel({}, "region")("x", []), "x")
  })
  test("a legend entry takes the series label, the slice label or the name", () => {
    assert.equal(legendEntry({ sales: { label: "Umsatz" } }, { dataKey: "sales", value: "sales" }).label, "Umsatz")
    assert.equal(legendEntry({ chrome: { label: "Chrome" } }, { value: "chrome", payload: { browser: "chrome" } }, "browser").label, "Chrome")
    assert.equal(legendEntry({}, { value: "Hydro, oil, other", payload: { name: "Hydro, oil, other" } }, "name").label, "Hydro, oil, other")
    assert.equal(legendEntry({}, { dataKey: "a" }).label, "a")
  })
})

describe("room for the plot next to a legend", () => {
  test("the chart is at least the legend plus the least plot height", () => {
    assert.equal(chartMinHeight(0), MIN_PLOT_HEIGHT)
    assert.equal(chartMinHeight(71.2), 72 + MIN_PLOT_HEIGHT)
    assert.ok(MIN_PLOT_HEIGHT >= 140)
  })

  test("a chart with one bar per row asks for room for every name", () => {
    // 20 rows at 12 px: 18 px a row, so the axis labels each one
    assert.equal(rowsPlotHeight(20, 12), 360)
    assert.equal(chartMinHeight(40, rowsPlotHeight(20, 12)), 400)
    // few rows: the least plot height still holds
    assert.equal(chartMinHeight(40, rowsPlotHeight(3, 12)), 40 + MIN_PLOT_HEIGHT)
  })

  test("names are cut to the width of the axis", () => {
    assert.equal(charsThatFit(100, 12), 14)
    // a name that sized its column fits it again
    assert.equal(charsThatFit("Engineers".length * 12 * 0.58, 12), 9)
    assert.equal(charsThatFit(10, 12), 4)
  })
})
