"use client"

import { useRef, type KeyboardEvent } from "react"
import type { LucideIcon } from "lucide-react"

export type SegmentedControlItem<Value extends string> = { value: Value, label: string, icon?: LucideIcon }

type SegmentedControlSize = "sm" | "md" | "lg"

type SegmentedControlProps<Value extends string> = {
  /** Names the choice for screen readers; it is not shown. */
  label: string
  items: SegmentedControlItem<Value>[]
  value: Value
  onChange: (value: Value) => void
  /** `sm` sits inline in a toolbar; `md` is a compact switch, e.g. in a dialog header; `lg` fills the width of a form, one equal column per item. */
  size?: SegmentedControlSize
  className?: string
}

const GROUP_CLASSES: Record<SegmentedControlSize, string> = {
  sm: "inline-flex rounded-lg border border-black/8 p-0.5 dark:border-[#2a2a31]",
  md: "inline-flex gap-0.5 rounded-[10px] bg-[#EEF3F2] p-[3px]",
  lg: "grid auto-cols-fr grid-flow-col gap-1 rounded-xl border border-[#DCE4E3] bg-[#EEF3F2] p-1",
}

const OPTION_CLASSES: Record<SegmentedControlSize, string> = {
  sm: "h-7 gap-1.5 rounded-md px-2.5 text-xs font-medium text-zinc-500 aria-checked:bg-black/[.06] aria-checked:text-black focus-visible:outline-black hover:text-black dark:text-zinc-400 dark:aria-checked:bg-white/10 dark:aria-checked:text-zinc-50 dark:focus-visible:outline-zinc-50 dark:hover:text-zinc-50",
  md: "min-h-[34px] gap-1.5 rounded-lg px-3 text-[13px] font-normal text-[#3D504E] aria-checked:bg-white aria-checked:font-semibold aria-checked:text-[#0B6670] aria-checked:shadow-[0_1px_2px_rgba(12,42,45,0.14)] focus-visible:outline-[#0B6670] focus-visible:outline-offset-2",
  lg: "h-[46px] w-full justify-center gap-2 rounded-[9px] border-[1.5px] border-transparent px-3 text-[15px] font-normal text-[#3D504E] aria-checked:border-[#9FC9C2] aria-checked:bg-[#E6F4F2] aria-checked:font-semibold aria-checked:text-[#12201F] focus-visible:outline-[#0B6670] focus-visible:outline-offset-2 hover:text-[#12201F]",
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
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`flex cursor-pointer items-center whitespace-nowrap transition-colors select-none focus-visible:outline-2 ${OPTION_CLASSES[size]}`}
          >
            {Icon && <Icon aria-hidden strokeWidth={2} className={size === "lg" ? "size-[18px]" : "size-3.5"} />}
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
