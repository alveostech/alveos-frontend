"use client"

import { FileText } from "lucide-react"
import { useTranslations } from "next-intl"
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

const SMALL_BUTTON_CLASSES =
  "inline-flex h-7 shrink-0 cursor-pointer items-center rounded-md border border-[#C9D4D3] bg-white px-2.5 text-xs font-medium text-[#12201F] transition-colors hover:bg-[#F2F5F5] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6670]"

/**
 * Under a field the AI assistant reads: where it looks, extra context to give it,
 * and what it filled in — with undo and a new fill. Always light.
 */
export const AiFillBar = ({ sources, filled, filling, onUndo, onFillAgain, onAddContext }: AiFillBarProps) => {
  const t = useTranslations("aiFillBar")

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#4F6260]">
        <span className="inline-flex items-center gap-1.5">
          <FileText aria-hidden className="size-3.5 shrink-0" strokeWidth={2} />
          {t("uses", { sources: sources.join(" · ") })}
        </span>
        <DashedAddButton onClick={onAddContext}>{t("localContext")}</DashedAddButton>
      </div>
      <div className="flex items-center gap-2">
        <span aria-live="polite" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6670]">
          {(filling || filled !== null) && (
            <span aria-hidden className={`size-1.5 rounded-full bg-[#12B886] ${filling ? "animate-pulse" : ""}`} />
          )}
          {filling ? t("filling") : filled !== null ? t("filled", { count: filled }) : null}
        </span>
        <button type="button" disabled={filled === null || filling} onClick={onUndo} className={SMALL_BUTTON_CLASSES}>
          {t("undo")}
        </button>
        <button type="button" disabled={filling} onClick={onFillAgain} className={SMALL_BUTTON_CLASSES}>
          {t("fillAgain")}
        </button>
      </div>
    </div>
  )
}
