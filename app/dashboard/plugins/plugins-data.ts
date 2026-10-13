import type { LucideIcon } from "lucide-react"
import { Inbox, LifeBuoy, Mail, MessageSquare, MessagesSquare, SquareKanban } from "lucide-react"
import type { Messages } from "next-intl"

/*
 * Mock content for the plugins page, until the MCP server and integrations
 * exist. The server URL is a placeholder.
 */

export const MCP_SERVER_URL = "https://mcp.alveos.ai/mcp"

// The JSON most clients take for a remote server; OAuth needs no credentials in it.
const MCP_JSON_CONFIG = JSON.stringify({ mcpServers: { alveos: { url: MCP_SERVER_URL } } }, null, 2)

export type McpClientId = "CLAUDE_DESKTOP" | "KIRO" | "OTHER"

type McpStepKey = keyof Messages["plugins"]["mcp"]["steps"]

export type McpClient = {
  id: McpClientId
  steps: McpStepKey[]
  /** A config to paste, shown under the steps. */
  snippet?: { label: string, code: string }
  /** One more worked example, e.g. a CLI command. */
  example?: { label: string, code: string }
}

export const MCP_CLIENTS: McpClient[] = [
  {
    id: "CLAUDE_DESKTOP",
    steps: ["claudeDesktopOpen", "claudeDesktopAdd", "claudeDesktopSignIn", "claudeDesktopTry"],
  },
  {
    id: "KIRO",
    steps: ["kiroOpen", "kiroAdd", "kiroSignIn", "kiroTry"],
    snippet: { label: ".kiro/settings/mcp.json", code: MCP_JSON_CONFIG },
  },
  {
    id: "OTHER",
    steps: ["otherRequirements", "otherAdd", "otherSignIn"],
    snippet: { label: "mcp.json", code: MCP_JSON_CONFIG },
    example: { label: "Claude Code", code: `claude mcp add --transport http alveos ${MCP_SERVER_URL}` },
  },
]

type McpToolKey = keyof Messages["plugins"]["tools"]["descriptions"]

export type McpTool = {
  /** The tool's name as clients show it: not translated. */
  name: McpToolKey
  /** Changes data in Alveos, rather than only reading it. */
  writes: boolean
}

export const MCP_TOOLS: McpTool[] = [
  { name: "search_knowledge", writes: false },
  { name: "read_knowledge_item", writes: false },
  { name: "list_tickets", writes: false },
  { name: "get_ticket", writes: false },
  { name: "create_ticket", writes: true },
  { name: "update_ticket", writes: true },
  { name: "reply_to_ticket", writes: true },
]

type IntegrationKey = keyof Messages["plugins"]["catalog"]["descriptions"]

export type Integration = {
  id: IntegrationKey
  /** A product name: not translated. */
  name: string
  icon: LucideIcon
}

export const INTEGRATIONS: Integration[] = [
  { id: "SLACK", name: "Slack", icon: MessageSquare },
  { id: "TEAMS", name: "Microsoft Teams", icon: MessagesSquare },
  { id: "JIRA", name: "Jira", icon: SquareKanban },
  { id: "GMAIL", name: "Gmail", icon: Mail },
  { id: "OUTLOOK", name: "Outlook", icon: Inbox },
  { id: "ZENDESK", name: "Zendesk", icon: LifeBuoy },
]
