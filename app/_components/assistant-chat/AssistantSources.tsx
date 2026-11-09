"use client"

import { useState } from "react"
import { BookOpen, FileText, Globe, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { assistantSourceId, type AssistantSource } from "@/app/_lib/assistant/assistant-exchange"
import { knowledgeItemHref } from "@/app/_lib/knowledge/spaces"

const TYPE_ICONS: Record<AssistantSource["type"], LucideIcon> = {
  ARTICLE: BookOpen,
  DOCUMENT: FileText,
  WEBSITE: Globe,
}

/** One passage (chunk): clamped to a few lines until expanded. */
const SourceChunk = ({ headingPath, text }: AssistantSource["snippets"][number]) => {
  const t = useTranslations("assistantChat.sources")
  const [expanded, setExpanded] = useState(false)

  return (
    <li className="flex flex-col gap-1 rounded-lg bg-black/40 px-3 py-2">
      {headingPath && <span className="text-[11px] font-medium text-fg-muted">{headingPath}</span>}
      <p className={`text-[13px] leading-relaxed whitespace-pre-wrap text-fg-soft ${expanded ? "" : "line-clamp-4"}`}>{text}</p>
      <button
        type="button"
        onClick={() => setExpanded((current) => !current)}
        className="cursor-pointer self-start text-[12px] font-medium text-accent-fg dark:text-[#E3B400] hover:underline focus-visible:outline-2 focus-visible:outline-accent-line dark:focus-visible:outline-[#E3B400]"
      >
        {expanded ? t("showLess") : t("showMore")}
      </button>
    </li>
  )
}

type AssistantSourcesProps = {
  /** The answer they belong to: their ids (what its citations link to) are unique per answer. */
  exchangeId: number
  sources: AssistantSource[]
  /** Numbers the answer cites, e.g. from "[2]": those are marked. */
  cited: Set<number>
}

/** The knowledge base items an answer drew on, each with its passages (chunks). Dark-only, like the chat. */
export const AssistantSources = ({ exchangeId, sources, cited }: AssistantSourcesProps) => {
  const t = useTranslations("assistantChat.sources")
  if (sources.length === 0) {
    return null
  }

  return (
    <section aria-label={t("label")} className="flex flex-col gap-2">
      <h3 className="text-[11px] font-bold tracking-widest text-fg-subtle uppercase">{t("label")}</h3>
      <ol className="flex flex-col gap-2">
        {sources.map((source) => {
          const Icon = TYPE_ICONS[source.type]
          return (
            <li
              key={source.id}
              id={assistantSourceId(exchangeId, source.number)}
              className={`flex scroll-mt-4 flex-col gap-2 rounded-xl border p-3 ${cited.has(source.number) ? "border-accent-line/40 dark:border-[#E3B400]/40 bg-[#E3B400]/5" : "border-fg/8 bg-surface-2 dark:bg-[#1f1f22]"}`}
            >
              <div className="flex items-center gap-2">
                <span className="grid size-5 shrink-0 place-items-center rounded bg-fg/10 dark:bg-white/10 text-[11px] font-bold text-fg">{source.number}</span>
                <Icon aria-hidden className="size-4 shrink-0 text-fg-muted" />
                <a
                  href={knowledgeItemHref(source)}
                  target={source.type === "WEBSITE" ? "_blank" : undefined}
                  rel={source.type === "WEBSITE" ? "noreferrer" : undefined}
                  className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-fg hover:underline"
                >
                  {source.title}
                </a>
                {cited.has(source.number) && <span className="text-[11px] font-medium text-accent-fg dark:text-[#E3B400]">{t("cited")}</span>}
              </div>
              {source.snippets.length > 0 ? (
                <ul className="flex flex-col gap-1.5">
                  {source.snippets.map((snippet, index) => (
                    <SourceChunk key={index} {...snippet} />
                  ))}
                </ul>
              ) : (
                <p className="text-[12px] text-fg-muted">{t("titleMatch")}</p>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
