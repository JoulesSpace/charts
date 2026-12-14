// German pages: the gallery and motion examples show German texts, labels and names (the example files stay
// English, the numbers stay).
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { describe, test } from "node:test"

import { deNumber, dePercent, localizedProps, localizedRows, type ExampleTexts } from "@/lib/example-texts"
import { examplesGerman } from "@/lib/examples-german"
import { beforeGerman, galleryGerman } from "@/lib/gallery/german"
import { gallery } from "@/lib/gallery/meta"

/** The source of an example file without carriage returns. */
const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n")

/** The keys of `const config = { ... }` in an example file. */
function configKeys(code: string): string[] {
  const start = code.indexOf("const config = {")
  if (start === -1) return []
  const body = code.slice(start, code.indexOf("} satisfies ChartConfig", start))
  return [...body.matchAll(/^\s+(?:"([^"]+)"|(\w+)):/gm)].map((match) => match[1] ?? match[2])
}

/** The text props the example sets in its JSX (title="...", note="..."), without years and column names (note="event"). */
function textProps(code: string): string[] {
  return [...code.matchAll(/^\s+(title|subtitle|source|note|description|centerLabel)="([^"]*)"/gm)]
    .filter((match) => !/^(\d{4}|[a-z]\w*)$/.test(match[2]))
    .map((match) => match[1])
}

/** The strings of column `column` in the rows of an example file. */
function columnTexts(code: string, column: string): string[] {
  return [...code.matchAll(new RegExp(`\\b${column}: "([^"]*)"`, "g"))].map((match) => match[1])
}

const allTexts = (texts: ExampleTexts): string[] => [
  ...[texts.title, texts.subtitle, texts.source, texts.note, texts.description, texts.centerLabel, texts.centerValue].filter(
    (text): text is string => typeof text === "string"
  ),
  ...Object.values(texts.labels ?? {}),
  ...Object.values(texts.values ?? {}).flatMap((names) => Object.values(names)),
]

describe("German texts of the gallery", () => {
  test("every gallery chart has German texts for each English text prop and every config label", () => {
    for (const entry of gallery) {
      const texts = galleryGerman[entry.file]
      assert.ok(texts, `${entry.file}: no German texts in lib/gallery/german.ts`)
      const code = read(`components/gallery/${entry.file}.tsx`)
      for (const prop of textProps(code)) assert.ok(texts[prop as keyof ExampleTexts], `${entry.file}: German ${prop} missing`)
      for (const key of configKeys(code)) {
        const label = new RegExp(`^\\s+(?:"${key}"|${key}): \\{ label: "([^"]*)"`, "m").exec(code)?.[1] ?? ""
        // years and names that read the same in German need no entry
        if (/^\d{4}$/.test(label) || ["Wind", "Solar", "Gas", "Venus", "Mars", "EU"].includes(label)) continue
        assert.ok(texts.labels?.[key], `${entry.file}: German label of "${key}" (${label}) missing`)
      }
    }
  })

  test("German names cover every value of a translated column, and no German text keeps English words", () => {
    for (const [file, texts] of Object.entries(galleryGerman)) {
      const code = read(`components/gallery/${file}.tsx`)
      for (const [column, names] of Object.entries(texts.values ?? {})) {
        for (const value of columnTexts(code, column)) assert.ok(value in names, `${file}: no German name for ${column} "${value}"`)
      }
      for (const text of allTexts(texts)) {
        assert.doesNotMatch(text, /\b(the|and|of|from|Source)\b/, `${file}: ${text}`)
        assert.doesNotMatch(text, /[\u2013\u2014]/, `${file}: long dash in ${text}`)
      }
    }
  })

  test("every makeover has German texts for its before chart", () => {
    for (const entry of gallery.filter((item) => item.makeover)) assert.ok(beforeGerman[entry.slug], entry.slug)
  })
})

describe("German texts of the motion examples", () => {
  const motion = readdirSync("components/examples")
    .filter((file) => /^(bar-race|line-race|tile-map)/.test(file))
    .map((file) => file.replace(/\.tsx$/, ""))

  test("every race and map example has German texts for its text props and the player buttons", () => {
    assert.ok(motion.length >= 8)
    for (const name of motion) {
      const texts = examplesGerman[name]
      assert.ok(texts, `${name}: no German texts in lib/examples-german.ts`)
      for (const prop of textProps(read(`components/examples/${name}.tsx`))) assert.ok(texts[prop as keyof ExampleTexts], `${name}: German ${prop} missing`)
      assert.equal((texts.props?.labels as { play?: string } | undefined)?.play, "Abspielen", name)
    }
  })

  test("the map notes are translated, every one of them", () => {
    const code = read("components/examples/tile-map-demo.tsx")
    const events = [...code.matchAll(/^\s+\d{4}: "([^"]+)",$/gm)].map((match) => match[1])
    assert.equal(events.length, 10)
    for (const event of events) assert.ok(examplesGerman["tile-map-demo"].values?.event?.[event], event)
  })
})

describe("German texts of the chart examples", () => {
  const charts = readdirSync("components/examples")
    .filter((file) => !/^(bar-race|line-race|tile-map)/.test(file))
    .map((file) => file.replace(/\.tsx$/, ""))
  // labels that read the same in German
  const same = /^(\d{4}|Desktop|Wind|Solar|Chrome|Safari|Firefox|Edge|Anna|Ben|Neutral|Support|Design|Chat|Remote|Plan|Change|Score|Response)$/

  test("every chart example has German texts for its text props and its English config labels", () => {
    assert.ok(charts.length >= 60)
    for (const name of charts) {
      const code = read(`components/examples/${name}.tsx`)
      const texts = examplesGerman[name]
      const labels = configKeys(code).flatMap((key) => {
        const label = new RegExp(`^\\s+(?:"${key}"|${key}): \\{ label: "([^"]*)"`, "m").exec(code)?.[1]
        return label && !same.test(label) ? [[key, label]] : []
      })
      if (!labels.length && !textProps(code).length) continue
      assert.ok(texts, `${name}: no German texts in lib/examples-german-charts.ts`)
      for (const prop of textProps(code)) assert.ok(texts[prop as keyof ExampleTexts], `${name}: German ${prop} missing`)
      for (const [key, label] of labels) {
        const chartConfig = texts.props?.chartConfig as Record<string, { label?: string }> | undefined
        assert.ok(texts.labels?.[key] ?? chartConfig?.[key]?.label, `${name}: German label of "${key}" (${label}) missing`)
      }
    }
  })

  test("labels name keys of the config, names cover their whole column, and no English is left", () => {
    for (const name of charts) {
      const texts = examplesGerman[name]
      if (!texts) continue
      const code = read(`components/examples/${name}.tsx`)
      const keys = configKeys(code)
      for (const key of Object.keys(texts.labels ?? {})) assert.ok(keys.includes(key), `${name}: no config key "${key}"`)
      for (const [column, names] of Object.entries(texts.values ?? {})) {
        const values = columnTexts(code, column)
        assert.ok(values.length, `${name}: no column "${column}"`)
        for (const value of values) assert.ok(value in names, `${name}: no German name for ${column} "${value}"`)
      }
      for (const text of allTexts(texts)) {
        assert.doesNotMatch(text, /\b(the|and|of|from|Source|made-up)\b/, `${name}: ${text}`)
        assert.doesNotMatch(text, /[\u2013\u2014]/, `${name}: long dash in ${text}`)
      }
    }
  })

  test("a highlighted or annotated row that is renamed in German is named in German too", () => {
    for (const [name, texts] of Object.entries(examplesGerman)) {
      const renamed = Object.values(texts.values ?? {}).flatMap((names) => Object.entries(names).filter(([en, de]) => en !== de).map(([en]) => en))
      const highlight = texts.props?.highlight
      for (const value of [highlight].flat().filter((item): item is string => typeof item === "string")) assert.ok(!renamed.includes(value), `${name}: highlight "${value}"`)
      for (const note of (texts.props?.annotations as { x?: unknown; from?: unknown; to?: unknown; value?: unknown }[] | undefined) ?? []) {
        for (const value of [note.x, note.from, note.to, note.value]) assert.ok(typeof value !== "string" || !renamed.includes(value), `${name}: annotation at "${value}"`)
      }
    }
  })
})

describe("laying texts over an example", () => {
  const own = {
    title: "Planets",
    config: { share: { label: "Share", color: "var(--chart-1)" }, other: { label: "Other" } },
    data: [{ planet: "Mercury", share: 1 }],
  }

  test("texts, labels and extra props replace the example's; colours and other keys stay", () => {
    const props = localizedProps(own, { title: "Planeten", labels: { share: "Anteil" }, props: { valueFormatter: dePercent } })
    assert.equal(props.title, "Planeten")
    assert.deepEqual(props.config, { share: { label: "Anteil", color: "var(--chart-1)" }, other: { label: "Other" } })
    assert.equal(typeof props.valueFormatter, "function")
    assert.equal("data" in props, false)
  })

  test("without texts nothing changes", () => {
    assert.deepEqual(localizedProps(own, undefined), {})
    const rows = [{ planet: "Mercury" }]
    assert.equal(localizedRows(rows, undefined), rows)
  })

  test("names in rows are replaced, numbers and unknown names stay, the rows passed in are not changed", () => {
    const rows = [
      { planet: "Mercury", share: 0.1 },
      { planet: "Pluto", share: 0 },
    ]
    const shown = localizedRows(rows, { values: { planet: { Mercury: "Merkur" } } })
    assert.deepEqual(shown, [
      { planet: "Merkur", share: 0.1 },
      { planet: "Pluto", share: 0 },
    ])
    assert.equal(rows[0].planet, "Mercury")
    assert.equal(shown[1], rows[1])
  })

  test("German numbers use a decimal comma and a dot between thousands", () => {
    assert.equal(deNumber(4515.5), "4.515,5")
    assert.equal(dePercent(27.2), "27,2 %")
  })
})
