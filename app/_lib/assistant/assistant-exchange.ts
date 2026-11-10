import type client from "@/sdk/client"
import type { RecordingSpeaker } from "@/app/_lib/recordings/recordings"
import type { AssistantFile } from "./assistant-files"
import type { AssistantAction } from "./ask-assistant-stream"

/** A knowledge base item the answer could draw on, with its passages (chunks); `number` is how the answer cites it. */
export type AssistantSource = Awaited<ReturnType<typeof client.assistant.askAssistant>>["data"]["sources"][number]

/** One line of a recording's transcript. `at` is in seconds. */
export type AssistantTranscriptLine = {
  at: number
  speaker: string
  text: string
  /** The part of `text` that matters: must appear in it as is. */
  highlight?: string
  /** The ticket this line led to. */
  ticketKey?: string
}

/**
 * What was said in a recording, which is told apart by its file's name: still `processing` (no lines yet),
 * `ready`, or `failed`. `placeholder`: example lines, not what's said (real transcription is off). Once
 * ready, its speakers can be named.
 */
export type AssistantTranscript = {
  fileId: number
  fileName: string
  status: "processing" | "ready" | "failed"
  durationSeconds: number
  placeholder: boolean
  speakers: RecordingSpeaker[]
  lines: AssistantTranscriptLine[]
}

/** A change to an issue's property, names not ids: as it was when proposed. */
export type AssistantTicketChange = { field: "status" | "priority" | "assignee" | "due" | "labels", from: string | null, to: string | null }

/**
 * What Alvy proposed to do on an issue in an activity, however it stands: create it (`key` once created),
 * or change it (`changes`). `issueId` while the person can see the issue.
 */
export type AssistantTicket = {
  actionId: number
  kind: "create" | "update"
  key: string | null
  issueId: number | null
  title: string
  department: string
  /** As the API's issue priorities: URGENT, HIGH, MEDIUM or LOW. */
  priority: string | null
  changes: AssistantTicketChange[]
  status: "done" | "toConfirm" | "dismissed" | "failed"
  /** `failed`: why. */
  error: string | null
  /** The file it comes from and, in a recording, the moment. */
  evidence: { fileName: string, at: number | null, quote: string | null } | null
}

/**
 * One question to Alvy, the files sent with it, where its answer stands, and the actions it proposed
 * (shown as they're proposed, kept even if the answer fails: they can still be confirmed).
 */
export type AssistantExchange = { id: number, question: string, files: AssistantFile[], actions: AssistantAction[] } & (
  /** `tool`: what Alvy is looking up, if anything. */
  | { status: "thinking", tool: string | null }
  /** The answer so far, as it's written; links come with the whole answer. */
  | { status: "streaming", partial: string, tool: string | null }
  /** `answer` has its issue keys and citations linked; `raw` is what goes back to the API as history. */
  | { status: "answered", answer: string, raw: string, sources: AssistantSource[] }
  /** `credits`: the organization is out of AI credits; `unavailable`: the language model is off or didn't answer; `failed`: anything else. */
  | { status: "error", reason: "credits" | "unavailable" | "failed" }
)

/** A conversation in Alvy's history, as the history lists it. */
export type AssistantActivitySummary = {
  id: number
  title: string
  /** ISO date of the last question. */
  updatedAt: string
  fileNames: string[]
  ticketCount: number
  toConfirmCount: number
}

/** The conversation on screen; `id` is null until its first question is saved. */
export type AssistantActivity = {
  id: number | null
  title: string
  tickets: AssistantTicket[]
  transcripts: AssistantTranscript[]
  /** Oldest first. */
  exchanges: AssistantExchange[]
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** The answer's issue keys (e.g. SUP-12) as Markdown links to their issue, outside existing links and code. */
export const linkIssueKeys = (answer: string, links: { key: string, issueId: number }[]) => {
  if (links.length === 0) {
    return answer
  }
  const byKey = new Map(links.map((link) => [link.key, link.issueId]))
  const pattern = new RegExp(`(\\[[^\\]]*\\]\\([^)]*\\)|\`[^\`]*\`)|\\b(${links.map((link) => escapeRegExp(link.key)).join("|")})\\b`, "g")
  return answer.replace(pattern, (match, skipped: string | undefined, key: string | undefined) =>
    skipped || !key ? match : `[${key}](/dashboard/issues/${byKey.get(key)})`)
}

/** The DOM id of a source under an answer, which its citations link to. */
export const assistantSourceId = (exchangeId: number, number: number) => `assistant-${exchangeId}-source-${number}`

/** The answer's citations of its sources (e.g. "[2]") as links to them, unless already a link. */
export const linkCitations = (answer: string, exchangeId: number, sources: AssistantSource[]) => {
  const numbers = new Set(sources.map((source) => source.number))
  return answer.replace(/\[(\d+)\](?!\()/g, (match, number: string) =>
    numbers.has(Number(number)) ? `[[${number}]](#${assistantSourceId(exchangeId, Number(number))})` : match)
}

type AskAssistantAnswer = Awaited<ReturnType<typeof client.assistant.askAssistant>>["data"]

/** An exchange once answered: issue keys and citations linked, the raw answer kept for the history. */
export const answeredExchange = (
  exchange: Pick<AssistantExchange, "id" | "question" | "files">,
  { answer, links, sources, actions }: Pick<AskAssistantAnswer, "answer" | "links" | "sources" | "actions">,
): AssistantExchange => ({
  ...exchange,
  actions,
  status: "answered",
  answer: linkCitations(linkIssueKeys(answer, links), exchange.id, sources),
  raw: answer,
  sources,
})
