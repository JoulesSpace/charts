import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { describe, test as it } from "node:test"

import { CHART_SAMPLES, checkSamples, generatedFiles, sampleCode } from "@/lib/agent-docs"
import { CHART_CONTRACTS } from "@/lib/core/all-contracts"
import { ERROR_CODES } from "@/lib/core/catalogue"
import { CHART_NAMES } from "@/lib/core/define"
import { crc32, zip } from "@/lib/zip"

const registry = JSON.parse(readFileSync("registry.json", "utf8")).items
const scripts = JSON.parse(readFileSync("package.json", "utf8")).scripts
const files = generatedFiles(registry, scripts)
const file = (path: string) => files.find((f) => f.path === path)?.content ?? ""

describe("agent docs", () => {
  it("has a skill with a name and a description with trigger phrases", () => {
    const skill = file("skill/SKILL.md")
    const front = /^---\nname: ([a-z0-9-]+)\ndescription: (.+)\n---\n/.exec(skill)
    assert.ok(front, "front matter with name and description")
    assert.equal(front[1], "charts")
    const description = JSON.parse(front[2]) as string
    assert.ok(description.length <= 1024, "description fits the Agent Skills limit")
    for (const phrase of ["chart", "plot", "which chart", "CHART_E_"]) assert.ok(description.includes(phrase), phrase)
  })

  it("links only references that exist", () => {
    for (const [, target] of file("skill/SKILL.md").matchAll(/\]\((references\/[\w-]+\.md)\)/g)) {
      assert.ok(file(`skill/${target}`), `${target} is generated`)
    }
  })

  it("covers every chart and every error code", () => {
    for (const name of CHART_NAMES) {
      assert.ok(file("skill/references/which-chart.md").includes(`(\`${name}\`)`), name)
      assert.ok(file("skill/references/components.md").includes(`## ${CHART_CONTRACTS[name].component}`), name)
    }
    for (const code of ERROR_CODES) assert.ok(file("skill/references/errors.md").includes(`## ${code}`), code)
  })

  it("has minimal code for every chart that passes its own contract", () => {
    assert.deepEqual(checkSamples(), [])
    for (const name of CHART_NAMES) {
      const code = sampleCode(name)
      assert.ok(code.includes(`<${CHART_CONTRACTS[name].component}`), name)
      for (const key of Object.keys(CHART_SAMPLES[name].props)) assert.match(code, new RegExp(`\\n  ${key}(=|\\n)`), `${name}: ${key}`)
    }
  })

  it("is deterministic and free of em dashes", () => {
    const again = generatedFiles(registry, scripts)
    assert.deepEqual(again, files)
    for (const f of files) assert.ok(!f.content.includes("\u2014"), `${f.path} has an em dash`)
  })

  it("is up to date on disk", () => {
    for (const f of files) assert.equal(readFileSync(f.path, "utf8").replace(/\r\n/g, "\n"), f.content, `${f.path} is stale: run pnpm agent:generate`)
  })
})

describe("zip", () => {
  it("computes the standard CRC-32", () => {
    assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926)
  })

  it("writes entries that read back", () => {
    const bytes = zip([
      { path: "charts/SKILL.md", content: "# Hi\n" },
      { path: "charts/references/a.md", content: "äöü" },
    ])
    const view = new DataView(bytes.buffer)
    assert.equal(view.getUint32(0, true), 0x04034b50)
    const end = bytes.length - 22
    assert.equal(view.getUint32(end, true), 0x06054b50)
    assert.equal(view.getUint16(end + 10, true), 2)
    const firstName = new TextDecoder().decode(bytes.slice(30, 30 + view.getUint16(26, true)))
    assert.equal(firstName, "charts/SKILL.md")
    assert.deepEqual(zip([{ path: "a", content: "b" }]), zip([{ path: "a", content: "b" }]))
  })
})
