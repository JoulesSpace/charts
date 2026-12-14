#!/usr/bin/env node
// The MCP server of the library over stdio: detect column types, suggest a chart, validate props, explain a chart,
// chart docs and error codes, as tools for Claude Code, Cursor and other MCP clients. No network, no key; reads
// nothing but its input. Needs Node 22.18 or newer (it runs the TypeScript sources of lib/ directly).
// Run: node scripts/mcp-server.mjs   (stdout carries the protocol; nothing else may print to it)
import "./test-alias.mjs"

const { StdioServerTransport } = await import("@modelcontextprotocol/sdk/server/stdio.js")
const { createServer } = await import("../lib/mcp/server.ts")

const server = createServer()
await server.connect(new StdioServerTransport())
console.error("charts MCP server ready on stdio")
