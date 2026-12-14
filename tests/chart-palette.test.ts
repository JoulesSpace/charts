import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { contrast, distance } from "@/lib/chart-color"
import {
  applyFix,
  bestOrder,
  categoricalHues,
  checkTheme,
  completeTheme,
  generatePalette,
  generateTheme,
  paletteWarningText,
  themeToCss,
} from "@/lib/chart-palette"

const brands = ["#2a78d6", "#e11d48", "#16a34a", "#f59e0b", "#7c3aed", "#0f172a", "#ffffff", "oklch(0.7 0.15 200)"]

describe("generateTheme", () => {
  test("is deterministic", () => {
    assert.deepEqual(generateTheme("#2a78d6"), generateTheme("#2a78d6"))
  })

  test("gives five series colours by default and respects count", () => {
    assert.equal(generateTheme("#2a78d6").light.categorical.length, 5)
    assert.equal(generateTheme("#2a78d6", { count: 8 }).dark.categorical.length, 8)
    assert.equal(generateTheme("#2a78d6", { count: 40 }).light.categorical.length, 12)
  })

  test("throws on something that is not a colour", () => {
    assert.throws(() => generateTheme("not a colour"))
  })

  test("spreads hues evenly with neighbours far apart", () => {
    const hues = categoricalHues(0, 5)
    assert.deepEqual([...hues].sort((a, b) => a - b), [0, 72, 144, 216, 288])
    assert.notEqual(hues[1], 72)
  })

  test("gives ramps of nine steps that run from the background to strong", () => {
    const { light, dark } = generateTheme("#2a78d6")
    assert.equal(light.sequential.length, 9)
    assert.equal(light.diverging.length, 9)
    assert.ok(contrast(light.sequential[0], light.background) < contrast(light.sequential[8], light.background))
    assert.ok(contrast(dark.sequential[0], dark.background) < contrast(dark.sequential[8], dark.background))
  })
})

describe("generatePalette", () => {
  for (const brand of brands) {
    test(`${brand}: no errors, every mark readable on page and card in both modes`, () => {
      const { theme, warnings } = generatePalette(brand)
      assert.deepEqual(
        warnings.filter((warning) => warning.level === "error").map((warning) => warning.message),
        []
      )
      for (const mode of ["light", "dark"] as const) {
        const t = theme[mode]
        for (const color of t.categorical) {
          assert.ok(contrast(color, t.background) >= 3, `${mode} ${color} on background`)
          if (t.card) assert.ok(contrast(color, t.card) >= 3, `${mode} ${color} on card`)
        }
      }
    })
  }

  test("neighbours stay apart for full colour vision", () => {
    const { theme } = generatePalette("#2a78d6")
    const colors = theme.light.categorical
    for (let index = 1; index < colors.length; index++) assert.ok(distance(colors[index - 1], colors[index]) >= 0.1)
  })
})

describe("checkTheme", () => {
  const vivid = completeTheme({
    light: { categorical: ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4"] },
    dark: { categorical: ["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181"] },
  }).theme

  test("flags light colours below 3:1 on white and suggests a fix", () => {
    const low = checkTheme(vivid).filter((warning) => warning.code === "contrast" && warning.mode === "light")
    assert.deepEqual(low.map((warning) => warning.params?.color).sort(), ["chart-3", "chart-4", "chart-5"])
    for (const warning of low) {
      assert.ok(warning.fix?.kind === "lightness")
      assert.ok(contrast(warning.fix.to, "#ffffff") >= 3)
    }
  })

  test("checks the card surface too", () => {
    const theme = completeTheme({
      dark: { background: "#000000", card: "#3a3a3a", categorical: ["#3d4f9c", "#e8b600", "#00c2a8", "#ff7a59", "#c77dff"] },
      light: { categorical: ["#1f4fbf", "#a35e00", "#00806f", "#c2410c", "#7e22ce"] },
    }).theme
    const onCard = checkTheme(theme).filter((warning) => warning.params?.surface === "card")
    assert.ok(onCard.length > 0)
  })

  test("flags two colours that look the same", () => {
    const theme = completeTheme({ light: { categorical: ["#2563eb", "#2462ea", "#dc2626", "#16a34a", "#9333ea"] } }).theme
    assert.ok(checkTheme(theme).some((warning) => warning.code === "similar"))
  })

  test("flags pairs that collapse with a colour-vision deficiency", () => {
    const theme = completeTheme({ light: { categorical: ["#c0392b", "#6b8e23", "#2563eb", "#9333ea", "#0f766e"] } }).theme
    const cvd = checkTheme(theme).filter((warning) => warning.code === "cvd-similar")
    assert.ok(cvd.some((warning) => ["protanopia", "deuteranopia"].includes(String(warning.params?.vision))))
  })

  test("applying the fixes removes the error", () => {
    const [first] = checkTheme(vivid).filter((warning) => warning.code === "contrast" && warning.fix)
    const fixed = applyFix(vivid, first.fix!)
    assert.ok(!checkTheme(fixed).some((warning) => warning.code === "contrast" && warning.params?.color === first.params?.color && warning.mode === first.mode))
  })

  test("the best order keeps the first colour first", () => {
    assert.equal(bestOrder(vivid)[0], 0)
    assert.equal(new Set(bestOrder(vivid)).size, 5)
  })

  test("warnings read in English and German", () => {
    const [warning] = checkTheme(vivid).filter((item) => item.code === "contrast")
    assert.match(paletteWarningText(warning, "en"), /against the light page background/)
    assert.match(paletteWarningText(warning, "de"), /Seitenhintergrund/)
  })
})

describe("completeTheme", () => {
  test("derives dark mode, ramps and roles, and never changes given colours", () => {
    const given = ["#2a78d6", "#eb6834"]
    const { theme, derived } = completeTheme({ light: { categorical: given } })
    assert.deepEqual(theme.light.categorical.slice(0, 2), given)
    assert.equal(theme.light.categorical.length, 5)
    assert.ok(derived.includes("dark"))
    for (const color of theme.dark.categorical) assert.ok(contrast(color, theme.dark.background) >= 3)
  })
})

describe("themeToCss", () => {
  test("writes :root and .dark blocks in oklch", () => {
    const css = themeToCss(generatePalette("#2a78d6").theme)
    assert.match(css, /^:root \{\n {2}--chart-1: oklch\(/)
    assert.match(css, /\.dark \{/)
    assert.match(css, /--chart-seq-9:/)
    assert.match(css, /--chart-positive:/)
  })

  test("can write only the five shadcn tokens, in hex", () => {
    const css = themeToCss(generatePalette("#2a78d6").theme, { categoricalOnly: true, format: "hex" })
    assert.doesNotMatch(css, /seq|positive/)
    assert.equal(css.match(/--chart-\d: #[0-9a-f]{6};/g)?.length, 10)
  })
})

test("completion adds colours that stay apart from the given ones", () => {
  const { theme } = completeTheme({ light: { categorical: ["#2563eb", "#ea580c"] } })
  const [a, b, ...added] = theme.light.categorical
  for (const color of added) {
    assert.ok(distance(color, a) >= 0.1 && distance(color, b) >= 0.1, color)
  }
})
