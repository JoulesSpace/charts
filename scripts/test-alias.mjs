// Lets `node --test` resolve the "@/..." imports of the project (tsconfig paths) to its TypeScript files; Node
// strips the types itself. Run: pnpm test
import { existsSync, statSync } from "node:fs"
import { registerHooks } from "node:module"
import { pathToFileURL } from "node:url"

const root = pathToFileURL(`${process.cwd()}/`)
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
