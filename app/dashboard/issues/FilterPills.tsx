"use client"

import { Button } from "@/app/_components/button/Button"

export type FilterPill<T extends string> = {
  value: T
  label: string
  count: number
  /** Shows the count in red while the pill is not active, e.g. urgent issues. */
  alert?: boolean
}

type FilterPillsProps<T extends string> = {
  /** Accessible name of the group. */
  label: string
  items: FilterPill<T>[]
  /** The active pill, if any. */
  value: T | null
  onChange: (value: T) => void
  className?: string
}

/** A row of rounded toggle buttons with counts — quick filters and segments. */
export const FilterPills = <T extends string>({ label, items, value, onChange, className = "" }: FilterPillsProps<T>) => (
  <div role="group" aria-label={label} className={`flex flex-wrap items-center gap-1.5 ${className}`}>
    {items.map((item) => {
      const active = item.value === value
      return (
        <Button
          key={item.value}
          size="sm"
          variant={active ? "primary" : "secondary"}
          aria-pressed={active}
          className="h-7! rounded-full! px-2.5! text-xs! whitespace-nowrap"
          onClick={() => onChange(item.value)}
        >
          {item.label}
          <span className={`tabular-nums ${item.alert && item.count > 0 && !active ? "text-red-600 dark:text-red-400" : "opacity-70"}`}>
            {item.count}
          </span>
        </Button>
      )
    })}
  </div>
)
