"use client"

import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
} from "react"
import type { LucideIcon } from "lucide-react"
import { Button } from "@/app/_components/button/Button"

export type MenuItem = {
  id: string
  label: string
  icon?: LucideIcon
  onSelect: () => void
  /** Destructive action, shown in red. */
  danger?: boolean
  disabled?: boolean
}

type MenuProps = {
  id: string
  items: MenuItem[]
  /** The trigger `Button`'s props — label, icon, variant, aria-label… */
  trigger: Omit<ComponentProps<typeof Button>, "id" | "onClick">
  /** Which edge of the trigger the menu lines up with. */
  align?: "start" | "end"
  /** Which side of the trigger the menu opens on: `top` for a trigger near the bottom of the screen. */
  side?: "top" | "bottom"
}

const ITEM_CLASSES =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-sm outline-none disabled:cursor-not-allowed disabled:opacity-50"

/**
 * Dropdown menu of actions behind a `Button`. Closes on click outside,
 * Escape (returning focus to the trigger) and Tab; arrow keys move between
 * items, following the WAI-ARIA menu button pattern.
 */
export const Menu = ({ id, items, trigger, align = "start", side = "bottom" }: MenuProps) => {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const itemsRef = useRef<(HTMLButtonElement | null)[]>([])

  const enabledIndexes = items.flatMap((item, index) =>
    item.disabled ? [] : [index],
  )

  const focusTrigger = () =>
    containerRef.current?.querySelector<HTMLButtonElement>(`#${CSS.escape(id)}`)?.focus()

  useEffect(() => {
    if (!open) {
      return
    }
    itemsRef.current[enabledIndexes[0]]?.focus()

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("pointerdown", handlePointerDown)
    return () => document.removeEventListener("pointerdown", handlePointerDown)
    // Focus the first item only when the menu opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault()
      setOpen(false)
      focusTrigger()
      return
    }
    if (event.key === "Tab") {
      setOpen(false)
      return
    }

    const current = enabledIndexes.indexOf(
      itemsRef.current.findIndex((element) => element === document.activeElement),
    )
    const last = enabledIndexes.length - 1
    const next = (() => {
      switch (event.key) {
        case "ArrowDown":
          return current === last ? 0 : current + 1
        case "ArrowUp":
          return current <= 0 ? last : current - 1
        case "Home":
          return 0
        case "End":
          return last
        default:
          return -1
      }
    })()
    if (next === -1) {
      return
    }
    event.preventDefault()
    itemsRef.current[enabledIndexes[next]]?.focus()
  }

  return (
    <div ref={containerRef} className="relative inline-flex">
      <Button
        {...trigger}
        id={id}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      />
      {open && (
        <div
          role="menu"
          aria-labelledby={id}
          onKeyDown={handleKeyDown}
          className={`absolute z-30 min-w-44 rounded-lg border border-black/8 bg-white p-1 shadow-lg dark:border-line dark:bg-surface ${
            side === "top" ? "bottom-full mb-1" : "top-full mt-1"
          } ${align === "end" ? "right-0" : "left-0"}`}
        >
          {items.map((item, index) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                ref={(element) => {
                  itemsRef.current[index] = element
                }}
                type="button"
                role="menuitem"
                tabIndex={-1}
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false)
                  focusTrigger()
                  item.onSelect()
                }}
                className={`${ITEM_CLASSES} ${
                  item.danger
                    ? "text-red-600 hover:bg-red-50 focus:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 dark:focus:bg-red-950/40"
                    : "text-black hover:bg-black/5 focus:bg-black/5 dark:text-zinc-50 dark:hover:bg-white/10 dark:focus:bg-white/10"
                }`}
              >
                {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
                {item.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
