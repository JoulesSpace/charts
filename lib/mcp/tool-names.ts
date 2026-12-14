/** The tools of the MCP server (`scripts/mcp-server.mjs`), in the order it lists them. */
export const MCP_TOOL_NAMES = ["list_charts", "detect_types", "suggest_chart", "validate_props", "explain_chart", "get_chart_docs", "explain_error"] as const
export type McpToolName = (typeof MCP_TOOL_NAMES)[number]
