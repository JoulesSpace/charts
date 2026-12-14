// Timed annotations, beats and the fill layout of the motion core: notes show exactly in their window and the
// same at the same time, the frame export writes them, beats fall where the frames show their event, and a
// filled race uses a tall frame's height.
import assert from "node:assert/strict"
import { describe, test } from "node:test"

import {
  activeAnnotations,
  annotationOpacity,
  annotationWindow,
  barRaceBeats,
  barRaceFrameAt,
  barRaceModel,
  buildTimeline,
  exportFrames,
  frameToSvg,
  ladderBeats,
  ladderFrames,
  lineRaceBeats,
  lineRaceModel,
  lineRaceState,
  lineRaceStateFrame,
  positionAt,
  raceValueAt,
  resolveStep,
  snapToBeat,
  stepTimes,
  timeAtPosition,
  timelineFrame,
  tileMapBeats,
  type Frame,
  type MotionAnnotation,
  type RaceStep,
} from "@/lib/core/motion/index"

// made-up data: four teams, eleven seasons; "b" passes "a" between 2003 and 2004 and leads from then on
const values: Record<string, number[]> = {
  a: [50, 55, 60, 64, 66, 68, 70, 71, 72, 73, 74],
  b: [20, 30, 42, 58, 70, 80, 88, 95, 100, 104, 108],
  c: [40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60],
  d: [10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30],
}
const steps: RaceStep[] = Array.from({ length: 11 }, (_, index) => ({
  label: String(2000 + index),
  values: Object.fromEntries(Object.entries(values).map(([key, list]) => [key, list[index]])),
}))
const labels = steps.map((step) => step.label)
const series = Object.keys(values).map((key) => ({ key, label: key.toUpperCase() }))
const notes: MotionAnnotation[] = [
  { label: "New coach", from: "2003", to: "2006", target: "b" },
  { label: "Rule change", from: "2005", to: "2008" },
  { label: "Stadium opens", from: "2007", at: "2007", to: "2010" },
]

const texts = (frame: Frame) => frame.marks.filter((mark) => mark.kind === "text" && mark.key.startsWith("annotation:") && (mark.opacity ?? 1) > 0.5).map((mark) => (mark as { text: string }).text)

describe("annotation windows", () => {
  test("step labels, numbers and years between steps resolve to positions", () => {
    assert.equal(resolveStep(labels, "2003"), 3)
    assert.equal(resolveStep(labels, 2003), 3)
    assert.equal(resolveStep(labels, 2.5), 2.5)
    assert.equal(resolveStep(["1990", "2000"], "1995"), 0.5)
    assert.equal(resolveStep(labels, "never"), undefined)
    assert.deepEqual(annotationWindow(labels, { label: "x", from: "2003" }), { from: 3, to: 5, at: undefined })
  })

  test("a note fades in after `from`, out before `to`, stays to the end when `to` is the last step", () => {
    const window = { from: 3, to: 6 }
    assert.equal(annotationOpacity(window, 2.99, 10), 0)
    assert.ok(annotationOpacity(window, 3.1, 10) > 0.4 && annotationOpacity(window, 3.1, 10) < 0.6)
    assert.equal(annotationOpacity(window, 4.5, 10), 1)
    assert.equal(annotationOpacity(window, 6, 10), 0)
    assert.equal(annotationOpacity({ from: 8, to: 10 }, 10, 10), 1)
    assert.equal(annotationOpacity({ from: 0, to: 2 }, 0, 10), 1)
  })

  test("the text alternative names the notes on screen", () => {
    assert.deepEqual(activeAnnotations(notes, labels, 5.5), ["New coach", "Rule change"])
    assert.deepEqual(activeAnnotations(notes, labels, 1), [])
  })
})

describe("annotations in the frames", () => {
  const race = barRaceModel(steps, series, { width: 640, height: 360 })

  test("bar race: shown in their window, beside their bar, the same at the same position", () => {
    assert.deepEqual(texts(barRaceFrameAt(race, 1, notes)), [])
    assert.deepEqual(texts(barRaceFrameAt(race, 4, notes)), ["New coach"])
    assert.deepEqual(texts(barRaceFrameAt(race, 5.5, notes)), ["New coach", "Rule change"])
    const frame = barRaceFrameAt(race, 4, notes)
    const bar = frame.marks.find((mark) => mark.key === "bar:b")!
    const label = frame.marks.find((mark) => mark.key === "annotation:0")!
    assert.ok(bar.kind === "rect" && label.kind === "text")
    if (bar.kind === "rect" && label.kind === "text") assert.ok(Math.abs(label.y - (bar.y + bar.height / 2)) < 0.01, "label in the bar's row")
    const first = frameToSvg(barRaceFrameAt(race, 5.25, notes))
    barRaceFrameAt(race, 9, notes)
    assert.equal(frameToSvg(barRaceFrameAt(race, 5.25, notes)), first)
    // without annotations the frame is as before
    assert.equal(frameToSvg(barRaceFrameAt(race, 5.25)), frameToSvg(barRaceFrameAt(race, 5.25, [])))
  })

  test("line race: an event line stands at its step on the time axis once the lines reach it", () => {
    const model = lineRaceModel(steps, series, { width: 640, height: 360 })
    const { x0, x1, y0, y1 } = model.layout
    const at = (p: number) => lineRaceStateFrame(model, lineRaceState(model, p), notes)
    assert.equal(at(6.5).marks.find((mark) => mark.key === "annotation:2:line"), undefined)
    const line = at(8).marks.find((mark) => mark.key === "annotation:2:line")
    assert.ok(line && line.kind === "path")
    if (line?.kind === "path") {
      assert.ok(Math.abs(line.points[0][0] - (x0 + (7 / 10) * (x1 - x0))) < 0.01)
      assert.deepEqual([line.points[0][1], line.points[1][1]], [y0, y1])
    }
    assert.ok(texts(at(8)).includes("Stadium opens"))
  })

  test("the frame export writes the notes into the files of their window only", () => {
    const timeline = buildTimeline({ count: steps.length, hold: 0, transition: 0.5 })
    const files = exportFrames((seconds) => barRaceFrameAt(race, positionAt(timeline, seconds), notes), timeline.duration, { fps: 10 })
    const showing = files.filter((file) => file.svg.includes("Rule change")).map((file) => positionAt(timeline, file.time))
    assert.ok(showing.length > 0)
    assert.ok(Math.min(...showing) >= 5 && Math.max(...showing) <= 8, `${Math.min(...showing)}..${Math.max(...showing)}`)
    const again = exportFrames((seconds) => barRaceFrameAt(race, positionAt(timeline, seconds), notes), timeline.duration, { fps: 10 })
    assert.deepEqual(again.map((file) => file.svg), files.map((file) => file.svg))
  })
})

describe("beats", () => {
  const continuous = buildTimeline({ count: steps.length, hold: 0, transition: 0.8, outro: 1.5 })
  const stepped = buildTimeline({ count: steps.length, hold: 0.6, transition: 0.8, outro: 1.5 })

  test("timeAtPosition inverts positionAt, also with easing and holds", () => {
    for (const [timeline, easing] of [[continuous, "linear"], [stepped, "cubic-in-out"], [stepped, "ease"]] as const) {
      for (const p of [0, 0.25, 1, 3.5, 7.9, 10]) {
        const time = timeAtPosition(timeline, p, easing)
        assert.ok(Math.abs(positionAt(timeline, time, easing) - p) < 1e-5, `${easing} ${p}`)
      }
    }
    assert.deepEqual(stepTimes(continuous).slice(0, 3), [0, 0.8, 1.6])
    assert.equal(stepTimes(stepped)[1], 0.6 + 0.8)
  })

  test("bar race: an overtake when the values meet, the leader change with it, then the end", () => {
    const race = barRaceModel(steps, series, { width: 640, height: 360 })
    const beats = barRaceBeats(race, continuous, { annotations: notes })
    const overtake = beats.find((beat) => beat.kind === "overtake" && beat.key === "b" && beat.label === "B > A")
    assert.ok(overtake, JSON.stringify(beats.filter((beat) => beat.kind === "overtake")))
    const p = positionAt(continuous, overtake.time)
    assert.ok(Math.abs((raceValueAt(steps, "a", p) as number) - (raceValueAt(steps, "b", p) as number)) < 1e-3)
    // in the frame the two bars are level at that moment, b below before and above after
    const y = (position: number, key: string) => {
      const bar = barRaceFrameAt(race, position).marks.find((mark) => mark.key === `bar:${key}`)
      return bar?.kind === "rect" ? bar.y : NaN
    }
    // level within a tenth of a row (the swap is smoothed around the crossing)
    assert.ok(Math.abs(y(p, "a") - y(p, "b")) < race.layout.band * 0.1)
    assert.ok(y(p - 0.5, "b") > y(p - 0.5, "a") && y(p + 0.5, "b") < y(p + 0.5, "a"))
    const lead = beats.find((beat) => beat.kind === "leader-change")
    assert.equal(lead?.key, "b")
    assert.equal(lead?.time, overtake.time)
    // notes, steps and the end, sorted
    assert.deepEqual(beats.filter((beat) => beat.kind === "annotation-start").map((beat) => beat.label), ["New coach", "Rule change", "Stadium opens"])
    assert.equal(beats.filter((beat) => beat.kind === "step-start").length, steps.length)
    assert.equal(beats.at(-1)?.kind, "end")
    assert.equal(beats.at(-1)?.time, continuous.duration)
    for (let index = 1; index < beats.length; index++) assert.ok(beats[index].time >= beats[index - 1].time)
    // a flowing race never settles; a stepped one lands at every step
    assert.equal(beats.filter((beat) => beat.kind === "bar-lands").length, 0)
    assert.equal(barRaceBeats(race, stepped).filter((beat) => beat.kind === "bar-lands").length, steps.length)
  })

  test("size ladder: each bar lands when its move ends, and the frame then shows it grown", () => {
    const items = [{ key: "x", value: 10 }, { key: "y", value: 30 }, { key: "z", value: 60 }]
    const frames = ladderFrames(items, { width: 400, height: 200 })
    const timeline = buildTimeline({ count: items.length, hold: 0.5, transition: 0.6 })
    const lands = ladderBeats(items, timeline).filter((beat) => beat.kind === "bar-lands")
    assert.deepEqual(lands.map((beat) => beat.key), ["x", "y", "z"])
    for (const [index, beat] of lands.entries()) assert.equal(frameToSvg(timelineFrame(frames, timeline, beat.time)), frameToSvg(frames[index]))
  })

  test("line race: the leader change is where the frame passes the colour on", () => {
    const model = lineRaceModel(steps, series, { width: 640, height: 360 })
    const beats = lineRaceBeats(model, continuous)
    const change = beats.filter((beat) => beat.kind === "leader-change")
    assert.equal(change.at(-1)?.key, "b")
    const p = positionAt(continuous, change.at(-1)!.time)
    const lead = (q: number) => lineRaceState(model, q).heads[1].lead
    assert.ok(lead(p - 0.05) < 0.5 && lead(p + 0.05) > 0.5)
  })

  test("map over time: a beat for each new note", () => {
    const tileSteps = [{ label: "1", note: "start" }, { label: "2", note: "start" }, { label: "3", note: "more" }, { label: "4" }]
    const timeline = buildTimeline({ count: 4, hold: 0, transition: 1 })
    assert.deepEqual(tileMapBeats(tileSteps, timeline).filter((beat) => beat.kind === "annotation-start").map((beat) => [beat.time, beat.label]), [[0, "start"], [2, "more"]])
  })

  test("snapToBeat moves a time to the nearest beat within the tolerance", () => {
    const beats = [{ time: 1 }, { time: 2 }, { time: 2.2 }]
    assert.equal(snapToBeat(1.1, beats), 1)
    assert.equal(snapToBeat(2.15, beats), 2.2)
    assert.equal(snapToBeat(1.5, beats), 1.5)
    assert.equal(snapToBeat(1.5, beats, 0.6), 1)
  })
})

describe("fill layout for tall frames", () => {
  const many: RaceStep[] = steps.map((step) => ({ ...step, values: { ...step.values, e: 5, f: 7, g: 9, h: 11, i: 13, j: 15 } }))
  const ten = [...series, ...["e", "f", "g", "h", "i", "j"].map((key) => ({ key }))]

  test("rows take the whole height between the insets, type grows with them", () => {
    const plain = barRaceFrameAt(barRaceModel(many, ten, { width: 1080, height: 1920, fontSize: 36, top: 5 }), 5)
    const filled = barRaceFrameAt(barRaceModel(many, ten, { width: 1080, height: 1920, fontSize: 36, top: 5, fit: "fill", insets: { top: 200, bottom: 300 } }), 5)
    const bars = (frame: Frame) => frame.marks.filter((mark) => mark.kind === "rect" && mark.key.startsWith("bar:") && (mark.opacity ?? 1) > 0.5) as { y: number; height: number }[]
    const bottom = (frame: Frame) => Math.max(...bars(frame).map((bar) => bar.y + bar.height))
    const top = (frame: Frame) => Math.min(...frame.marks.filter((mark) => mark.kind !== "text" || mark.key !== "time").map((mark) => ("y" in mark ? mark.y - (mark.kind === "text" ? mark.size : 0) : Infinity)))
    // five bars: capped bars are thin strips in tall rows, filled ones take most of each row
    const thickness = (frame: Frame) => bars(frame)[0].height
    assert.ok(thickness(filled) > thickness(plain) * 1.5, `bars ${thickness(plain)} -> ${thickness(filled)}`)
    assert.ok(bottom(filled) > 1920 - 300 - 120 && bottom(filled) <= 1920 - 300, `filled race ends at ${bottom(filled)}`)
    assert.ok(top(filled) >= 200 - 1, `nothing above the top inset (${top(filled)})`)
    const size = (frame: Frame) => (frame.marks.find((mark) => mark.key === "name:b") as { size: number; weight?: number })
    assert.ok(size(filled).size > size(plain).size * 1.5)
    assert.ok((size(filled).weight ?? 400) >= 600)
  })
})
