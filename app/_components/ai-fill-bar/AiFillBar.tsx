"use client"

import { FileText } from "lucide-react"
import { useTranslations } from "next-intl"
import { AI_ACCENT_TEXT } from "@/app/_components/ai-badge/AiBadge"
import { Button } from "@/app/_components/button/Button"
import { DashedAddButton } from "@/app/_components/dashed-add-button/DashedAddButton"

type AiFillBarProps = {
  /** The knowledge bases the assistant reads from. */
  sources: string[]
  /** How many fields the last fill set; `null` before any fill or after an undo. */
  filled: number | null
  /** A fill is running. */
  filling: boolean
  onUndo: () => void
  onFillAgain: () => void
  onAddContext?: () => void
}

const SMALL_BUTTON_CLASSES = "h-7! px-2.5! text-xs!"

/**
 * Under a field the AI assistant reads: where it looks, extra context to give it,
 * and what it filled in — with undo and a new fill.
 */
export const AiFillBar = ({ sources, filled, filling, onUndo, onFillAgain, onAddContext }: AiFillBarProps) => {
  const t = useTranslations("aiFillBar")

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="flex flex-wrap items-center gap-2.5 text-xs text-zinc-500 dark:text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <FileText aria-hidden className="size-3.5 shrink-0" strokeWidth={2} />
          {t("uses", { sources: sources.join(" · ") })}
        </span>
        <DashedAddButton onClick={onAddContext}>{t("localContext")}</DashedAddButton>
      </div>
      <div className="flex items-center gap-2">
        <span aria-live="polite" className={`inline-flex items-center gap-1.5 text-xs font-medium ${AI_ACCENT_TEXT}`}>
          {(filling || filled !== null) && (
            <span aria-hidden className={`size-1.5 rounded-full bg-violet-500 ${filling ? "animate-pulse" : ""}`} />
          )}
          {filling ? t("filling") : filled !== null ? t("filled", { count: filled }) : null}
        </span>
        <Button variant="secondary" size="sm" disabled={filled === null || filling} onClick={onUndo} className={SMALL_BUTTON_CLASSES}>
          {t("undo")}
        </Button>
        <Button variant="secondary" size="sm" disabled={filling} onClick={onFillAgain} className={SMALL_BUTTON_CLASSES}>
          {t("fillAgain")}
        </Button>
      </div>
    </div>
  )
}
