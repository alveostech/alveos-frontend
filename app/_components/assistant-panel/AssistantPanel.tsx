"use client"

import { FormEvent, ReactNode, useState } from "react"
import { Sparkles, ArrowRight } from "lucide-react"
import { useTranslations } from "next-intl"

export type AssistantSuggestion = {
  id: string
  label: string
  icon?: ReactNode
}

export type AssistantExchange = {
  question: string
  answer: ReactNode
}

type AssistantPanelProps = {
  title?: string
  /** Shown only while no question has been asked. */
  intro?: ReactNode
  suggestionsLabel?: string
  suggestions: AssistantSuggestion[]
  /** The question/answer pair on screen; `null` shows the suggestions again. */
  exchange?: AssistantExchange | null
  /** Renders the asked question with a typing indicator instead of an answer. */
  thinking?: boolean
  /** The pending question while `thinking` — the answer has not arrived yet. */
  pendingQuestion?: string
  onAsk: (question: string, suggestionId?: string) => void
  onReset?: () => void
  footnote?: ReactNode
  /** Initials of the people behind the assistant, e.g. ["MF", "GF", "LP"]. */
  members?: string[]
  className?: string
}

export const AssistantPanel = ({
  title,
  intro,
  suggestionsLabel,
  suggestions,
  exchange,
  thinking = false,
  pendingQuestion,
  onAsk,
  onReset,
  footnote,
  members,
  className,
}: AssistantPanelProps) => {
  const t = useTranslations("assistantPanel")
  const [draft, setDraft] = useState("")
  const panelTitle = title ?? t("title")

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const question = draft.trim()
    if (!question) {
      return
    }
    setDraft("")
    onAsk(question)
  }

  const askedQuestion = exchange?.question ?? pendingQuestion
  const showConversation = thinking || !!exchange

  return (
    <section
      aria-label={panelTitle}
      className={`flex flex-col overflow-hidden rounded-lg border border-fg/[.08] dark:border-white/[.08] bg-zinc-900 text-zinc-300 ${className ?? ""}`}
    >
      <header className="flex items-center gap-2 border-b border-fg/[.08] dark:border-white/[.08] px-3 py-2.5">
        <span className="grid size-6 shrink-0 place-items-center rounded-md border border-blue-400/30 bg-blue-400/15 text-blue-300">
          <Sparkles className="size-3.5" />
        </span>
        <h2 className="flex-1 text-sm font-semibold text-white">{panelTitle}</h2>
        {members && (
          <div className="flex gap-1">
            {members.map((initials) => (
              <span
                key={initials}
                className="grid size-5 place-items-center rounded-full bg-fg/10 dark:bg-white/10 text-[11px] font-bold text-zinc-400"
              >
                {initials}
              </span>
            ))}
          </div>
        )}
      </header>

      {!showConversation && intro && (
        <div className="flex flex-col gap-2 px-3 py-3 text-sm leading-relaxed">{intro}</div>
      )}

      {showConversation ? (
        <div className="flex flex-col gap-2 border-t border-fg/[.08] dark:border-white/[.08] p-3" aria-live="polite">
          <p className="border-b border-fg/[.08] dark:border-white/[.08] pb-2 text-xs text-zinc-400">
            {t.rich("youAsked", {
              question: askedQuestion ?? "",
              highlight: (chunks) => <span className="font-medium text-white">{chunks}</span>,
            })}
          </p>

          {thinking ? (
            <span className="flex h-5 items-center gap-1" aria-label={t("answering")}>
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className="size-1.5 animate-pulse rounded-full bg-blue-300 motion-reduce:animate-none"
                  style={{ animationDelay: `${dot * 150}ms` }}
                />
              ))}
            </span>
          ) : (
            <>
              <div className="text-sm leading-relaxed">{exchange?.answer}</div>
              {onReset && (
                <button
                  type="button"
                  onClick={onReset}
                  className="cursor-pointer self-start rounded border border-fg/[.08] dark:border-white/[.08] px-2 py-1 text-xs font-semibold text-blue-300 transition-colors hover:bg-fg/10 dark:hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
                >
                  {t("askSomethingElse")}
                </button>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="border-t border-fg/[.08] dark:border-white/[.08]">
          <p className="px-3 pt-3 pb-1.5 text-[11px] font-bold tracking-widest text-zinc-500 uppercase">
            {suggestionsLabel ?? t("suggestionsLabel")}
          </p>
          {suggestions.map((suggestion) => (
            <button
              key={suggestion.id}
              type="button"
              onClick={() => onAsk(suggestion.label, suggestion.id)}
              className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-sm text-zinc-300 transition-colors hover:bg-fg/[.06] dark:hover:bg-white/[.06] hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-300"
            >
              <span className="shrink-0 text-zinc-500">{suggestion.icon}</span>
              {suggestion.label}
            </button>
          ))}
        </div>
      )}

      {/* Keeps the composer at the bottom when the panel is taller than its content. */}
      <div className="min-h-0 flex-1" />

      <form
        onSubmit={handleSubmit}
        className="mx-3 mt-2 flex items-center gap-2 rounded-lg border border-fg/[.08] dark:border-white/[.08] bg-black py-1 pr-1 pl-2.5 focus-within:border-blue-400/60"
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t("placeholder")}
          name="assistant-message"
          autoComplete="off"
          aria-label={t("inputLabel")}
          className="min-w-0 flex-1 bg-transparent py-1 text-sm text-white outline-none placeholder:text-zinc-500"
        />
        <button
          type="submit"
          aria-label={t("send")}
          className="grid size-6 shrink-0 cursor-pointer place-items-center rounded bg-blue-400 text-black transition-colors hover:bg-blue-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
        >
          <ArrowRight className="size-3.5" />
        </button>
      </form>

      {footnote && <p className="px-3 py-2.5 text-[11px] leading-snug text-zinc-500">{footnote}</p>}
    </section>
  )
}
