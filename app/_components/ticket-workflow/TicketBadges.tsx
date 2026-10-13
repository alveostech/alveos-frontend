"use client"

import { useTranslations } from "next-intl"
import type { TicketStage, TicketType } from "@/app/_lib/issues/types"

/** Text and background are paired so every badge keeps its contrast in both themes. */
const STAGE_CLASSES: Record<TicketStage, string> = {
  new: "border-zinc-300 bg-zinc-50 text-zinc-700 dark:border-zinc-700 dark:bg-white/[.04] dark:text-zinc-300",
  triage: "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-300",
  approval:
    "border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-900/60 dark:bg-violet-950/30 dark:text-violet-300",
  in_progress:
    "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-400",
  waiting:
    "border-dashed border-zinc-400 bg-white text-zinc-700 dark:border-zinc-600 dark:bg-transparent dark:text-zinc-300",
  resolved:
    "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300",
  closed: "border-zinc-600 bg-zinc-600 text-white dark:border-zinc-500 dark:bg-zinc-600",
  rejected: "border-red-300 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300",
}

/** Where a ticket is in its lifecycle. */
export const StageBadge = ({ stage }: { stage: TicketStage }) => {
  const t = useTranslations("ticket.stage")
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 text-[11px] leading-[18px] font-semibold whitespace-nowrap ${STAGE_CLASSES[stage]}`}
    >
      {t(stage)}
    </span>
  )
}

export const TicketTypeLabel = ({ type }: { type: TicketType }) => {
  const t = useTranslations("ticket.type")
  return <span className="text-xs whitespace-nowrap text-zinc-600 dark:text-zinc-400">{t(type)}</span>
}
