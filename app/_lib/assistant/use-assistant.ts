"use client"

import { useEffect, useRef, useState } from "react"
import { useSession } from "@/app/_providers/session-provider"
import client from "@/sdk/client"
import type { AssistantFile } from "./assistant-files"
import { type AssistantAction, askAssistantStream } from "./ask-assistant-stream"
import { mockActivities } from "./mock-activities"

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

/** What was said in a recording, which is told apart by its file's name. */
export type AssistantTranscript = { fileName: string, durationSeconds: number, lines: AssistantTranscriptLine[] }

/** A ticket that came out of an activity. */
export type AssistantTicket = {
  key: string
  title: string
  department: string
  priority: "high" | "medium" | "low"
  /** Where it comes from, e.g. "call 1:38". */
  source: string
  status: "created" | "toConfirm"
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
  /** `unavailable`: the language model is off or didn't answer (503); `failed`: anything else. */
  | { status: "error", reason: "unavailable" | "failed" }
)

/** A conversation in Alvy's history. */
export type AssistantActivity = {
  id: string
  title: string
  /** ISO date of the last question. */
  updatedAt: string
  tickets: AssistantTicket[]
  transcripts: AssistantTranscript[]
  /** Oldest first. */
  exchanges: AssistantExchange[]
}

// as the API's MAX_CONVERSATION_FILES: past it, the oldest files are no longer read
const MAX_CONVERSATION_FILES = 10
// as the API's MAX_CONVERSATION_ACTIONS
const MAX_CONVERSATION_ACTIONS = 50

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

/**
 * The conversations with Alvy in the active organization, and the one on screen: each question goes with
 * the answered ones before it, every file uploaded and every action proposed so far, so follow-ups have
 * their context, and its answer shows as it's written. `confirm`/`dismiss` settle a proposed action.
 * `reset` starts a new conversation and `open` goes back to an older one: either way the one left stays
 * in `activities`, and an answer still on its way lands there. `activities` is null until loaded.
 */
export const useAssistant = () => {
  const { activeOrganizationId } = useSession()
  const [activities, setActivities] = useState<AssistantActivity[] | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  // answers from another organization are dropped
  const organizationGeneration = useRef(0)
  const nextId = useRef(1)
  const pending = useRef(new AbortController())

  const active = activities?.find((activity) => activity.id === activeId) ?? null
  const exchanges = active?.exchanges ?? []

  const settle = (activityId: string, settled: AssistantExchange) =>
    setActivities((current) => current && current.map((activity) => (activity.id === activityId
      ? { ...activity, exchanges: activity.exchanges.map((exchange) => (exchange.id === settled.id ? settled : exchange)) }
      : activity)))

  const ask = async(question: string, files: AssistantFile[] = []) => {
    if (activeOrganizationId === null) {
      return
    }
    const generation = organizationGeneration.current
    const id = nextId.current++
    const activityId = activeId ?? `local-${id}`
    const exchange = { id, question, files }
    const updatedAt = new Date().toISOString()
    const history = exchanges.flatMap((previous) => (previous.status === "answered" ? [{ question: previous.question, answer: previous.raw }] : []))
    // Only what was uploaded: the API doesn't know the other files.
    const fileIds = [...exchanges.flatMap((previous) => previous.files), ...files]
      .flatMap((file) => (file.id === undefined ? [] : [file.id]))
      .slice(-MAX_CONVERSATION_FILES)
    const actionIds = exchanges.flatMap((previous) => previous.actions).map((action) => action.id).slice(-MAX_CONVERSATION_ACTIONS)
    setActiveId(activityId)
    // The latest activity goes first.
    setActivities((current) => {
      const others = (current ?? []).filter((activity) => activity.id !== activityId)
      const existing = current?.find((activity) => activity.id === activityId)
      const asked: AssistantExchange = { ...exchange, actions: [], status: "thinking", tool: null }
      return [
        existing
          ? { ...existing, updatedAt, exchanges: [...existing.exchanges, asked] }
          : { id: activityId, title: question, updatedAt, tickets: [], transcripts: [], exchanges: [asked] },
        ...others,
      ]
    })

    // where the answer stands, shown again on each event
    let partial = ""
    let tool: string | null = null
    const actions: AssistantAction[] = []
    const show = () => {
      if (generation === organizationGeneration.current) {
        settle(activityId, partial
          ? { ...exchange, actions: [...actions], status: "streaming", partial, tool }
          : { ...exchange, actions: [...actions], status: "thinking", tool })
      }
    }

    const result = await askAssistantStream(
      { handler: { targetOrganizationId: activeOrganizationId }, question, history, fileIds, actionIds },
      {
        onText: (text) => {
          partial += text
          tool = null
          show()
        },
        onTool: (name) => {
          tool = name
          show()
        },
        onAction: (action) => {
          actions.push(action)
          show()
        },
      },
      pending.current.signal,
    )
    if (generation !== organizationGeneration.current) {
      return
    }
    settle(activityId, "answer" in result
      ? {
        ...exchange,
        actions: result.answer.actions,
        status: "answered",
        answer: linkCitations(linkIssueKeys(result.answer.answer, result.answer.links), id, result.answer.sources),
        raw: result.answer.answer,
        sources: result.answer.sources,
      }
      : { ...exchange, actions, status: "error", reason: result.failure })
  }

  const replaceAction = (updated: AssistantAction) =>
    setActivities((current) => current && current.map((activity) => ({
      ...activity,
      exchanges: activity.exchanges.map((exchange) => ({
        ...exchange,
        actions: exchange.actions.map((action) => (action.id === updated.id ? updated : action)),
      })),
    })))

  /** Confirms or dismisses a proposed action; `false` when the API refused (e.g. already settled elsewhere). */
  const settleAction = async(actionId: number, how: "confirm" | "dismiss") => {
    if (activeOrganizationId === null) {
      return false
    }
    const body = { handler: { targetOrganizationId: activeOrganizationId }, actionId }
    try {
      const { status, data } = how === "confirm"
        ? await client.assistant.confirmAssistantAction(body)
        : await client.assistant.dismissAssistantAction(body)
      if (status !== 200) {
        return false
      }
      replaceAction(data)
      return true
    } catch {
      return false
    }
  }

  const reset = () => setActiveId(null)

  const rename = (id: string, title: string) =>
    setActivities((current) => current && current.map((activity) => (activity.id === id ? { ...activity, title } : activity)))

  const remove = (id: string) => {
    setActivities((current) => current && current.filter((activity) => activity.id !== id))
    setActiveId((current) => (current === id ? null : current))
  }

  // The history outlives the page, so it must not follow the user into another organization.
  useEffect(() => {
    organizationGeneration.current++
    pending.current.abort()
    pending.current = new AbortController()
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveId(null)
    setActivities(activeOrganizationId === null ? null : mockActivities())
  }, [activeOrganizationId])

  const confirm = (actionId: number) => settleAction(actionId, "confirm")
  const dismiss = (actionId: number) => settleAction(actionId, "dismiss")

  return { activities, activeId, active, exchanges, ask, open: setActiveId, reset, rename, remove, confirm, dismiss }
}
