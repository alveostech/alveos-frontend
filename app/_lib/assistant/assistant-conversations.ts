import client from "@/sdk/client"
import {
  type AssistantActivity,
  type AssistantActivitySummary,
  type AssistantExchange,
  type AssistantTicket,
  type AssistantTranscript,
  answeredExchange,
} from "./assistant-exchange"
import { MOCK_ACTIVITY, MOCK_ACTIVITY_ID, MOCK_ACTIVITY_SUMMARY, mockActivityEnabled } from "./mock-activity"

type ApiConversation = Awaited<ReturnType<typeof client.assistant.getAssistantConversation>>["data"]
type ApiExchange = ApiConversation["exchanges"][number]
type ApiTicket = ApiConversation["tickets"][number]
type ApiTranscript = ApiConversation["transcripts"][number]

const TICKET_STATUSES: Record<ApiTicket["status"], AssistantTicket["status"]> = {
  PROPOSED: "toConfirm",
  DONE: "done",
  DISMISSED: "dismissed",
  FAILED: "failed",
}

/** `urls`: the recordings' player URLs, by file id. */
const toExchange = (exchange: ApiExchange, urls: Map<number, string>): AssistantExchange => {
  const base = {
    id: exchange.id,
    question: exchange.question,
    files: exchange.files.map((file) => ({ id: file.id, name: file.fileName, size: file.size, url: urls.get(file.id) })),
  }
  switch (exchange.status) {
    case "ANSWERED":
      return answeredExchange(base, { answer: exchange.answer ?? "", links: exchange.links, sources: exchange.sources, actions: exchange.actions })
    case "FAILED":
      return { ...base, actions: exchange.actions, status: "error", reason: "failed" }
    case "ANSWERING":
      // still being answered elsewhere (another tab): it shows once it's done
      return { ...base, actions: exchange.actions, status: "thinking", tool: null }
  }
}

const toTicket = (ticket: ApiTicket): AssistantTicket => ({
  actionId: ticket.actionId,
  kind: ticket.kind,
  key: ticket.key,
  issueId: ticket.issueId,
  title: ticket.title,
  department: ticket.department,
  priority: ticket.priority,
  changes: ticket.changes,
  status: TICKET_STATUSES[ticket.status],
  error: ticket.error,
  evidence: ticket.evidence && { fileName: ticket.evidence.fileName, at: ticket.evidence.at, quote: ticket.evidence.quote },
})

const toTranscript = (transcript: ApiTranscript): AssistantTranscript => ({
  fileId: transcript.fileId,
  fileName: transcript.fileName,
  status: transcript.status,
  durationSeconds: transcript.durationSeconds,
  placeholder: transcript.provider === "MOCK",
  speakers: transcript.speakers,
  lines: transcript.lines.map((line) => ({
    at: line.at,
    speaker: line.speakerName,
    text: line.text,
    highlight: line.highlight ?? undefined,
    ticketKey: line.ticketKey ?? undefined,
  })),
})

/** A saved conversation as the Alvy page shows it; its recordings play from URLs that last 15 minutes (open it again for new ones). */
export const toActivity = (conversation: ApiConversation): AssistantActivity => {
  const urls = new Map(conversation.transcripts.map((transcript) => [transcript.fileId, transcript.url]))
  return {
    id: conversation.id,
    title: conversation.title,
    exchanges: conversation.exchanges.map((exchange) => toExchange(exchange, urls)),
    tickets: conversation.tickets.map(toTicket),
    transcripts: conversation.transcripts.map(toTranscript),
  }
}

/** The person's saved conversations, the latest first; `null` when the API didn't answer. */
export const fetchConversations = async(organizationId: number, search?: string): Promise<AssistantActivitySummary[] | null> => {
  try {
    const { status, data } = await client.assistant.listAssistantConversations({ handler: { targetOrganizationId: organizationId }, search })
    // TEMPORARY: see mock-activity.ts
    return status === 200 ? (mockActivityEnabled && !search ? [MOCK_ACTIVITY_SUMMARY, ...data] : data) : null
  } catch {
    return null
  }
}

/** One of the person's saved conversations; `null` when it's gone or the API didn't answer. */
export const fetchConversation = async(organizationId: number, conversationId: number): Promise<AssistantActivity | null> => {
  // TEMPORARY: see mock-activity.ts
  if (mockActivityEnabled && conversationId === MOCK_ACTIVITY_ID) {
    return MOCK_ACTIVITY
  }
  try {
    const { status, data } = await client.assistant.getAssistantConversation({ handler: { targetOrganizationId: organizationId }, conversationId })
    return status === 200 ? toActivity(data) : null
  } catch {
    return null
  }
}

/** Whether the API renamed it. */
export const renameConversation = async(organizationId: number, conversationId: number, title: string) => {
  try {
    const { status } = await client.assistant.renameAssistantConversation({ handler: { targetOrganizationId: organizationId }, conversationId, title })
    return status === 200
  } catch {
    return false
  }
}

/** Whether the API deleted it, with its files. */
export const deleteConversation = async(organizationId: number, conversationId: number) => {
  try {
    const { status } = await client.assistant.deleteAssistantConversation({ handler: { targetOrganizationId: organizationId }, conversationId })
    return status === 200
  } catch {
    return false
  }
}
