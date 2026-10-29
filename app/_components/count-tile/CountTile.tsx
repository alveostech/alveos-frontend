"use client"

import { useFormatter } from "next-intl"

type CountTileProps = {
  value: number
  /** What the number counts, under it, e.g. "org admins, inherited". */
  label: string
}

/** A small figure with its meaning underneath, to sit in a row of others inside a card. */
export const CountTile = ({ value, label }: CountTileProps) => {
  const format = useFormatter()
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-lg bg-black/[.03] px-3 py-2.5 dark:bg-white/[.04]">
      <span className="text-xl leading-none font-semibold tabular-nums text-black dark:text-zinc-50">{format.number(value)}</span>
      <span className="text-xs text-zinc-500 dark:text-zinc-400">{label}</span>
    </div>
  )
}
