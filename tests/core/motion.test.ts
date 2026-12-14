import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { describe, test } from "node:test"

import {
  backOut,
  barRaceFrames,
  buildTimeline,
  cssColor,
  cubicBezier,
  easings,
  exportFrames,
  frameAtPosition,
  frameTimes,
  frameToSvg,
  interpolateFrame,
  ladderFrames,
  lightTokenColors,
  lineRaceFrame,
  matchByKey,
  mixColor,
  mixPlain,
  niceMax,
  parseColor,
  positionAt,
  sampleTimeline,
  sceneStream,
  spreadLabels,
  spring,
  springPosition,
  staggered,
  tileMapFrames,
  timelineFrame,
  truncatePolyline,
  type Frame,
  type RaceStep,
  wrapLines,
} from "@/lib/core/motion/index"

const close = (actual: number, expected: number, digits = 6) =>
  assert.ok(Math.abs(actual - expected) < 10 ** -digits, `${actual} is not close to ${expected}`)

const hash = (text: string) => createHash("sha256").update(text).digest("hex")

describe("easing", () => {
  test("every named easing starts at 0 and ends at 1", () => {
    for (const [name, ease] of Object.entries(easings)) {
      close(ease(0), 0)
      close(ease(1), 1)
      assert.ok(Number.isFinite(ease(0.5)), name)
    }
  })

  test("back-out overshoots and settles", () => {
    const ease = backOut()
    const peak = Math.max(...Array.from({ length: 101 }, (_, index) => ease(index / 100)))
    assert.ok(peak > 1.05 && peak < 1.15, String(peak))
  })

  test("cubic-bezier matches the CSS ease curve", () => {
    const ease = cubicBezier(0.25, 0.1, 0.25, 1)
    close(ease(0.5), 0.8024033877399112, 4)
    const linear = cubicBezier(0.3, 0.3, 0.7, 0.7)
    close(linear(0.42), 0.42, 5)
  })

  test("a spring follows the damped oscillator and ends exactly at 1", () => {
    close(springPosition(0), 0)
    // critically damped: 1 - e^(-w t)(1 + w t), w = 10
    close(springPosition(0.1, { stiffness: 100, damping: 20 }), 1 - Math.exp(-1) * 2)
    const ease = spring({ stiffness: 170, damping: 10 })
    assert.equal(ease(1), 1)
    assert.ok(Math.max(...Array.from({ length: 50 }, (_, index) => ease(index / 50))) > 1, "underdamped overshoots")
  })

  test("stagger: overlap 1 moves together, 0 one after another", () => {
    assert.equal(staggered(0.3, 2, 4, 1), 0.3)
    assert.equal(staggered(0.2, 0, 4, 0), 0.8)
    assert.equal(staggered(0.2, 3, 4, 0), 0)
    assert.equal(staggered(1, 3, 4, 0), 1)
  })
})

describe("timeline", () => {
  const timeline = buildTimeline({ count: 3, hold: 1, transition: 0.5, intro: 0.5, outro: 1 })

  test("segments add up: intro, hold, transition, hold, transition, hold, outro", () => {
    assert.deepEqual(
      timeline.segments.map((segment) => segment.kind),
      ["intro", "hold", "transition", "hold", "transition", "hold", "outro"]
    )
    assert.equal(timeline.duration, 5.5)
  })

  test("sampling is a pure function of time", () => {
    const sample = sampleTimeline(timeline, 1.75)
    assert.deepEqual(sample, sampleTimeline(timeline, 1.75))
    assert.equal(sample.kind, "transition")
    assert.equal(sample.from, 0)
    assert.equal(sample.to, 1)
    close(sample.progress, 0.5)
    assert.equal(sample.index, 1)
    close(positionAt(timeline, 1.75), 0.5)
  })

  test("times out of range clamp to the ends", () => {
    assert.equal(sampleTimeline(timeline, -3).from, 0)
    assert.equal(sampleTimeline(timeline, 99).to, 2)
    assert.equal(sampleTimeline(timeline, Number.NaN).time, 0)
  })

  test("a transition of 0 cuts", () => {
    const cut = buildTimeline({ count: 3, hold: 1, transition: 0, outro: 0 })
    assert.equal(cut.duration, 3)
    assert.equal(cut.segments.filter((segment) => segment.kind === "transition").length, 0)
    assert.equal(positionAt(cut, 1.5), 1)
  })

  test("frame times come from the index, without drift", () => {
    const times = frameTimes(60, 30)
    assert.equal(times.length, 1801)
    assert.equal(times[1800], 60)
    assert.equal(times[3], 0.1)
  })
})

describe("colours", () => {
  test("two mixes of one pair interpolate their share", () => {
    assert.equal(mixColor("mix(chart-1 20%, muted)", "mix(chart-1 80%, muted)", 0.5), "mix(chart-1 50%, muted)")
    assert.equal(mixColor("chart-1", "mix(chart-1 40%, muted)", 0.5), "mix(chart-1 70%, muted)")
    assert.equal(mixColor("chart-1", "chart-2", 0.25), "mix(chart-1 75%, chart-2)")
    assert.equal(mixColor("chart-1", "chart-2", 1), "chart-2")
  })

  test("tokens become CSS variables on screen and plain colours in files", () => {
    assert.equal(cssColor("chart-1"), "var(--chart-1)")
    assert.equal(cssColor("var(--chart-2)", lightTokenColors), "#eb6834")
    assert.equal(cssColor("mix(chart-1 50%, muted)"), "color-mix(in oklab, var(--chart-1) 50%, var(--muted))")
    assert.match(cssColor("mix(chart-1 50%, muted)", lightTokenColors), /^#[0-9a-f]{6}$/)
  })

  test("colour parsing and oklab mixing", () => {
    assert.deepEqual(parseColor("#fff"), [1, 1, 1, 1])
    const grey = parseColor("oklch(0.556 0 0)")
    assert.ok(grey && Math.abs(grey[0] - 0.451) < 0.01)
    assert.equal(mixPlain("#000000", 1, "#ffffff"), "#000000")
    assert.equal(mixPlain("#000000", 0, "#ffffff"), "#ffffff")
    assert.equal(mixPlain("var(--x)", 0.5, "#ffffff"), undefined)
  })
})

const rect = (key: string, x: number, extra: object = {}) =>
  ({ kind: "rect", key, x, y: 0, width: 10, height: 10, fill: "chart-1", ...extra }) as const

describe("keyed marks", () => {
  const a: Frame = { width: 100, height: 100, marks: [rect("a", 0), rect("b", 50)] }
  const b: Frame = { width: 100, height: 100, marks: [rect("a", 20), rect("c", 80, { enter: { y: 100 } })] }

  test("matching by key: update, enter, exit", () => {
    const match = matchByKey(a.marks, b.marks)
    assert.deepEqual(match.update.map(([, mark]) => mark.key), ["a"])
    assert.deepEqual(match.enter.map((mark) => mark.key), ["c"])
    assert.deepEqual(match.exit.map((mark) => mark.key), ["b"])
  })

  test("marks move, enter from their enter state and fade out", () => {
    const middle = interpolateFrame(a, b, 0.5)
    const byKey = Object.fromEntries(middle.marks.map((mark) => [mark.key, mark]))
    assert.equal((byKey.a as { x: number }).x, 10)
    assert.equal((byKey.c as { y: number }).y, 50)
    assert.equal(byKey.c.opacity, 0.5)
    assert.equal(byKey.b.opacity, 0.5)
    assert.equal(interpolateFrame(a, b, 0), a)
    assert.equal(interpolateFrame(a, b, 1), b)
  })

  test("numbers count between frames", () => {
    const format = (value: number) => value.toFixed(0)
    const from: Frame = { width: 10, height: 10, marks: [{ kind: "text", key: "v", x: 0, y: 0, size: 12, fill: "foreground", text: "0", value: 0, format }] }
    const to: Frame = { width: 10, height: 10, marks: [{ kind: "text", key: "v", x: 0, y: 0, size: 12, fill: "foreground", text: "100", value: 100, format }] }
    const middle = interpolateFrame(from, to, 0.25).marks[0]
    assert.equal(middle.kind === "text" && middle.text, "25")
  })

  test("a springy easing overshoots between frames", () => {
    const overshoot = interpolateFrame(a, b, 0.6, { easing: "back-out" }).marks.find((mark) => mark.key === "a")
    assert.ok(overshoot && overshoot.kind === "rect" && overshoot.x > 20)
  })

  test("a polyline draws in by length", () => {
    assert.deepEqual(truncatePolyline([[0, 0], [10, 0], [10, 10]], 0.75), [[0, 0], [10, 0], [10, 5]])
  })
})

// made-up values for the tests
const steps: RaceStep[] = [
  { label: "2020", values: { a: 10, b: 30, c: 5 } },
  { label: "2021", values: { a: 40, b: 35, c: 8 } },
  { label: "2022", values: { a: 60, b: 50, c: null, d: 55 } },
]
const series = [{ key: "a", label: "Alpha" }, { key: "b", label: "Beta" }, { key: "c", label: "Gamma" }, { key: "d", label: "Delta" }]

describe("bar race", () => {
  const frames = barRaceFrames(steps, series, { width: 600, height: 300, top: 3 })
  const bar = (frame: Frame, key: string) => frame.marks.find((mark) => mark.key === `bar:${key}`)

  test("one frame per step, ranked, only the leader in colour", () => {
    assert.equal(frames.length, 3)
    const first = frames[0]
    const b = bar(first, "b")
    const a = bar(first, "a")
    assert.ok(b && a && b.kind === "rect" && a.kind === "rect")
    assert.ok(b.y < a.y, "the leader is on top")
    assert.equal(b.fill, "chart-1")
    assert.notEqual(a.fill, "chart-1")
  })

  test("one zero-based scale for every step", () => {
    assert.equal(niceMax([10, 60, 55]), 60)
    const a0 = bar(frames[0], "a")
    const a2 = bar(frames[2], "a")
    assert.ok(a0 && a2 && a0.kind === "rect" && a2.kind === "rect")
    assert.equal(a0.x, a2.x)
    close(a0.width / a2.width, 10 / 60, 6)
  })

  test("missing values leave the race and the top limit holds", () => {
    assert.equal(bar(frames[2], "c"), undefined)
    assert.equal(frames[2].marks.filter((mark) => mark.key.startsWith("bar:")).length, 3)
  })

  test("the year counts between steps", () => {
    const timeline = buildTimeline({ count: 3, hold: 1, transition: 1, outro: 0 })
    const frame = timelineFrame(frames, timeline, 1.5)
    const time = frame.marks.find((mark) => mark.key === "time")
    assert.equal(time && time.kind === "text" && time.text, "2021")
  })
})

describe("ladder", () => {
  // diameters of the planets in km (NASA planetary fact sheet, public domain)
  const planets = [
    { key: "jupiter", value: 142984 },
    { key: "mercury", value: 4879 },
    { key: "earth", value: 12756 },
    { key: "mars", value: 6792 },
  ]
  const frames = ladderFrames(planets, { width: 400, height: 300 })

  test("smallest first, the newest in colour", () => {
    assert.equal(frames.length, 4)
    assert.deepEqual(frames[0].marks.filter((mark) => mark.key.startsWith("bar:")).map((mark) => mark.key), ["bar:mercury"])
    const last = frames[3].marks.find((mark) => mark.key === "bar:jupiter")
    assert.ok(last && last.kind === "rect" && last.fill === "chart-1")
  })
})

describe("tall layouts", () => {
  // a 9:16 frame with large type, as for a phone video
  const tall = { width: 1080, height: 1920, fontSize: 40 }
  const planets = ["a", "b", "c", "d", "e", "f", "g", "h"].map((key, index) => ({ key, value: (index + 1) * 18000 }))
  const bars = (frame: Frame) => frame.marks.filter((mark) => mark.kind === "rect" && mark.key.startsWith("bar:"))

  test("bars are capped at three times the font size and stay centred in their rows", () => {
    const last = ladderFrames(planets, tall).at(-1)!
    const heights = bars(last).map((mark) => (mark.kind === "rect" ? mark.height : 0))
    assert.equal(heights.length, 8)
    assert.ok(heights.every((height) => Math.abs(height - 120) < 1e-9), `heights ${heights}`)
    const [first, second] = bars(last).map((mark) => (mark.kind === "rect" ? mark.y : 0)).sort((a, b) => a - b)
    assert.ok(second - first > 200, "rows keep their spacing")
  })

  test("maxBarHeight sets the cap; small layouts are not affected", () => {
    const capped = bars(ladderFrames(planets, { ...tall, maxBarHeight: 60 }).at(-1)!)
    assert.ok(capped.every((mark) => mark.kind === "rect" && mark.height === 60))
    // 150 px high, 3 rows of 41 px: under the cap, the bars fill 74 % of a row as before
    const small = bars(barRaceFrames(steps, series, { width: 600, height: 150, top: 4 })[0])
    const band = (146 - (12 * 1.8 + 2)) / 3
    assert.ok(small.length === 3 && small.every((mark) => mark.kind === "rect" && Math.abs(mark.height - band * 0.74) < 1e-9))
  })

  test("axis labels never print over each other", () => {
    const frame = ladderFrames(planets, tall)[0]
    const ticks = frame.marks.filter((mark) => mark.kind === "text" && mark.key.startsWith("tick:"))
    assert.ok(ticks.length >= 2)
    const spans = ticks
      .map((mark) => (mark.kind === "text" ? { x: mark.x, half: (mark.text.length * mark.size * 0.58) / 2 } : { x: 0, half: 0 }))
      .sort((a, b) => a.x - b.x)
    spans.slice(1).forEach((span, index) => assert.ok(span.x - span.half > spans[index].x + spans[index].half, "labels overlap"))
  })
})

describe("line race", () => {
  const options = { width: 600, height: 300 }

  test("lines grow with the position and end at an interpolated head", () => {
    const frame = lineRaceFrame(steps, series, { ...options, curve: "linear" }, 1.5)
    const line = frame.marks.find((mark) => mark.key === "line:a")
    assert.ok(line && line.kind === "path")
    assert.equal(line.points.length, 3)
    const label = frame.marks.find((mark) => mark.key === "label:a")
    assert.equal(label && label.kind === "text" && label.text, "Alpha 50")
  })

  test("labels never overlap", () => {
    const placed = spreadLabels([10, 11, 12, 50], 10, 0, 100)
    assert.deepEqual(placed, [10, 20, 30, 50])
  })
})

describe("tile map", () => {
  const tiles = [{ key: "A", col: 0, row: 0 }, { key: "B", col: 1, row: 0 }]
  const frames = tileMapFrames(tiles, [
    { label: "1990", values: { A: 0 } },
    { label: "2000", values: { A: 10, B: 0 }, note: "B joins" },
  ], { width: 400, height: 300 })

  test("empty tiles have no fill colour, values mix the colour", () => {
    const empty = frames[0].marks.find((mark) => mark.key === "tile:B")
    assert.ok(empty && empty.kind === "rect" && empty.fill === "background")
    const full = frames[1].marks.find((mark) => mark.key === "tile:A")
    assert.ok(full && full.kind === "rect" && full.fill === "chart-1")
    assert.ok(frames[1].marks.some((mark) => mark.key === "note:B joins"))
  })

  test("a long note wraps onto two lines inside a narrow chart and is cut after them", () => {
    const note = "Six countries found the European Economic Community"
    const narrow = tileMapFrames(tiles, [{ label: "1958", values: { A: 1 }, note }], { width: 240, height: 300 })
    const lines = narrow[0].marks.filter((mark) => mark.kind === "text" && mark.key.startsWith("note:"))
    assert.equal(lines.length, 2)
    for (const line of lines) assert.ok(line.kind === "text" && line.text.length * line.size * 0.58 <= 240)
    const cut = wrapLines("one two three four five six", 10, 60, 2)
    assert.equal(cut.length, 2)
    assert.ok(cut[1].endsWith("…"))
  })
})

describe("determinism and export", () => {
  const frames = barRaceFrames(steps, series, { width: 640, height: 360, top: 4 })
  const timeline = buildTimeline({ count: frames.length, hold: 0.5, transition: 0.8 })
  const source = (seconds: number) => timelineFrame(frames, timeline, seconds, { easing: "cubic-in-out" })

  test("the same t gives the same SVG, also after other frames", () => {
    const first = frameToSvg(source(1.234))
    frameToSvg(source(0.2))
    frameToSvg(source(2.9))
    assert.equal(frameToSvg(source(1.234)), first)
    assert.equal(frameToSvg(frameAtPosition(frames, 0.5)), frameToSvg(frameAtPosition(frames, 0.5)))
  })

  test("scrubbing backwards gives the frames of playing forwards", () => {
    const times = frameTimes(timeline.duration, 10)
    const forwards = times.map((time) => frameToSvg(source(time)))
    const backwards = [...times].reverse().map((time) => frameToSvg(source(time))).reverse()
    assert.deepEqual(backwards, forwards)
  })

  test("export: one SVG per frame with plain colours, same hash twice", () => {
    const exported = exportFrames(source, timeline.duration, { fps: 12 })
    assert.equal(exported.length, Math.round(timeline.duration * 12) + 1)
    assert.ok(exported.every((frame) => frame.svg.startsWith("<svg") && !frame.svg.includes("var(")))
    const again = exportFrames(source, timeline.duration, { fps: 12 })
    assert.equal(hash(again.map((frame) => frame.svg).join("\n")), hash(exported.map((frame) => frame.svg).join("\n")))
  })

  test("scene stream: header, frames, end; plain colours", () => {
    const lines = sceneStream(source, 1, { fps: 10, meta: { chart: "bar-race" } })
    assert.equal(lines.length, 13)
    const header = JSON.parse(lines[0])
    assert.equal(header.type, "header")
    assert.equal(header.durationInFrames, 11)
    assert.equal(header.width, 640)
    const frame = JSON.parse(lines[1])
    assert.equal(frame.type, "frame")
    assert.equal(frame.root.kind, "group")
    assert.ok(!lines[1].includes("var("))
    assert.deepEqual(JSON.parse(lines[12]), { type: "end", frames: 11 })
  })

  test("scene stream header lists the font faces of the text nodes", () => {
    const lines = sceneStream(source, 1, { fps: 10, fontFamily: "Inter" })
    const header = JSON.parse(lines[0])
    const used = new Set<string>()
    const walk = (node: { kind: string; children?: unknown[]; font?: { family: string; weight: number } }) => {
      if (node.font) used.add(`${node.font.family}|${node.font.weight}`)
      node.children?.forEach((child) => walk(child as typeof node))
    }
    lines.slice(1, -1).forEach((line) => walk(JSON.parse(line).root))
    assert.deepEqual(
      header.fonts.map((face: { family: string; weight: number }) => `${face.family}|${face.weight}`),
      [...used].sort()
    )
    assert.ok(header.fonts.length >= 2, "regular and the leader's semibold")
    assert.ok(header.fonts.every((face: { style: string }) => face.style === "normal"))
  })

  test("a colour table without some tokens still gives plain colours", () => {
    const lines = sceneStream(source, 0.5, { fps: 10, colors: { background: "#101010", "chart-1": "#ff0000" } })
    assert.ok(lines.every((line) => !line.includes("var(") && !line.includes("color-mix")))
    assert.equal(JSON.parse(lines[0]).background, "#101010")
    assert.ok(lines.some((line) => line.includes("#ff0000")))
    const svg = exportFrames(source, 0.2, { fps: 10, colors: { "chart-1": "#ff0000" } })
    assert.ok(svg.every((frame) => !frame.svg.includes("var(")))
  })
})
