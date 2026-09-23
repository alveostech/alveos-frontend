"use client"

import { useEffect, useRef, useState } from "react"
import { AlignLeft, Clock, PenLine, TriangleAlert } from "lucide-react"
import { useTranslations, type Messages } from "next-intl"
import {
  AssistantExchange,
  AssistantPanel,
  AssistantSuggestion,
} from "@/app/_components/assistant-panel/AssistantPanel"

// Canned answers. The assistant is not wired to anything yet: these four
// answer from the tickets shown on this screen, so the panel can be demoed
// without a backend. Replace `ask` with the real call once one exists.
const SUGGESTIONS: (Omit<AssistantSuggestion, "label"> & {
  labelKey: keyof Messages["home"]["assistant"]["suggestions"]
  answer: React.ReactNode
})[] = [
  {
    id: "urgent",
    labelKey: "urgent",
    icon: <AlignLeft className="size-3.5" />,
    answer: (
      <>
        Two urgent tickets are open, both Enterprise accounts.{" "}
        <b className="font-semibold text-white">#48213</b> — Velca Group, billing webhooks
        stopped after the plan renewal: SLA breached 18 minutes ago.{" "}
        <b className="font-semibold text-white">#48207</b> — Kubico SRL, 401 error on every API
        call in production: due in 23 minutes.
      </>
    ),
  },
  {
    id: "sla",
    labelKey: "sla",
    icon: <Clock className="size-3.5" />,
    answer: (
      <>
        Three tickets. <b className="font-semibold text-white">#48213</b> is already past due,{" "}
        <b className="font-semibold text-white">#48207</b> is due in 23 minutes,{" "}
        <b className="font-semibold text-white">#48198</b> in 1h 34m. All three are missing the
        first reply, not the resolution: one line to the customer stops the clock.
      </>
    ),
  },
  {
    id: "knowledge-base",
    labelKey: "knowledgeBase",
    icon: <PenLine className="size-3.5" />,
    answer: (
      <>
        I would start from <b className="font-semibold text-white">#48152</b>, how to rename a
        shared workspace: four tickets on the same question this month. I can prepare a draft
        with the steps and the screenshots for you to review. Publishing stays with you.
      </>
    ),
  },
  {
    id: "502",
    labelKey: "errors502",
    icon: <TriangleAlert className="size-3.5" />,
    answer: (
      <>
        Fourteen tickets mention a 502 in the last six hours, all on the payments endpoint and
        all after the <b className="font-semibold text-white">08:20</b> deploy. That looks like
        one problem, not fourteen. Want me to group them under a parent ticket?
      </>
    ),
  },
]

/** Mock latency, so the typing indicator is visible before the answer lands. */
const THINKING_MS = 700

export const HomeAssistant = () => {
  const t = useTranslations("home.assistant")
  const [pendingQuestion, setPendingQuestion] = useState<string | undefined>(undefined)
  const [exchange, setExchange] = useState<AssistantExchange | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timeoutRef.current), [])

  const ask = (question: string, suggestionId?: string) => {
    clearTimeout(timeoutRef.current)
    setExchange(null)
    setPendingQuestion(question)

    const answer =
      SUGGESTIONS.find((suggestion) => suggestion.id === suggestionId)?.answer ??
      t("typedAnswer")

    timeoutRef.current = setTimeout(() => {
      setExchange({ question, answer })
      setPendingQuestion(undefined)
    }, THINKING_MS)
  }

  const reset = () => {
    clearTimeout(timeoutRef.current)
    setExchange(null)
    setPendingQuestion(undefined)
  }

  return (
    <AssistantPanel
      suggestions={SUGGESTIONS.map(({ id, labelKey, icon }) => ({
        id,
        label: t(`suggestions.${labelKey}`),
        icon,
      }))}
      exchange={exchange}
      thinking={!!pendingQuestion}
      pendingQuestion={pendingQuestion}
      onAsk={ask}
      onReset={reset}
      members={["MF", "GF", "LP"]}
      intro={
        <>
          <p>{t("introKnowledgeBase")}</p>
          <p>{t("introHandover")}</p>
        </>
      }
      footnote={t("footnote", { count: 6 })}
    />
  )
}
