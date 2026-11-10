import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

export type HeadlineStatTone = "default" | "success" | "warning" | "danger"

const TONE_CLASSES: Record<HeadlineStatTone, string> = {
  default: "text-black dark:text-zinc-50",
  success: "text-green-700 dark:text-green-400",
  warning: "text-amber-700 dark:text-amber-400",
  danger: "text-red-600 dark:text-red-400",
}

export type HeadlineStat = {
  label: string
  value: ReactNode
  tone?: HeadlineStatTone
  /** A line under the value, e.g. the change vs the previous period. */
  footnote?: ReactNode
  /** Makes the whole card a link, e.g. to the issues behind the figure. */
  href?: string
}

/** A page's headline figures as a row of small cards, e.g. at the top of a department's overview. */
export const HeadlineStats = ({ items }: { items: HeadlineStat[] }) => (
  <dl className="grid gap-4 sm:auto-cols-fr sm:grid-flow-col">
    {items.map((item) => (
      <div
        key={item.label}
        data-panel
        className={`relative flex min-w-0 flex-col gap-0.5 rounded-xl border border-black/8 bg-white px-4 py-3 dark:border-white/[.145] dark:bg-white/[.03] ${
          item.href
            ? "transition-colors duration-150 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-black hover:bg-black/[.03] dark:focus-within:outline-zinc-50 dark:hover:bg-white/[.06]"
            : ""
        }`}
      >
        <dt className={`truncate text-xs text-zinc-500 dark:text-zinc-400 ${item.href ? "pr-5" : ""}`}>
          {item.href ? (
            // Stretched over the card, so the figures stay in the list's dt/dd structure.
            <Link href={item.href} className="outline-none after:absolute after:inset-0 after:rounded-xl">
              {item.label}
            </Link>
          ) : (
            item.label
          )}
        </dt>
        {item.href && <ArrowRight aria-hidden className="absolute top-3 right-4 size-3.5 text-zinc-500 dark:text-zinc-500" />}
        <dd className={`text-2xl font-semibold tabular-nums ${TONE_CLASSES[item.tone ?? "default"]}`}>{item.value}</dd>
        {item.footnote && <dd className="truncate text-xs text-zinc-500 dark:text-zinc-400">{item.footnote}</dd>}
      </div>
    ))}
  </dl>
)
