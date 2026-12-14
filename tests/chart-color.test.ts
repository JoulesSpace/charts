import assert from "node:assert/strict"
import { describe, test } from "node:test"

import {
  contrast,
  distance,
  findColors,
  formatOklch,
  hexToOklch,
  lightnessForContrast,
  oklchToHex,
  parseColor,
  simulateHex,
} from "@/lib/chart-color"

const near = (actual: number, expected: number, tolerance = 0.01) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`)

describe("parseColor", () => {
  test("reads hex in every length", () => {
    assert.equal(parseColor("#fff"), "#ffffff")
    assert.equal(parseColor("#FF8800"), "#ff8800")
    assert.equal(parseColor("#ff880080"), "#ff8800")
    assert.equal(parseColor("#f80c"), "#ff8800")
  })

  test("reads rgb, hsl, oklch, oklab and the shadcn v3 triple", () => {
    assert.equal(parseColor("rgb(255 0 0)"), "#ff0000")
    assert.equal(parseColor("rgba(0, 128, 255, 0.5)"), "#0080ff")
    assert.equal(parseColor("hsl(120 100% 50%)"), "#00ff00")
    assert.equal(parseColor("hsl(0.5turn 100% 50%)"), "#00ffff")
    assert.equal(parseColor("oklch(1 0 0)"), "#ffffff")
    assert.equal(parseColor("oklch(62.8% 0.2577 29.23)"), "#ff0000")
    assert.equal(parseColor("oklab(0 0 0)"), "#000000")
    assert.equal(parseColor("0 0% 100%"), "#ffffff")
    assert.equal(parseColor("white !important"), "#ffffff")
  })

  test("returns null for what is not a colour", () => {
    for (const input of ["", "var(--chart-1)", "transparent", "#12", "rgb(1 2)", "banana", "oklch(from red l c h)"]) {
      assert.equal(parseColor(input), null, input)
    }
  })

  test("maps colours outside sRGB into it", () => {
    const hex = parseColor("oklch(0.7 0.4 145)")
    assert.match(hex ?? "", /^#[0-9a-f]{6}$/)
    near(hexToOklch(hex!).l, 0.7, 0.02)
  })
})

describe("OKLCH", () => {
  test("round-trips hex", () => {
    for (const hex of ["#2a78d6", "#eb6834", "#1baf7a", "#000000", "#ffffff", "#808080"]) {
      assert.equal(oklchToHex(hexToOklch(hex)), hex)
    }
  })

  test("formats like shadcn/ui v4", () => {
    assert.equal(formatOklch("#ffffff"), "oklch(1 0 0)")
    assert.match(formatOklch("#2a78d6"), /^oklch\(0\.\d+ 0\.\d+ \d+(\.\d)?\)$/)
  })

  test("greys have no chroma", () => {
    near(hexToOklch("#808080").c, 0, 1e-3)
  })
})

describe("contrast", () => {
  test("matches WCAG 2.x", () => {
    near(contrast("#000000", "#ffffff"), 21)
    near(contrast("#ffffff", "#ffffff"), 1)
    near(contrast("#777777", "#ffffff"), 4.48)
    assert.equal(contrast("#2a78d6", "#ffffff"), contrast("#ffffff", "#2a78d6"))
  })

  test("lightnessForContrast reaches the target and keeps the hue", () => {
    const fixed = lightnessForContrast("#eda100", "#ffffff", 3)
    assert.ok(fixed)
    assert.ok(contrast(fixed, "#ffffff") >= 3)
    near(hexToOklch(fixed).h, hexToOklch("#eda100").h, 3)
    assert.equal(lightnessForContrast("#000000", "#ffffff", 3), "#000000")
  })
})

describe("colour-vision simulation", () => {
  test("keeps greys grey", () => {
    for (const vision of ["protanopia", "deuteranopia", "tritanopia"] as const) {
      const simulated = hexToOklch(simulateHex("#808080", vision))
      near(simulated.c, 0, 0.01)
    }
  })

  test("red and green move closer for red-green deficiencies", () => {
    const normal = distance("#d62728", "#2ca02c")
    assert.ok(distance("#d62728", "#2ca02c", "deuteranopia") < normal / 2)
    // protanopia also darkens red, so some lightness difference stays
    assert.ok(distance("#d62728", "#2ca02c", "protanopia") < normal * 0.75)
  })

  test("blue and yellow stay apart for red-green deficiencies", () => {
    assert.ok(distance("#1f77b4", "#ffd700", "deuteranopia") > 0.2)
  })
})

test("findColors picks colours out of free text", () => {
  assert.deepEqual(findColors("brand #2a78d6, accent: oklch(0.7 0.1 30) and rgb(1, 2, 3)"), [
    "#2a78d6",
    "oklch(0.7 0.1 30)",
    "rgb(1, 2, 3)",
  ])
})
