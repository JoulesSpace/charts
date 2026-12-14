// Writes the agent docs (the skill in skill/ and AGENTS.md) from the chart contracts, data types, error catalogue,
// style presets and registry. With --check it writes nothing and fails when a file is stale, missing or extra.
// Run: pnpm agent:generate   |   pnpm agent:check
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, relative } from "node:path"
import { fileURLToPath } from "node:url"

import "./test-alias.mjs"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const { checkSamples, generatedFiles } = await import("../lib/agent-docs.ts")

const check = process.argv.includes("--check")
const registry = JSON.parse(readFileSync(join(root, "registry.json"), "utf8")).items
const scripts = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts

const problems = checkSamples()
if (problems.length) {
  console.error(`agent docs: the minimal code of these charts breaks its contract:\n${problems.join("\n")}`)
  process.exit(1)
}

const files = generatedFiles(registry, scripts)

// the registry item that installs the skill must ship exactly the generated skill files
const skillItem = registry.find((item) => item.name === "chart-skill")
const shipped = (skillItem?.files ?? []).map((file) => file.path).sort()
const skillPaths = files.map((file) => file.path).filter((path) => path.startsWith("skill/")).sort()
if (shipped.join() !== skillPaths.join()) {
  console.error(`agent docs: the registry item chart-skill must list exactly these files:\n${skillPaths.join("\n")}`)
  process.exit(1)
}
const wanted = new Set(files.map((file) => file.path))
const listed = (dir) =>
  existsSync(dir)
    ? readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? listed(join(dir, name)) : [relative(root, join(dir, name)).replace(/\\/g, "/")]))
    : []
const extra = listed(join(root, "skill")).filter((path) => !wanted.has(path))
const stale = files.filter((file) => {
  const path = join(root, file.path)
  return !existsSync(path) || readFileSync(path, "utf8").replace(/\r\n/g, "\n") !== file.content
})

if (check) {
  if (stale.length || extra.length) {
    console.error(
      `agent docs are out of date; run \`pnpm agent:generate\` and commit the result.\n` +
        [...stale.map((file) => `  stale: ${file.path}`), ...extra.map((path) => `  extra: ${path}`)].join("\n")
    )
    process.exit(1)
  }
  console.log(`agent docs: ${files.length} files up to date`)
} else {
  for (const file of stale) {
    mkdirSync(dirname(join(root, file.path)), { recursive: true })
    writeFileSync(join(root, file.path), file.content)
  }
  for (const path of extra) rmSync(join(root, path))
  console.log(`agent docs: ${stale.length} written, ${extra.length} removed, ${files.length - stale.length} unchanged`)
}
