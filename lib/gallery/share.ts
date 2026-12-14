/**
 * Share links for remixes without a server: the CSV and the title go into the address after "#remix=",
 * compressed (deflate) and written in base64url. The part after "#" never reaches a server.
 */

export type RemixState = {
  /** The CSV text as pasted. */
  csv: string
  /** An own title for the chart. */
  title?: string
}

/** Longer links break in chats and mail; above this, the page offers the CSV download instead. */
export const MAX_LINK_LENGTH = 6000

const VERSION = "1"

function toBase64Url(bytes: Uint8Array) {
  let binary = ""
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(text: string) {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/")
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4))
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const output = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(output).arrayBuffer())
}

/** The remix as the text after "#remix=". */
export async function encodeRemix(state: RemixState): Promise<string> {
  const json = JSON.stringify(state.title ? { c: state.csv, t: state.title } : { c: state.csv })
  const packed = await pipe(new TextEncoder().encode(json), new CompressionStream("deflate-raw"))
  return `${VERSION}.${toBase64Url(packed)}`
}

/** Reads the text after "#remix="; null when it is broken or from an unknown version. */
export async function decodeRemix(text: string): Promise<RemixState | null> {
  const [version, payload] = text.split(".", 2)
  if (version !== VERSION || !payload) return null
  try {
    const json = new TextDecoder().decode(await pipe(fromBase64Url(payload), new DecompressionStream("deflate-raw")))
    const value = JSON.parse(json) as { c?: unknown; t?: unknown }
    if (typeof value.c !== "string") return null
    return typeof value.t === "string" && value.t ? { csv: value.c, title: value.t } : { csv: value.c }
  } catch {
    return null
  }
}

/** The encoded remix in a location hash such as "#remix=1.abc", or null. */
export function remixFromHash(hash: string): string | null {
  const match = /(?:^#|&)remix=([^&]+)/.exec(hash)
  return match ? decodeURIComponent(match[1]) : null
}
