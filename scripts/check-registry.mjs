// Checks that every registry item installs on its own: each file exists, each local import points to a file
// the same item ships or to a shadcn component listed in `registryDependencies`, and each package import is
// listed in `dependencies`. After `pnpm registry:build` it also checks that public/r/<item>.json exists.
// Run: node scripts/check-registry.mjs
import { existsSync, readFileSync } from "node:fs"
import { builtinModules } from "node:module"

const registry = JSON.parse(readFileSync("registry.json", "utf8"))
const provided = new Set(["react", "react-dom", "next"])
const errors = []

const importsOf = (source) =>
  [...source.matchAll(/^\s*(?:import|export)\s[^"']*?from\s+["']([^"']+)["']/gm)].map((match) => match[1])

const packageName = (specifier) =>
  specifier.startsWith("@")
    ? specifier.split("/").slice(0, 2).join("/")
    : specifier.split("/")[0]

for (const item of registry.items) {
  const targets = new Set(item.files.map((file) => file.target ?? file.path))
  const dependencies = new Set((item.dependencies ?? []).map((name) => name.replace(/@[^@/]*$/, "")))
  // shadcn puts `utils` into lib/, every other component into components/ui/
  const shadcn = new Set(
    (item.registryDependencies ?? []).map((name) => (name === "utils" ? "lib/utils" : `components/ui/${name}`))
  )

  for (const file of item.files) {
    if (!existsSync(file.path)) {
      errors.push(`${item.name}: missing file ${file.path}`)
      continue
    }
    // only code has imports; markdown files (the agent skill) show them in examples
    if (!/\.(tsx?|jsx?|mjs)$/.test(file.path)) continue
    for (const specifier of importsOf(readFileSync(file.path, "utf8"))) {
      if (specifier.startsWith("@/")) {
        const path = specifier.slice(2)
        const ships = [...targets].some((target) => target.replace(/\.tsx?$/, "") === path)
        if (!ships && !shadcn.has(path)) {
          errors.push(`${item.name}: ${file.path} imports ${specifier}, which the item neither ships nor depends on`)
        }
      } else if (specifier.startsWith(".")) {
        errors.push(`${item.name}: ${file.path} uses the relative import ${specifier}; use "@/..." so it works after install`)
      } else {
        const name = packageName(specifier)
        if (!provided.has(name) && !dependencies.has(name) && !builtinModules.includes(name)) {
          errors.push(`${item.name}: ${file.path} imports the package ${name}, which is not in "dependencies"`)
        }
      }
    }
  }

  if (existsSync("public/r") && !existsSync(`public/r/${item.name}.json`)) {
    errors.push(`${item.name}: public/r/${item.name}.json was not built`)
  }
}

if (errors.length) {
  console.error(errors.join("\n"))
  process.exit(1)
}
console.log(`registry: ${registry.items.length} items ok`)
