// Lets `node --test` resolve the "@/..." imports of the project (tsconfig paths) to its TypeScript files; Node
// strips the types itself. Run: pnpm test
import { existsSync, statSync } from "node:fs"
import { registerHooks } from "node:module"

// the repository root, so scripts work from any folder
const root = new URL("../", import.meta.url)
// the project's .ts files are ES modules without "type": "module"; Node's note about it is noise here
const emitWarning = process.emitWarning
process.emitWarning = (warning, ...rest) => {
  if (String(warning).includes("Reparsing as ES module")) return
  emitWarning.call(process, warning, ...rest)
}

const isFile = (url) => existsSync(url) && statSync(url).isFile()

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/")) {
      for (const extension of ["", ".ts", ".tsx"]) {
        const url = new URL(specifier.slice(2) + extension, root)
        if (isFile(url)) return next(url.href, context)
      }
    }
    return next(specifier, context)
  },
})
