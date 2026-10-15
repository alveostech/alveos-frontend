"use client"

import type { ReactNode } from "react"
import { Sparkles, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { AI_ACCENT_SOFT } from "@/app/_components/ai-badge/AiBadge"
import { Button } from "@/app/_components/button/Button"
import { BOX, TITLE_TEXT } from "@/app/_components/issue-detail/styles"

export type AiFinding = {
  id: string
  icon: LucideIcon
  /** E.g. "Similar tickets · 3". */
  label: ReactNode
  onView?: () => void
}

type AiFindingsCardProps = {
  /** What the assistant concluded, e.g. which knowledge base has an answer. */
  headline: ReactNode
  findings: AiFinding[]
}

/** What the AI assistant found while a ticket is written: an answer, similar tickets, duplicates. */
export const AiFindingsCard = ({ headline, findings }: AiFindingsCardProps) => {
  const t = useTranslations("aiFindings")

  return (
    <section className={`${BOX} flex flex-col gap-2.5 p-3`}>
      <p className={`flex items-center gap-2.5 text-sm ${TITLE_TEXT}`}>
        <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-lg ${AI_ACCENT_SOFT}`}>
          <Sparkles className="size-3.5" strokeWidth={2} />
        </span>
        {headline}
      </p>
      {findings.length > 0 && (
        <ul className="flex flex-col gap-2">
          {findings.map(({ id, icon: Icon, label, onView }) => (
            <li
              key={id}
              className="flex min-h-10 items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 pr-1.5 pl-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300"
            >
              <Icon aria-hidden className="size-3.5 shrink-0" strokeWidth={2} />
              <span className="min-w-0 flex-1">{label}</span>
              <Button variant="ghost" size="sm" onClick={onView} className="h-7! px-2! text-xs! text-inherit!">
                {t("view")}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
