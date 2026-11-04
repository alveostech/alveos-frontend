"use client"

import { useEffect, useRef, useState } from "react"
import { useSession } from "@/app/_providers/session-provider"
import client from "@/sdk/client"
import { askAssistantStream } from "./ask-assistant-stream"

/** A knowledge base item the answer could draw on, with its passages (chunks); `number` is how the answer cites it. */
export type AssistantSource = Awaited<ReturnType<typeof client.assistant.askAssistant>>["data"]["sources"][number]

/** One question to Alvy and where its answer stands. */
export type AssistantExchange = { id: number, question: string } & (
  | { status: "thinking" }
  /** The answer so far, as it's written; links come with the whole answer. */
  | { status: "streaming", partial: string }
  /** `answer` has its issue keys and citations linked; `raw` is what goes back to the API as history. */
  | { status: "answered", answer: string, raw: string, sources: AssistantSource[] }
  /** `unavailable`: the language model is off or didn't answer (503); `failed`: anything else. */
  | { status: "error", reason: "unavailable" | "failed" }
)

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
 * it, so follow-ups have their context, and its answer shows as it's written. `reset` starts a new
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

  const ask = async(question: string) => {
    if (activeOrganizationId === null) {
      return
    }
    const current = conversation.current
    const id = nextId.current++
    const history = exchanges.flatMap((exchange) => (exchange.status === "answered" ? [{ question: exchange.question, answer: exchange.raw }] : []))
    setExchanges((previous) => [...previous, { id, question, status: "thinking" }])

    let partial = ""
    const result = await askAssistantStream(
      { handler: { targetOrganizationId: activeOrganizationId }, question, history },
      (text) => {
        partial += text
        if (current === conversation.current) {
          settle(id, { id, question, status: "streaming", partial })
        }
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
        status: "answered",
        answer: linkCitations(linkIssueKeys(result.answer.answer, result.answer.links), id, result.answer.sources),
        raw: result.answer.answer,
        sources: result.answer.sources,
      }
      : { id, question, status: "error", reason: result.failure })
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

  return { exchanges, ask, reset }
}
