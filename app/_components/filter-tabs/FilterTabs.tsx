"use client"

import { KeyboardEvent, useRef } from "react"
import type { LucideIcon } from "lucide-react"

export type FilterTabItem<Value extends string> = {
  value: Value
  label: string
  count?: number
  /** Shown before the label. */
  icon?: LucideIcon
}

type FilterTabsSize = "sm" | "md"

// `sm` matches the other `sm` controls (h-8), so the tabs line up in a toolbar next to them.
const SIZE_CLASSES: Record<FilterTabsSize, string> = {
  sm: "h-8",
  md: "py-2",
}

type FilterTabsProps<Value extends string> = {
  items: FilterTabItem<Value>[]
  value: Value
  onChange: (value: Value) => void
  /** Labels the tablist for screen readers, e.g. "Filter the queue". */
  label: string
  /** id of the element the tabs filter, which must carry `role="tabpanel"`. */
  controls?: string
  size?: FilterTabsSize
  className?: string
}

export const FilterTabs = <Value extends string>({
  items,
  value,
  onChange,
  label,
  controls,
  size = "md",
  className,
}: FilterTabsProps<Value>) => {
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([])

  // Arrow keys move between tabs and select as they go, per the WAI-ARIA tabs
  // pattern; only the selected tab is in the tab order.
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = items.findIndex((item) => item.value === value)
    const lastIndex = items.length - 1

    const nextIndex = (() => {
      switch (event.key) {
        case "ArrowRight":
          return currentIndex === lastIndex ? 0 : currentIndex + 1
        case "ArrowLeft":
          return currentIndex === 0 ? lastIndex : currentIndex - 1
        case "Home":
          return 0
        case "End":
          return lastIndex
        default:
          return -1
      }
    })()

    if (nextIndex === -1) {
      return
    }
    event.preventDefault()
    onChange(items[nextIndex].value)
    tabsRef.current[nextIndex]?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={handleKeyDown}
      className={`flex gap-1 ${className ?? ""}`}
    >
      {items.map((item, index) => {
        const selected = item.value === value
        const Icon = item.icon
        return (
          <button
            key={item.value}
            ref={(element) => {
              tabsRef.current[index] = element
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={controls}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.value)}
            className={`flex cursor-pointer items-center gap-2 border-b-2 px-3 ${SIZE_CLASSES[size]} text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black dark:focus-visible:outline-zinc-50 ${
              selected
                ? "border-black font-medium text-black dark:border-zinc-50 dark:text-zinc-50"
                : "border-transparent text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
            }`}
          >
            {Icon && <Icon size={15} className="shrink-0" aria-hidden="true" />}
            {item.label}
            {item.count !== undefined && (
              <span
                className={`rounded-full border px-1.5 text-[11px] tabular-nums transition-colors ${
                  selected
                    ? "border-black/15 bg-black/5 text-black dark:border-white/20 dark:bg-white/10 dark:text-zinc-50"
                    : "border-black/8 text-zinc-500 dark:border-white/[.145] dark:text-zinc-400"
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
