"use client"

import type { ReactNode } from "react"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"

export type StatCardTone = "default" | "danger"
export type StatCardDeltaTone = "positive" | "negative"
export type StatCardFootnoteTone = "muted" | "danger"

type StatCardProps = {
  label: string
  value: ReactNode
  /** Highlighted prefix of the footnote line, e.g. "+3". */
  delta?: string
  deltaTone?: StatCardDeltaTone
  footnote?: ReactNode
  footnoteTone?: StatCardFootnoteTone
  tone?: StatCardTone
  /**
   * Shown before the label — e.g. an alert on a danger card. A node, not a
   * component: a server page could not pass a component across to this client
   * component.
   */
  icon?: ReactNode
  loading?: boolean
}

const CARD_TONE_CLASSES: Record<StatCardTone, string> = {
  default: "border-black/8 bg-white dark:border-white/[.145] dark:bg-white/[.03]",
  danger: "border-red-300 bg-red-50 dark:border-red-900/60 dark:bg-red-950/30",
}

const LABEL_TONE_CLASSES: Record<StatCardTone, string> = {
  default: "text-zinc-500 dark:text-zinc-400",
  danger: "text-red-700 dark:text-red-400",
}

const VALUE_TONE_CLASSES: Record<StatCardTone, string> = {
  default: "text-black dark:text-zinc-50",
  danger: "text-red-700 dark:text-red-400",
}

const DELTA_TONE_CLASSES: Record<StatCardDeltaTone, string> = {
  positive: "text-emerald-700 dark:text-emerald-400",
  negative: "text-red-600 dark:text-red-400",
}

const FOOTNOTE_TONE_CLASSES: Record<StatCardFootnoteTone, string> = {
  muted: "text-zinc-500 dark:text-zinc-400",
  danger: "text-red-700 dark:text-red-400",
}

export const StatCard = ({
  label,
  value,
  delta,
  deltaTone = "positive",
  footnote,
  footnoteTone = "muted",
  tone = "default",
  icon,
  loading = false,
}: StatCardProps) => {
  // Same 1s grace period as the sidebar and the welcome banner.
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  return (
    <div data-panel className={`flex flex-col gap-2 rounded-lg border p-4 ${CARD_TONE_CLASSES[tone]}`}>
      <div className={`flex items-center gap-1.5 ${LABEL_TONE_CLASSES[tone]}`}>
        {icon}
        <span className="text-[11px] font-semibold tracking-wider uppercase">{label}</span>
      </div>

      {loading ? (
        <div className="flex flex-col gap-2">
          {showLoadingSkeleton && (
            <>
              <Skeleton className="h-8 w-12" />
              <Skeleton className="h-4 w-28" />
            </>
          )}
        </div>
      ) : (
        <>
          <p className={`text-3xl leading-none font-semibold tabular-nums ${VALUE_TONE_CLASSES[tone]}`}>
            {value}
          </p>
          {(delta || footnote) && (
            <p className={`text-xs ${FOOTNOTE_TONE_CLASSES[footnoteTone]}`}>
              {delta && (
                <span className={`font-semibold ${DELTA_TONE_CLASSES[deltaTone]}`}>{delta} </span>
              )}
              {footnote}
            </p>
          )}
        </>
      )}
    </div>
  )
}
