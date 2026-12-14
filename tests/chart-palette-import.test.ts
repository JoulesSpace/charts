import assert from "node:assert/strict"
import { describe, test } from "node:test"

import {
  cssBlocks,
  detectFormat,
  importColorList,
  importDesignTokens,
  importPalette,
  importShadcnCss,
  importTailwind,
  tailwindColor,
} from "@/lib/chart-palette-import"

const shadcnTheme = `
@layer base {
  :root {
    --background: oklch(1 0 0);
    --card: oklch(0.985 0 0);
    --primary: oklch(0.55 0.2 260); /* brand */
    --chart-1: oklch(0.6 0.18 250);
    --chart-2: hsl(25 90% 50%);
    --chart-3: #0f9d74;
    --chart-4: 45 95% 45%;
    --chart-5: rgb(200 60 140);
    --sidebar: var(--background);
  }
  .dark {
    --background: oklch(0.15 0 0);
    --chart-1: oklch(0.7 0.16 250);
    --chart-2: oklch(0.72 0.17 45);
  }
}`

describe("importShadcnCss", () => {
  test("reads light and dark blocks in every notation", () => {
    const { found, theme } = importShadcnCss(shadcnTheme)
    assert.equal(found.light?.categorical?.length, 5)
    assert.equal(found.dark?.categorical?.length, 2)
    assert.equal(found.light?.categorical?.[2], "#0f9d74")
    assert.equal(theme.dark.categorical.length, 5)
    assert.equal(found.light?.card, "#fafafa")
  })

  test("reads dark mode from prefers-color-scheme and data-theme", () => {
    const media = importShadcnCss(":root { --chart-1: #111111 } @media (prefers-color-scheme: dark) { :root { --chart-1: #eeeeee } }")
    assert.equal(media.found.dark?.categorical?.[0], "#eeeeee")
    const attribute = importShadcnCss(":root { --chart-1: #111111 } [data-theme='dark'] { --chart-1: #dddddd }")
    assert.equal(attribute.found.dark?.categorical?.[0], "#dddddd")
  })

  test("accepts bare declarations and reports unreadable values", () => {
    const { found, warnings } = importShadcnCss("--chart-1: #2a78d6; --chart-2: nonsense;")
    assert.deepEqual(found.light?.categorical, ["#2a78d6"])
    assert.ok(warnings.some((warning) => warning.code === "import-invalid" && warning.params?.name === "--chart-2"))
  })

  test("cssBlocks skips comments and keeps nesting apart", () => {
    const blocks = cssBlocks("/* :root { --x: 1 } */ .a { --y: 2; } @media (x) { .b { --z: 3 } }")
    assert.deepEqual(blocks.map((block) => [block.selector, Object.keys(block.variables)]), [
      [".a", ["--y"]],
      [".b", ["--z"]],
    ])
  })
})

describe("importTailwind", () => {
  test("resolves names, also with utility prefixes and greys", () => {
    assert.equal(tailwindColor("white"), "#ffffff")
    assert.match(tailwindColor("bg-blue-500") ?? "", /^#[0-9a-f]{6}$/)
    assert.match(tailwindColor("neutral-500") ?? "", /^#[0-9a-f]{6}$/)
    assert.equal(tailwindColor("blue-450"), null)
    assert.equal(tailwindColor("banana-500"), null)
  })

  test("names give light colours and lighter dark partners", () => {
    const { found, warnings } = importTailwind("blue-600, emerald-600 amber-500; rose-600 violet-600 nope-500")
    assert.equal(found.light?.categorical?.length, 5)
    assert.equal(found.light?.categorical?.[0], tailwindColor("blue-600"))
    assert.equal(found.dark?.categorical?.[0], tailwindColor("blue-400"))
    assert.ok(warnings.some((warning) => warning.code === "import-unknown" && warning.params?.value === "nope-500"))
  })

  test("a @theme block maps chart variables by name, else one colour per family", () => {
    const named = importTailwind("@theme { --color-chart-1: #123456; --color-chart-2: #654321; }")
    assert.deepEqual(named.found.light?.categorical, ["#123456", "#654321"])
    const families = importTailwind("@theme { --color-brand-500: #2a78d6; --color-brand-600: #1d5fb0; --color-accent-500: #eb6834; }")
    assert.deepEqual(families.found.light?.categorical, ["#2a78d6", "#eb6834"])
    assert.equal(families.found.light?.roles?.brand, "#1d5fb0")
  })
})

describe("importDesignTokens", () => {
  test("reads light and dark sets with aliases into a shared set", () => {
    const tokens = {
      primitives: { color: { $type: "color", blue: { 600: { $value: "#1d5fb0" }, 300: { $value: "#7fb2f0" } }, orange: { $value: "#eb6834" } } },
      light: { chart: { 1: { $value: "{color.blue.600}", $type: "color" }, 2: { $value: "{color.orange}", $type: "color" } }, background: { $type: "color", $value: "#ffffff" } },
      dark: { chart: { 1: { $value: "{color.blue.300}", $type: "color" } }, background: { $type: "color", $value: "#101010" } },
    }
    const { found, warnings } = importDesignTokens(JSON.stringify(tokens))
    assert.deepEqual(found.light?.categorical, ["#1d5fb0", "#eb6834"])
    assert.deepEqual(found.dark?.categorical, ["#7fb2f0"])
    assert.equal(found.dark?.background, "#101010")
    assert.ok(!warnings.some((warning) => warning.code === "import-alias"))
  })

  test("reads per-token modes of a Figma variables export and the object colour form", () => {
    const tokens = {
      data: {
        1: { $type: "color", $value: "#2a78d6", $extensions: { "com.figma": { modes: { Light: "#2a78d6", Dark: "#5ea0f0" } } } },
        2: { $type: "color", $value: { colorSpace: "srgb", components: [1, 0.5, 0] } },
      },
    }
    const { found } = importDesignTokens(tokens)
    assert.deepEqual(found.light?.categorical, ["#2a78d6", "#ff8000"])
    assert.deepEqual(found.dark?.categorical, ["#5ea0f0", "#ff8000"])
  })

  test("a brand scale becomes the sequential ramp and the brand role", () => {
    const steps = Object.fromEntries([100, 300, 600, 700, 900].map((step, index) => [step, { $value: ["#e0ecfb", "#9cc3f2", "#2a78d6", "#1d5fb0", "#0e2f58"][index] }]))
    const { found } = importDesignTokens({ color: { $type: "color", brand: steps } })
    assert.equal(found.light?.sequential?.length, 5)
    // the step nearest to 600 in light mode
    assert.equal(found.light?.roles?.brand, "#2a78d6")
  })

  test("reports broken JSON and dangling aliases", () => {
    assert.ok(importDesignTokens("{ nope").warnings.some((warning) => warning.code === "import-json"))
    const dangling = importDesignTokens({ chart: { 1: { $type: "color", $value: "{color.missing}" } } })
    assert.ok(dangling.warnings.some((warning) => warning.code === "import-alias"))
  })
})

describe("importColorList", () => {
  test("reads any notation and a dark part", () => {
    const { found } = importColorList("#2a78d6, oklch(0.65 0.18 45)\nrgb(27 175 122)\ndark:\n#5ea0f0 #ff9a6a")
    assert.equal(found.light?.categorical?.length, 3)
    assert.deepEqual(found.dark?.categorical, ["#5ea0f0", "#ff9a6a"])
  })

  test("warns about words that are no colour and about empty input", () => {
    assert.ok(importColorList("#2a78d6 #zzz").warnings.some((warning) => warning.code === "import-unknown"))
    assert.ok(importColorList("").warnings.some((warning) => warning.code === "import-empty"))
  })
})

describe("detectFormat and importPalette", () => {
  test("detect the format", () => {
    assert.equal(detectFormat(shadcnTheme), "shadcn")
    assert.equal(detectFormat("--chart-1: #fff;"), "shadcn")
    assert.equal(detectFormat("@theme { --color-brand-500: #2a78d6; }"), "tailwind")
    assert.equal(detectFormat("blue-500 rose-500"), "tailwind")
    assert.equal(detectFormat('{ "chart": {} }'), "tokens")
    assert.equal(detectFormat("#2a78d6 #eb6834"), "list")
  })

  test("every result is a complete, checked theme", () => {
    for (const input of [shadcnTheme, "blue-600 rose-600", "#2a78d6 #eb6834", '{ "chart-1": { "$type": "color", "$value": "#2a78d6" } }']) {
      const { theme, warnings } = importPalette(input)
      assert.ok(theme.light.categorical.length >= 5)
      assert.ok(theme.dark.categorical.length >= 5)
      assert.ok(Array.isArray(warnings))
    }
  })
})
