import assert from "node:assert/strict"
import { describe, test } from "node:test"

import {
  barRaceFrameAt,
  barRaceModel,
  buildTimeline,
  easings,
  exportFrames,
  frameAtPosition,
  frameTimes,
  frameToSvg,
  hermite,
  lerpLineRaceState,
  lineRaceModel,
  lineRaceState,
  lineRaceStateFrame,
  monotoneTangents,
  movingAverage,
  positionAt,
  precompute,
  raceTimeLabel,
  sampleGrid,
  smoothAt,
  tileMapFrames,
  type Frame,
  type RaceStep,
} from "@/lib/core/motion/index"

// made-up data for the tests: seven cities growing at different rates, 2000 to 2014
const growth: Record<string, [number, number]> = {
  north: [820, 1.01],
  east: [640, 1.028],
  lake: [900, 0.995],
  river: [300, 1.065],
  hill: [520, 1.02],
  brook: [450, 1.035],
  stone: [250, 1.05],
}
const barSteps: RaceStep[] = Array.from({ length: 15 }, (_, year) => ({
  label: String(2000 + year),
  values: Object.fromEntries(Object.entries(growth).map(([key, [start, rate]]) => [key, Math.round(start * rate ** year)])),
}))
const barSeries = Object.keys(growth).map((key) => ({ key }))

// made-up league: points after each matchday, wins (3), draws (1) and losses (0)
const games: Record<string, string> = { harbour: "WWDWLWWDLWWW", falcons: "LWWWWDWLWWDW", rovers: "WDWLWWWWDLWL", united: "DWLWDWLWWDWW" }
const lineSteps: RaceStep[] = Array.from({ length: 13 }, (_, day) => ({
  label: String(day),
  values: Object.fromEntries(Object.entries(games).map(([key, results]) => [key, [...results.slice(0, day)].reduce((sum, game) => sum + ({ W: 3, D: 1, L: 0 } as Record<string, number>)[game], 0)])),
}))
const lineSeries = Object.keys(games).map((key) => ({ key }))

const size = { width: 800, height: 450 }
const fps = 60

/** The numbers of the marks with these key prefixes, frame by frame. */
function track(frames: Frame[], read: (frame: Frame) => number[]) {
  return frames.map(read)
}

/** Largest change between two frames, and largest change of that change (a jump or a kink). */
function deltas(rows: number[][]) {
  let delta = 0
  let accel = 0
  let still = 0
  for (let i = 1; i < rows.length; i++) {
    let moved = false
    rows[i].forEach((value, k) => {
      const d = Math.abs(value - rows[i - 1][k])
      if (d > 1e-6) moved = true
      delta = Math.max(delta, d)
      if (i > 1) accel = Math.max(accel, Math.abs(value - 2 * rows[i - 1][k] + rows[i - 2][k]))
    })
    if (!moved) still++
  }
  return { delta, accel, still }
}

const markOf = (frame: Frame, key: string) => frame.marks.find((mark) => mark.key === key)
const num = (frame: Frame, key: string, field: string) => {
  const mark = markOf(frame, key) as unknown as Record<string, number> | undefined
  return mark ? mark[field] : Number.NaN
}

describe("smoothing helpers", () => {
  test("a jump smooths into a glide and the end is exact", () => {
    const signal = sampleGrid(10, 32, (p) => (p < 5 ? 0 : 1))
    const values = Array.from({ length: 1001 }, (_, index) => smoothAt(signal, index / 100, 1))
    const steps = values.slice(1).map((value, index) => Math.abs(value - values[index]))
    assert.ok(Math.max(...steps) < 0.03, `largest step ${Math.max(...steps)}`)
    assert.equal(smoothAt(signal, 10, 1), 1)
    assert.ok(Math.abs(smoothAt(signal, 5, 1) - 0.5) < 0.05)
  })

  test("a monotone curve passes through the points and never overshoots", () => {
    const xs = [0, 1, 2, 3, 4]
    const ys = [0, 3, 3, 4, 10]
    const m = monotoneTangents(xs, ys)
    for (let j = 0; j < 4; j++) {
      for (let k = 0; k <= 10; k++) {
        const y = hermite(xs[j], ys[j], m[j], xs[j + 1], ys[j + 1], m[j + 1], xs[j] + k / 10)
        assert.ok(y >= Math.min(ys[j], ys[j + 1]) - 1e-9 && y <= Math.max(ys[j], ys[j + 1]) + 1e-9, `${j} ${k} ${y}`)
      }
    }
    assert.equal(m[1] === 0 || m[2] === 0, true, "a flat stretch stays flat")
  })

  test("moving average keeps missing values missing", () => {
    assert.deepEqual(movingAverage([1, 2, 3, undefined, 5], 3), [1.5, 2, 2.5, undefined, 5])
  })

  test("the CSS ease curve is a named easing", () => {
    assert.ok(Math.abs(easings.ease(0.5) - 0.8024) < 0.001)
  })
})

describe("continuous bar race", () => {
  const model = barRaceModel(barSteps, barSeries, { ...size, rankTransition: 0.5 })
  const timeline = buildTimeline({ count: barSteps.length, hold: 0, transition: 0.8, outro: 0 })
  const frames = frameTimes(timeline.duration, fps).map((time) => barRaceFrameAt(model, positionAt(timeline, time)))
  const rows = track(frames, (frame) => barSeries.flatMap(({ key }) => [num(frame, `bar:${key}`, "y"), num(frame, `bar:${key}`, "width")]))

  test("no pauses: something moves in every frame", () => {
    assert.equal(deltas(rows).still, 0)
  })

  test("no jumps: bars move at most a fraction of a row per frame", () => {
    const { delta, accel } = deltas(rows)
    const band = model.layout.band
    assert.ok(delta < band * 0.2, `delta ${delta} of a ${band} px row`)
    assert.ok(accel < band * 0.1, `change of speed ${accel}`)
  })

  test("values hit the data at every step and count in between", () => {
    const at3 = barRaceFrameAt(model, 3)
    const value = markOf(at3, "value:river")
    assert.ok(value && value.kind === "text" && value.value === barSteps[3].values.river)
    const half = markOf(barRaceFrameAt(model, 3.5), "value:river")
    const expected = ((barSteps[3].values.river as number) + (barSteps[4].values.river as number)) / 2
    assert.ok(half && half.kind === "text" && Math.abs((half.value as number) - expected) < 1e-9)
  })

  test("the end shows the ranks of the last step exactly", () => {
    const end = barRaceFrameAt(model, barSteps.length - 1)
    const last = barSteps[barSteps.length - 1].values
    const order = [...barSeries].sort((a, b) => (last[b.key] as number) - (last[a.key] as number)).map(({ key }) => key)
    const ys = order.map((key) => num(end, `bar:${key}`, "y"))
    ys.slice(1).forEach((y, index) => assert.ok(Math.abs(y - ys[index] - model.layout.band) < 1e-6, "one row apart"))
  })

  test("the year label counts", () => {
    assert.equal(raceTimeLabel(barSteps, 2.4), "2002")
    assert.equal(raceTimeLabel(barSteps, 2.6), "2003")
  })

  test("overshoot runs past the new place and settles", () => {
    const plain = barRaceModel(barSteps, barSeries, { ...size, rankTransition: 0.6 })
    const springy = barRaceModel(barSteps, barSeries, { ...size, rankTransition: 0.6, rankOvershoot: 0.3 })
    let past = 0
    for (let index = 0; index <= 1400; index++) {
      const p = index / 100
      for (const { key } of barSeries) past = Math.max(past, Math.abs(num(barRaceFrameAt(springy, p), `bar:${key}`, "y") - num(barRaceFrameAt(plain, p), `bar:${key}`, "y")))
    }
    assert.ok(past > 1, "overshoot changes the path")
    const end = barSteps.length - 1
    for (const { key } of barSeries) assert.equal(num(barRaceFrameAt(springy, end), `bar:${key}`, "y"), num(barRaceFrameAt(plain, end), `bar:${key}`, "y"))
  })

  test("rankSnap: every step shows its exact ranks, swaps happen in between", () => {
    const snapped = barRaceModel(barSteps, barSeries, { ...size, rankSnap: true, rankTransition: 1 })
    for (let step = 0; step < barSteps.length; step++) {
      const ranks = snapped.stepRanks[step]
      const frame = barRaceFrameAt(snapped, step)
      barSeries.forEach(({ key }, order) => {
        const y = snapped.layout.plotTop + ranks[order] * snapped.layout.band + (snapped.layout.band - snapped.layout.barHeight) / 2
        if (ranks[order] < snapped.layout.top) assert.ok(Math.abs(num(frame, `bar:${key}`, "y") - y) < 1e-6)
      })
    }
  })

  test("the same position gives the same SVG, forwards and backwards", () => {
    const times = frameTimes(timeline.duration, 10)
    const forwards = times.map((time) => frameToSvg(barRaceFrameAt(model, positionAt(timeline, time))))
    const backwards = [...times].reverse().map((time) => frameToSvg(barRaceFrameAt(model, positionAt(timeline, time)))).reverse()
    assert.deepEqual(backwards, forwards)
  })

  test("the frame rate does not change the frames: 30 fps frames are every other 60 fps frame", () => {
    const at30 = frameTimes(timeline.duration, 30).map((time) => frameToSvg(barRaceFrameAt(model, positionAt(timeline, time))))
    const at60 = frameTimes(timeline.duration, 60).map((time) => frameToSvg(barRaceFrameAt(model, positionAt(timeline, time))))
    at30.forEach((svg, index) => assert.equal(svg, at60[index * 2]))
  })
})

describe("smooth line race", () => {
  const timeline = buildTimeline({ count: lineSteps.length, hold: 0, transition: 0.8, outro: 0 })
  const times = frameTimes(timeline.duration, fps)
  const run = (options: Parameters<typeof lineRaceModel>[2]) => {
    const model = lineRaceModel(lineSteps, lineSeries, options)
    const states = times.map((time) => lineRaceState(model, positionAt(timeline, time)))
    const frames = states.map((state) => lineRaceStateFrame(model, state))
    return { model, states, frames }
  }
  const heads = (frames: Frame[]) => track(frames, (frame) => lineSeries.map(({ key }) => num(frame, `head:${key}`, "cy")))
  const labels = (frames: Frame[]) => track(frames, (frame) => lineSeries.map(({ key }) => num(frame, `label:${key}`, "y")))

  test("monotone: the head has no kink at the points; linear does", () => {
    const smooth = deltas(heads(run({ ...size, curve: "monotone" }).frames))
    const linear = deltas(heads(run({ ...size, curve: "linear" }).frames))
    assert.ok(smooth.accel < linear.accel / 3, `monotone ${smooth.accel}, linear ${linear.accel}`)
    assert.equal(smooth.still, 0)
  })

  test("labels glide past each other instead of jumping", () => {
    const { delta } = deltas(labels(run({ ...size }).frames))
    assert.ok(delta < 12 * 1.25 * 0.5, `labels move ${delta} px in one frame`)
  })

  test("yDomain ease: grows without jumps and never cuts the head off", () => {
    const { states, frames, model } = run({ ...size, yDomain: "ease" })
    const domains = states.map((state) => state.domain)
    const steps = domains.slice(1).map((value, index) => Math.abs(value - domains[index]))
    assert.ok(Math.max(...steps) < 0.5, `domain step ${Math.max(...steps)}`)
    states.forEach((state) => state.heads.forEach((head) => assert.ok(head.value === undefined || head.value <= state.domain + 1e-9)))
    assert.equal(domains.at(-1), model.max)
    // the heads stay inside the plot
    frames.forEach((frame) => lineSeries.forEach(({ key }) => assert.ok(num(frame, `head:${key}`, "cy") >= model.layout.y0 - 1e-6)))
  })

  test("yDomain grow: round values that only grow; fixed never moves", () => {
    const grown = run({ ...size, yDomain: "grow" }).states.map((state) => state.domain)
    grown.slice(1).forEach((value, index) => assert.ok(value >= grown[index]))
    assert.ok(new Set(grown).size > 2)
    assert.equal(new Set(run({ ...size, yDomain: "fixed" }).states.map((state) => state.domain)).size, 1)
  })

  test("step curve holds a value until the next point", () => {
    const model = lineRaceModel(lineSteps, lineSeries, { ...size, curve: "step" })
    assert.equal(lineRaceState(model, 2.7).heads[0].value, lineSteps[2].values.harbour)
  })

  test("smoothing averages the points", () => {
    const model = lineRaceModel(lineSteps, lineSeries, { ...size, smoothing: 3, curve: "linear" })
    const raw = [1, 2, 3].map((day) => lineSteps[day].values.harbour as number)
    assert.ok(Math.abs((lineRaceState(model, 2).heads[0].value as number) - (raw[0] + raw[1] + raw[2]) / 3) < 1e-9)
  })

  test("precomputed and realtime give the same frames", () => {
    const model = lineRaceModel(lineSteps, lineSeries, { ...size, yDomain: "ease" })
    const realtime = (seconds: number) => lineRaceState(model, positionAt(timeline, seconds))
    const keyframes = precompute(realtime, timeline.duration, 30, lerpLineRaceState)
    const live = exportFrames((seconds) => lineRaceStateFrame(model, realtime(seconds)), timeline.duration, { fps: 30 })
    const cached = exportFrames((seconds) => lineRaceStateFrame(model, keyframes(seconds)), timeline.duration, { fps: 30 })
    assert.equal(cached.length, live.length)
    cached.forEach((frame, index) => assert.equal(frame.svg, live[index].svg, `frame ${index}`))
    // between two keyframes it interpolates
    const between = keyframes(0.5 / 30)
    assert.ok(between.position > keyframes.states[0].position && between.position < keyframes.states[1].position)
  })
})

describe("tile map over time", () => {
  const tiles = [{ key: "A", col: 0, row: 0 }]
  const frames = tileMapFrames(tiles, [
    { label: "1990", values: { A: 0 } },
    { label: "2000", values: { A: 10 } },
  ], { width: 400, height: 300 })

  test("colours flow between steps and the year counts", () => {
    const half = frameAtPosition(frames, 0.5)
    const tile = markOf(half, "tile:A")
    assert.ok(tile && tile.kind === "rect" && tile.fill.startsWith("mix(chart-1 60%"), tile && tile.kind === "rect" ? tile.fill : "")
    const year = markOf(half, "time")
    assert.equal(year && year.kind === "text" && year.text, "1995")
  })
})
