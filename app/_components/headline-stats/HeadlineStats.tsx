import type { ReactNode } from "react"

export type HeadlineStatTone = "default" | "success" | "warning" | "danger"

const TONE_CLASSES: Record<HeadlineStatTone, string> = {
  default: "text-black dark:text-zinc-50",
  success: "text-green-600 dark:text-green-400",
  warning: "text-amber-600 dark:text-amber-400",
  danger: "text-red-600 dark:text-red-400",
}

export type HeadlineStat = {
  label: string
  value: ReactNode
  tone?: HeadlineStatTone
  /** A line under the value, e.g. the change vs the previous period. */
  footnote?: ReactNode
}

/** A page's headline figures as a row of small cards, e.g. at the top of a department's overview. */
export const HeadlineStats = ({ items }: { items: HeadlineStat[] }) => (
  <dl className="grid gap-4 sm:auto-cols-fr sm:grid-flow-col">
    {items.map((item) => (
      <div
        key={item.label}
        className="flex min-w-0 flex-col gap-0.5 rounded-xl border border-black/8 bg-white px-4 py-3 dark:border-white/[.145] dark:bg-white/[.03]"
      >
        <dt className="truncate text-xs text-zinc-500 dark:text-zinc-400">{item.label}</dt>
        <dd className={`text-2xl font-semibold tabular-nums ${TONE_CLASSES[item.tone ?? "default"]}`}>{item.value}</dd>
        {item.footnote && <dd className="truncate text-xs text-zinc-500 dark:text-zinc-400">{item.footnote}</dd>}
      </div>
    ))}
  </dl>
)
