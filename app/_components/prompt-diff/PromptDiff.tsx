"use client"

import { useTranslations } from "next-intl"
import { diffLines } from "@/app/_lib/staff/ai-prompts"

const LINE_CLASSES = {
  same: "text-fg-muted",
  added: "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300",
  removed: "bg-red-50 text-red-900 line-through decoration-red-400/60 dark:bg-red-950/40 dark:text-red-300",
} as const

const MARKS = { same: " ", added: "+", removed: "−" } as const

/** Two texts line by line: what `after` keeps, adds and removes from `before`. */
export const PromptDiff = ({ before, after }: { before: string, after: string }) => {
  const t = useTranslations("promptDiff")
  const lines = diffLines(before, after)
  const changed = lines.some((line) => line.kind !== "same")

  if (!changed) {
    return <p className="text-sm text-fg-muted">{t("same")}</p>
  }

  return (
    <div role="region" aria-label={t("label")} className="max-h-96 overflow-auto rounded-lg border border-black/8 font-mono text-xs leading-5 dark:border-line">
      {lines.map((line, index) => (
        // the same line can repeat: its place is its key
        <div key={index} className={`flex gap-2 px-3 whitespace-pre-wrap ${LINE_CLASSES[line.kind]}`}>
          <span aria-hidden className="w-3 shrink-0 select-none">{MARKS[line.kind]}</span>
          <span className="min-w-0 break-words">
            <span className="sr-only">{t(`kinds.${line.kind}`)}</span>
            {line.text || " "}
          </span>
        </div>
      ))}
    </div>
  )
}
