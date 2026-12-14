import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { parseStepHash, readingPosition, scrollState, stepHash, wheelStyle } from "@/lib/scrolly"

const steps = [
  { top: 100, bottom: 200 },
  { top: 400, bottom: 500 },
  { top: 700, bottom: 800 },
]

describe("scrollState", () => {
  test("before the first step: step 0, nothing read", () => {
    const state = scrollState(steps, 50)
    assert.equal(state.index, 0)
    assert.deepEqual(state.progress, [0, 0, 0])
    assert.equal(state.overall, 0)
  })

  test("a step runs from its top to the top of the next one", () => {
    const state = scrollState(steps, 250)
    assert.equal(state.index, 0)
    assert.equal(state.progress[0], 0.5)
    assert.equal(readingPosition(state), 0.5)
  })

  test("the last step runs to its own bottom", () => {
    const state = scrollState(steps, 750)
    assert.equal(state.index, 2)
    assert.equal(state.progress[2], 0.5)
    assert.deepEqual(state.progress.slice(0, 2), [1, 1])
  })

  test("after the end everything is read", () => {
    const state = scrollState(steps, 2000)
    assert.equal(state.index, 2)
    assert.equal(state.overall, 1)
  })

  test("no steps", () => {
    assert.deepEqual(scrollState([], 100), { index: 0, progress: [], overall: 0 })
  })
})

describe("deep links", () => {
  test("hash and back", () => {
    assert.equal(stepHash(2), "step-3")
    assert.equal(stepHash(0, "solar-"), "solar-step-1")
    assert.equal(parseStepHash("#step-3", 5), 2)
    assert.equal(parseStepHash("#solar-step-1", 5, "solar-"), 0)
  })

  test("other hashes, other prefixes and steps out of range give null", () => {
    assert.equal(parseStepHash("#intro", 5), null)
    assert.equal(parseStepHash("#step-0", 5), null)
    assert.equal(parseStepHash("#step-6", 5), null)
    assert.equal(parseStepHash("#step-2x", 5), null)
    assert.equal(parseStepHash("#solar-step-2", 5), null)
    assert.equal(parseStepHash("#%E0%A4%A", 5), null)
  })
})

describe("wheelStyle", () => {
  test("the step on the reading line is fully there, far ones are gone", () => {
    assert.equal(wheelStyle(0).opacity, 1)
    assert.equal(wheelStyle(0).scale, 1)
    assert.equal(wheelStyle(2).opacity, 0)
    assert.ok(wheelStyle(0.9).opacity > 0 && wheelStyle(0.9).opacity < 1)
  })

  test("steps above tilt one way, steps below the other", () => {
    assert.ok(wheelStyle(-1).rotate > 0)
    assert.ok(wheelStyle(1).rotate < 0)
  })
})
