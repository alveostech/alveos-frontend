"use client"

import { useEffect, useRef, useState } from "react"
import { useSession } from "@/app/_providers/session-provider"
import client from "@/sdk/client"
import type { AssistantFile } from "./assistant-files"
import { type AssistantAction, askAssistantStream } from "./ask-assistant-stream"

/** A knowledge base item the answer could draw on, with its passages (chunks); `number` is how the answer cites it. */
export type AssistantSource = Awaited<ReturnType<typeof client.assistant.askAssistant>>["data"]["sources"][number]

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
 * A conversation with Alvy in the active organization: each question goes with the answered ones before
 * it, every file shared and every action proposed so far, so follow-ups have their context, and its
 * answer shows as it's written. `confirm`/`dismiss` settle a proposed action. `reset` starts a new
 * conversation and stops answers still on their way.
 */
export const useAssistant = () => {
  const { activeOrganizationId } = useSession()
  const [exchanges, setExchanges] = useState<AssistantExchange[]>([])
  // answers to an older conversation are dropped
  const conversation = useRef(0)
  const nextId = useRef(1)
  const pending = useRef(new AbortController())

  const settle = (id: number, settled: AssistantExchange) =>
    setExchanges((current) => current.map((exchange) => (exchange.id === id ? settled : exchange)))

  const ask = async(question: string, files: AssistantFile[] = []) => {
    if (activeOrganizationId === null) {
      return
    }
    const current = conversation.current
    const id = nextId.current++
    const history = exchanges.flatMap((exchange) => (exchange.status === "answered" ? [{ question: exchange.question, answer: exchange.raw }] : []))
    const fileIds = [...exchanges.flatMap((exchange) => exchange.files), ...files].map((file) => file.id).slice(-MAX_CONVERSATION_FILES)
    const actionIds = exchanges.flatMap((exchange) => exchange.actions).map((action) => action.id).slice(-MAX_CONVERSATION_ACTIONS)

    // where the answer stands, shown again on each event
    let partial = ""
    let tool: string | null = null
    const actions: AssistantAction[] = []
    const show = () => {
      if (current === conversation.current) {
        settle(id, partial
          ? { id, question, files, actions: [...actions], status: "streaming", partial, tool }
          : { id, question, files, actions: [...actions], status: "thinking", tool })
      }
    }
    setExchanges((previous) => [...previous, { id, question, files, actions: [], status: "thinking", tool: null }])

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
    if (current !== conversation.current) {
      return
    }
    settle(id, "answer" in result
      ? {
        id,
        question,
        files,
        actions: result.answer.actions,
        status: "answered",
        answer: linkCitations(linkIssueKeys(result.answer.answer, result.answer.links), id, result.answer.sources),
        raw: result.answer.answer,
        sources: result.answer.sources,
      }
      : { id, question, files, actions, status: "error", reason: result.failure })
  }

  const replaceAction = (updated: AssistantAction) =>
    setExchanges((current) => current.map((exchange) => ({
      ...exchange,
      actions: exchange.actions.map((action) => (action.id === updated.id ? updated : action)),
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

  const reset = () => {
    conversation.current++
    pending.current.abort()
    pending.current = new AbortController()
    setExchanges([])
  }

  // The conversation outlives the page, so it must not follow the user into another organization.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reset()
  }, [activeOrganizationId])

  const confirm = (actionId: number) => settleAction(actionId, "confirm")
  const dismiss = (actionId: number) => settleAction(actionId, "dismiss")

  return { exchanges, ask, reset, confirm, dismiss }
}
