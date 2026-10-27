"use client"

import { useRef, type KeyboardEvent, type ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

export type SegmentedControlItem<Value extends string> = {
  value: Value
  label: string
  icon?: LucideIcon
  /** Decorative content before the label when an icon doesn't fit, e.g. a priority's coloured bar. */
  leading?: ReactNode
}

type SegmentedControlSize = "sm" | "md" | "lg"

type SegmentedControlProps<Value extends string> = {
  /** Names the choice for screen readers; it is not shown. */
  label: string
  items: SegmentedControlItem<Value>[]
  value: Value
  onChange: (value: Value) => void
  /** `sm` sits inline in a toolbar; `md` is a compact switch, e.g. in a dialog header; `lg` fills the width of a form, one equal column per item. */
  size?: SegmentedControlSize
  /** Shows only each item's icon; its label becomes the accessible name and tooltip. */
  iconOnly?: boolean
  className?: string
}

const GROUP_CLASSES: Record<SegmentedControlSize, string> = {
  sm: "inline-flex rounded-lg border border-black/8 p-0.5 dark:border-[#2a2a31]",
  md: "inline-flex gap-0.5 rounded-lg bg-black/5 p-0.5 dark:bg-white/[.08]",
  lg: "grid auto-cols-fr grid-flow-col gap-0.5 rounded-lg border border-black/8 bg-black/3 p-0.5 dark:border-white/[.145] dark:bg-white/5",
}

/** The picked option of `md` and `lg`: a raised white tab on the grey track. */
const RAISED_CLASSES =
  "font-medium text-zinc-500 aria-checked:bg-white aria-checked:text-black aria-checked:shadow-sm hover:text-black focus-visible:outline-black focus-visible:outline-offset-2 dark:text-zinc-400 dark:aria-checked:bg-zinc-800 dark:aria-checked:text-zinc-50 dark:hover:text-zinc-50 dark:focus-visible:outline-zinc-50"

const OPTION_CLASSES: Record<SegmentedControlSize, string> = {
  sm: "h-7 gap-1.5 rounded-md px-2.5 text-xs font-medium text-zinc-500 aria-checked:bg-black/[.06] aria-checked:text-black focus-visible:outline-black hover:text-black dark:text-zinc-400 dark:aria-checked:bg-white/10 dark:aria-checked:text-zinc-50 dark:focus-visible:outline-zinc-50 dark:hover:text-zinc-50",
  md: `h-7 gap-1.5 rounded-md px-2.5 text-sm ${RAISED_CLASSES}`,
  lg: `h-8 w-full justify-center gap-2 rounded-md px-3 text-sm ${RAISED_CLASSES}`,
}

const NEXT_KEYS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/**
 * A choice between a few options shown side by side, the picked one filled in —
 * e.g. who sees a comment. Buttons with radio semantics: only the picked one is
 * in the tab order, and the arrow keys move the choice, as in any radio group.
 */
export const SegmentedControl = <Value extends string>({
  label,
  items,
  value,
  onChange,
  size = "sm",
  iconOnly = false,
  className,
}: SegmentedControlProps<Value>) => {
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  const handleKeyDown = (event: KeyboardEvent, index: number) => {
    const step = NEXT_KEYS[event.key]
    if (!step) {
      return
    }
    event.preventDefault()
    const next = (index + step + items.length) % items.length
    onChange(items[next].value)
    buttons.current[next]?.focus()
  }

  return (
    <div role="radiogroup" aria-label={label} className={`${GROUP_CLASSES[size]} ${className ?? ""}`}>
      {items.map((item, index) => {
        const Icon = item.icon
        const checked = item.value === value
        return (
          <button
            key={item.value}
            ref={(element) => {
              buttons.current[index] = element
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={iconOnly ? item.label : undefined}
            title={iconOnly ? item.label : undefined}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`flex cursor-pointer items-center whitespace-nowrap transition-colors select-none focus-visible:outline-2 ${OPTION_CLASSES[size]}`}
          >
            {Icon && <Icon aria-hidden strokeWidth={2} className={size === "lg" ? "size-4" : "size-3.5"} />}
            {item.leading}
            {!iconOnly && item.label}
          </button>
        )
      })}
    </div>
  )
}
