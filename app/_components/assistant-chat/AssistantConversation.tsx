"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { AlvyOrb } from "@/app/_components/alvy-orb/AlvyOrb"
import { MarkdownPreview } from "@/app/_components/markdown-editor/MarkdownPreview"
import type { AssistantExchange } from "@/app/_lib/assistant/assistant-exchange"
import { AssistantActionCard } from "./AssistantActionCard"
import type { AssistantIssueEdits } from "@/app/_lib/assistant/assistant-actions"
import { AssistantFiles } from "./AssistantFiles"
import { AssistantSources } from "./AssistantSources"

/** The source numbers an answer cites, e.g. "[2]". */
const citedIn = (answer: string) => new Set([...answer.matchAll(/\[(\d+)\]/g)].map((match) => Number(match[1])))

const isWorking = (status: AssistantExchange["status"]) => status === "thinking" || status === "streaming"

// this close to the end, the view still counts as at the end: it follows what's written
const FOLLOW_THRESHOLD_PX = 80

/** The nearest ancestor that scrolls: the conversation's own scroll box. */
const scrollParentOf = (element: HTMLElement | null) => {
  for (let parent = element?.parentElement ?? null; parent; parent = parent.parentElement) {
    const { overflowY } = getComputedStyle(parent)
    if (overflowY === "auto" || overflowY === "scroll") {
      return parent
    }
  }
  return null
}

/** Moves only while Alvy works. Only an answer seen being written flashes when done, not one already there on opening a conversation. */
const ExchangeOrb = ({ status }: { status: AssistantExchange["status"] }) => {
  const [seenWorking] = useState(isWorking(status))
  const finished = seenWorking && status === "answered" ? "done" : "still"
  return <AlvyOrb state={isWorking(status) ? "thinking" : finished} size={36} />
}

const TOOL_LABELS = ["search_knowledge", "read_knowledge_item", "get_issue", "get_department_options"] as const

/** What Alvy is doing while it calls `tool`, as a key of `assistantChat.tools`. */
const toolLabel = (tool: string) =>
  (TOOL_LABELS as readonly string[]).includes(tool) ? tool as typeof TOOL_LABELS[number] : tool.startsWith("propose_") ? "proposing" : "working"

type AssistantConversationProps = {
  /** Oldest first. */
  exchanges: AssistantExchange[]
  /** Whether it's on screen: it only follows the conversation then. */
  active: boolean
  /** Settle an action Alvy proposed; `false` when the API refused or couldn't be reached. */
  onConfirmAction: (actionId: number, issue?: AssistantIssueEdits) => Promise<boolean>
  onDismissAction: (actionId: number) => Promise<boolean>
}

/** The messages of a conversation with Alvy: questions on the right, Markdown answers on the left, with the actions they propose. */
export const AssistantConversation = ({ exchanges, active, onConfirmAction, onDismissAction }: AssistantConversationProps) => {
  const t = useTranslations("assistantChat")
  const endRef = useRef<HTMLDivElement>(null)
  const last = exchanges.at(-1)
  const streamed = last?.status === "streaming" ? last.partial.length : 0

  const proposed = last?.actions.length ?? 0
  // Whether the view follows the conversation: until the person scrolls up from the end, again once they're back at it.
  const following = useRef(true)

  useEffect(() => {
    const scroller = scrollParentOf(endRef.current)
    if (!scroller) {
      return
    }
    const onScroll = () => {
      following.current = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < FOLLOW_THRESHOLD_PX
    }
    scroller.addEventListener("scroll", onScroll, { passive: true })
    return () => scroller.removeEventListener("scroll", onScroll)
  }, [])

  // A new question always brings the view to the end. Without easing: its scroll events, on the way, would read as
  // the person scrolling up.
  useEffect(() => {
    if (active) {
      following.current = true
      endRef.current?.scrollIntoView({ block: "end" })
    }
  }, [active, exchanges.length])

  // Then its answer, as it's written, only while the view follows it: scrolling up to read stays put.
  useEffect(() => {
    if (active && following.current) {
      endRef.current?.scrollIntoView({ block: "end" })
    }
  }, [active, last?.status, streamed, proposed])

  return (
    <>
      <ol className="mx-auto flex w-full max-w-3xl flex-col gap-6" aria-live="polite">
        {exchanges.map((exchange) => (
          <li key={exchange.id} className="flex flex-col gap-3">
            {exchange.files.length > 0 && <AssistantFiles files={exchange.files} />}
            <p className="max-w-[85%] self-end rounded-2xl bg-surface-2 dark:bg-[#1f1f22] px-4 py-2.5 text-[14px] whitespace-pre-wrap text-fg">
              <span className="sr-only">{t("you")}</span>
              {exchange.question}
            </p>
            <div className="flex w-full gap-1 self-start">
              <ExchangeOrb status={exchange.status} />
              <div className="flex min-w-0 flex-1 flex-col gap-4">
                <p className="-mb-3 flex h-9 items-center text-[13px] font-semibold text-accent-fg dark:text-[#E3B400]">{t("title")}</p>
                {exchange.status === "thinking" && <span role="status" className="sr-only">{t("thinking")}</span>}
                {isWorking(exchange.status) && "tool" in exchange && exchange.tool && (
                  <p role="status" className="text-[12.5px] text-fg-muted">{t(`tools.${toolLabel(exchange.tool)}`)}</p>
                )}
                {exchange.status === "streaming" && (
                  <div aria-busy="true">
                    <MarkdownPreview className="dark:prose-invert text-[14px]">{exchange.partial}</MarkdownPreview>
                    <span aria-hidden className="inline-block h-4 w-1.5 animate-pulse bg-[#E3B400] align-middle motion-reduce:animate-none" />
                  </div>
                )}
                {exchange.status === "answered" && (
                  <>
                    <MarkdownPreview className="dark:prose-invert text-[14px] prose-a:text-accent-fg dark:prose-a:text-[#E3B400]">{exchange.answer}</MarkdownPreview>
                    <AssistantSources exchangeId={exchange.id} sources={exchange.sources} cited={citedIn(exchange.raw)} />
                  </>
                )}
                {exchange.status === "error" && (
                  <p className="text-[14px] text-red-700 dark:text-red-300">{t(exchange.reason)}</p>
                )}
                {exchange.actions.length > 0 && (
                  <section aria-label={t("actionsLabel")} className="flex flex-col gap-2">
                    {exchange.actions.map((action) => (
                      <AssistantActionCard key={action.id} action={action} onConfirm={onConfirmAction} onDismiss={onDismissAction} />
                    ))}
                  </section>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
      <div ref={endRef} />
    </>
  )
}
