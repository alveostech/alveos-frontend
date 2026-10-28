import type { ReactNode } from "react"

export type StatStripItem = {
  label: string
  value: ReactNode
  /** Shown beside the value, e.g. the change vs the previous period. */
  footnote?: ReactNode
}

/** Headline figures side by side in one band, split by thin dividers. */
export const StatStrip = ({ items }: { items: StatStripItem[] }) => (
  // the 1px gap over a border-coloured background draws the dividers, on any number of rows
  <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-black/8 bg-black/8 lg:grid-cols-4 dark:border-white/[.145] dark:bg-white/[.145]">
    {items.map((item) => (
      <div key={item.label} className="flex flex-col gap-1 bg-zinc-50 px-7 py-6 dark:bg-zinc-950">
        <dt className="text-sm text-zinc-600 dark:text-zinc-400">{item.label}</dt>
        <dd className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-4xl font-semibold tabular-nums text-black dark:text-zinc-50">{item.value}</span>
          {item.footnote && <span className="text-sm text-zinc-600 dark:text-zinc-400">{item.footnote}</span>}
        </dd>
      </div>
    ))}
  </dl>
)
