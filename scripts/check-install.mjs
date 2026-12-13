// Installs every registry item the way users do, with the shadcn CLI, into a fresh Next.js app, then type-checks
// and builds that app. Needs the built registry (`pnpm registry:build`) and network access (npm, ui.shadcn.com).
// Serves public/ on a local port, so the items under test are the ones in this checkout, not the deployed ones.
// Run: node scripts/check-install.mjs [scratch dir]   (default: a new folder in the system temp directory)
import { spawn } from "node:child_process"
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { join, normalize, resolve } from "node:path"

const registry = JSON.parse(readFileSync("registry.json", "utf8"))
if (!existsSync("public/r/registry.json") && !existsSync(`public/r/${registry.items[0].name}.json`)) {
  console.error("public/r is missing: run `pnpm registry:build` first")
  process.exit(1)
}

const root = resolve("public")
const server = createServer((request, response) => {
  const path = normalize(join(root, decodeURIComponent(new URL(request.url, "http://x").pathname)))
  if (!path.startsWith(root) || !existsSync(path) || !statSync(path).isFile()) {
    response.writeHead(404).end()
    return
  }
  response.writeHead(200, { "content-type": "application/json" })
  createReadStream(path).pipe(response)
})
await new Promise((done) => server.listen(0, "127.0.0.1", done))
const base = `http://127.0.0.1:${server.address().port}/r`

const parent = process.argv[2] ? resolve(process.argv[2]) : mkdtempSync(join(tmpdir(), "charts-install-"))
const app = join(parent, "app")
mkdirSync(parent, { recursive: true })
const env = { ...process.env, CI: "1", NEXT_TELEMETRY_DISABLED: "1" }

// async, so the server above keeps answering while the CLI fetches from it
async function run(command, args, cwd) {
  console.log(`\n$ ${command} ${args.join(" ")}`)
  const child = spawn(command, args, { cwd, env, stdio: "inherit", shell: process.platform === "win32" })
  const status = await new Promise((done) => child.on("close", done))
  if (status !== 0) {
    server.close()
    console.error(`\nfailed: ${command} ${args.join(" ")} (in ${cwd})`)
    process.exit(1)
  }
}

await run(
  "npx",
  ["--yes", "create-next-app@latest", "app", "--ts", "--tailwind", "--app", "--eslint", "--no-src-dir",
    "--import-alias", "@/*", "--use-npm", "--turbopack", "--skip-install", "--disable-git", "--yes"],
  parent
)
await run("npm", ["install", "--no-audit", "--no-fund"], app)
await run("npx", ["--yes", "shadcn@latest", "init", "--yes", "--defaults", "--force"], app)

// one item after the other, as users add them; shared files (chart frame, skeleton) come again, identical
const names = registry.items.map((item) => item.name).filter((name) => name !== "all")
for (const name of names) {
  await run("npx", ["--yes", "shadcn@latest", "add", `${base}/${name}.json`, "--yes", "--overwrite"], app)
}
await run("npx", ["--yes", "shadcn@latest", "add", `${base}/all.json`, "--yes", "--overwrite"], app)

// a page that imports every installed component, so the build bundles them all
const installed = readdirSync(join(app, "components/charts")).filter((file) => file.endsWith(".tsx"))
const imports = installed.map((file, index) => `import * as m${index} from "@/components/charts/${file.replace(/\.tsx$/, "")}"`)
writeFileSync(
  join(app, "app/page.tsx"),
  `"use client"\n${imports.join("\n")}\n\nconst modules = [${installed.map((_, index) => `m${index}`).join(", ")}]\n\n` +
    `export default function Page() {\n  return <pre>{modules.map((m) => Object.keys(m).join(", ")).join("\\n")}</pre>\n}\n`
)

// route types (LayoutProps, PageProps) are generated, not shipped
await run("npx", ["next", "typegen"], app)
await run("npx", ["tsc", "--noEmit"], app)
await run("npx", ["next", "build"], app)

server.close()
console.log(`\ninstall check: ${names.length + 1} items installed, type-checked and built in ${app}`)
