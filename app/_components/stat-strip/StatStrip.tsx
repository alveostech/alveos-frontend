import type { CSSProperties, ReactNode } from "react"
import type { StatCardDeltaTone } from "@/app/_components/stat-card/StatCard"
import type { ReportCardSurface } from "@/app/_components/report-card/ReportCard"

export type StatStripItem = {
  label: string
  value: ReactNode
  /** e.g. "+3.2%": coloured by `deltaTone`, before the footnote. */
  delta?: string
  deltaTone?: StatCardDeltaTone
  footnote?: ReactNode
}

const DELTA_TONE_CLASSES: Record<StatCardDeltaTone, string> = {
  positive: "text-emerald-600 dark:text-emerald-400",
  negative: "text-red-600 dark:text-red-400",
}

/**
 * Peer figures in one container split by thin lines, smaller than a row of `StatCard`s:
 * for a few headline numbers that sit above the chart they summarise.
 */
export const StatStrip = ({
  items,
  className,
  surface = "default",
}: {
  items: StatStripItem[]
  className?: string
  /** As on `ReportCard`: `dashboard` takes the home's card grey on dark. */
  surface?: ReportCardSurface
}) => (
  <dl
    // Two per row on a phone, one column per figure from `sm` up.
    className={`grid grid-cols-2 rounded-lg border sm:grid-cols-[repeat(var(--stat-columns),minmax(0,1fr))] sm:divide-x sm:divide-black/8 sm:dark:divide-white/10 ${
      surface === "dashboard"
        ? "border-black/8 bg-white dark:border-[#26262a] dark:bg-[#1a1a1d]"
        : "border-black/8 bg-white dark:border-white/[.145] dark:bg-white/[.03]"
    } ${className ?? ""}`}
    style={{ "--stat-columns": items.length } as CSSProperties}
  >
    {items.map((item) => (
      <div key={item.label} className="flex min-w-0 flex-col gap-1 px-4 py-3">
        <dt className="truncate text-xs text-zinc-500 dark:text-zinc-400">{item.label}</dt>
        <dd className="text-xl leading-tight font-medium text-black tabular-nums dark:text-zinc-50">{item.value}</dd>
        {(item.delta || item.footnote) && (
          <dd className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
            {item.delta && (
              <span className={`font-medium ${DELTA_TONE_CLASSES[item.deltaTone ?? "positive"]}`}>{item.delta} </span>
            )}
            {item.footnote}
          </dd>
        )}
      </div>
    ))}
  </dl>
)
