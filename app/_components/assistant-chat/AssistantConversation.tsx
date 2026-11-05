"use client"

import { useEffect, useRef } from "react"
import { useTranslations } from "next-intl"
import { MarkdownPreview } from "@/app/_components/markdown-editor/MarkdownPreview"
import type { AssistantExchange } from "@/app/_lib/assistant/use-assistant"
import { AssistantFiles } from "./AssistantFiles"
import { AssistantSources } from "./AssistantSources"

/** The source numbers an answer cites, e.g. "[2]". */
const citedIn = (answer: string) => new Set([...answer.matchAll(/\[(\d+)\]/g)].map((match) => Number(match[1])))

const ThinkingDots = ({ label }: { label: string }) => (
  <span className="flex h-6 items-center gap-1" role="status" aria-label={label}>
    {[0, 1, 2].map((dot) => (
      <span
        key={dot}
        className="size-1.5 animate-pulse rounded-full bg-[#E3B400] motion-reduce:animate-none"
        style={{ animationDelay: `${dot * 150}ms` }}
      />
    ))}
  </span>
)

type AssistantConversationProps = {
  /** Oldest first. */
  exchanges: AssistantExchange[]
  /** Whether it's on screen: it only follows the conversation then. */
  active: boolean
}

/** The messages of a conversation with Alvy: questions on the right, Markdown answers on the left. */
export const AssistantConversation = ({ exchanges, active }: AssistantConversationProps) => {
  const t = useTranslations("assistantChat")
  const endRef = useRef<HTMLDivElement>(null)
  const last = exchanges.at(-1)
  const streamed = last?.status === "streaming" ? last.partial.length : 0

  // Follows the conversation: a new question, then its answer as it's written (without easing, which lags behind).
  useEffect(() => {
    if (active) {
      endRef.current?.scrollIntoView({ block: "end", behavior: streamed > 0 ? "auto" : "smooth" })
    }
  }, [active, exchanges.length, last?.status, streamed])

  return (
    <>
      <ol className="mx-auto flex w-full max-w-3xl flex-col gap-6" aria-live="polite">
        {exchanges.map((exchange) => (
          <li key={exchange.id} className="flex flex-col gap-3">
            {exchange.files && exchange.files.length > 0 && <AssistantFiles files={exchange.files} />}
            <p className="max-w-[85%] self-end rounded-2xl bg-[#1f1f22] px-4 py-2.5 text-[14px] whitespace-pre-wrap text-[#f4f4f5]">
              <span className="sr-only">{t("you")}</span>
              {exchange.question}
            </p>
            <div className="flex w-full flex-col gap-4 self-start">
              {exchange.status === "thinking" && <ThinkingDots label={t("thinking")} />}
              {exchange.status === "streaming" && (
                <div aria-busy="true">
                  <MarkdownPreview className="prose-invert text-[14px]">{exchange.partial}</MarkdownPreview>
                  <span aria-hidden className="inline-block h-4 w-1.5 animate-pulse bg-[#E3B400] align-middle motion-reduce:animate-none" />
                </div>
              )}
              {exchange.status === "answered" && (
                <>
                  <MarkdownPreview className="prose-invert text-[14px] prose-a:text-[#E3B400]">{exchange.answer}</MarkdownPreview>
                  <AssistantSources exchangeId={exchange.id} sources={exchange.sources} cited={citedIn(exchange.raw)} />
                </>
              )}
              {exchange.status === "error" && (
                <p className="text-[14px] text-red-300">{exchange.reason === "unavailable" ? t("unavailable") : t("failed")}</p>
              )}
            </div>
          </li>
        ))}
      </ol>
      <div ref={endRef} />
    </>
  )
}
