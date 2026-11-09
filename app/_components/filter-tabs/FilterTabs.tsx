"use client"

import { KeyboardEvent, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

export type FilterTabItem<Value extends string> = {
  value: Value
  label: string
  count?: number
  /** Shown before the label. */
  icon?: LucideIcon
  /** A small control after the label, inside the tab's underline but outside the tab itself — e.g. a `PinButton`. */
  action?: ReactNode
}

type FilterTabsSize = "sm" | "md"

// `sm` matches the other `sm` controls (h-8), so the tabs line up in a toolbar next to them.
const SIZE_CLASSES: Record<FilterTabsSize, string> = {
  sm: "h-8",
  md: "py-2",
}

type FilterTabsVariant = "underline" | "browser" | "pill"

// The sidebar's gradient and light. Yellow only along the top of the selected tab. On the
// highlight that slides behind the tabs, rather than on the selected tab itself.
// Light: a white tab on the page, lifted by its side borders.
const FILL_SELECTED =
  "border-x-line border-t-accent-line bg-surface dark:border-x-white/12 dark:bg-[linear-gradient(180deg,#2a2a2e_0%,#141416_100%)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]"
const FILL_UNSELECTED =
  "border-transparent hover:border-x-line hover:bg-surface-2 dark:hover:border-x-white/12 dark:hover:bg-[linear-gradient(180deg,#313136,#18181b)]"

type FilterTabsProps<Value extends string> = {
  items: FilterTabItem<Value>[]
  value: Value
  onChange: (value: Value) => void
  /** Labels the tablist for screen readers, e.g. "Filter the queue". */
  label: string
  /** id of the element the tabs filter, which must carry `role="tabpanel"`. */
  controls?: string
  /** Ignored by the browser variant, which has its own height. */
  size?: FilterTabsSize
  /**
   * `browser` looks like `PageTabs`' browser variant, for tabs that switch state instead of routes:
   * it sits in `DashboardPage`'s `headerBottom`, its active tab a raised card that opens onto the content below.
   * `pill` looks like `PageTabs`' pill variant, for the same use: an outlined h-8 track next to the title
   * (`DashboardPage`'s `titleAside`), the selected tab filled in by a highlight that slides to it.
   */
  variant?: FilterTabsVariant
  /**
   * Browser variant only: the tabs share the available width, touching and without scrolling, with the sidebar's
   * gradient and a highlight that slides to the selected one. For a narrow dark panel with few tabs.
   */
  fill?: boolean
  className?: string
}

export const FilterTabs = <Value extends string>({
  items,
  value,
  onChange,
  label,
  controls,
  size = "md",
  variant = "underline",
  fill = false,
  className,
}: FilterTabsProps<Value>) => {
  const browser = variant === "browser"
  const filling = browser && fill
  const pill = variant === "pill"
  // Both draw the selected tab with one highlight that slides behind the tabs.
  const sliding = filling || pill
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([])
  const wrappersRef = useRef<(HTMLDivElement | null)[]>([])
  const [highlight, setHighlight] = useState<{ left: number, width: number } | null>(null)
  // Off for the first placement, so the highlight appears in place instead of sliding in from the left.
  const [animated, setAnimated] = useState(false)
  const selectedIndex = items.findIndex((item) => item.value === value)

  useLayoutEffect(() => {
    if (!sliding) {
      return
    }
    const place = () => {
      const wrapper = wrappersRef.current[selectedIndex]
      setHighlight(wrapper ? { left: wrapper.offsetLeft, width: wrapper.offsetWidth } : null)
    }
    place()
    window.addEventListener("resize", place)
    return () => window.removeEventListener("resize", place)
  }, [sliding, selectedIndex, items.length])

  useEffect(() => {
    if (highlight && !animated) {
      const frame = requestAnimationFrame(() => setAnimated(true))
      return () => cancelAnimationFrame(frame)
    }
  }, [highlight, animated])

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
      className={
        pill
          ? `relative inline-flex max-w-full gap-1 overflow-x-auto rounded-lg border border-black/8 bg-black/[.02] p-0.5 dark:border-white/10 dark:bg-white/[.03] ${className ?? ""}`
          : `flex ${filling ? "relative" : "gap-1"} ${browser ? "mt-4 -mb-px" : ""} ${browser && !filling ? "overflow-x-auto" : ""} ${className ?? ""}`
      }
    >
      {sliding && highlight && (
        <span
          aria-hidden
          style={{ transform: `translateX(${highlight.left}px)`, width: highlight.width }}
          className={`absolute left-0 ${
            pill
              ? "top-0.5 bottom-0.5 rounded-md border border-black/8 bg-black/5 dark:border-white/10 dark:bg-white/10"
              : `inset-y-0 rounded-t-xl border-x border-t-2 ${FILL_SELECTED}`
          } ${
            animated ? "transition-[transform,width] duration-[250ms] ease-[cubic-bezier(0.45,0,0.2,1)] motion-reduce:transition-none" : ""
          }`}
        />
      )}
      {items.map((item, index) => {
        const selected = item.value === value
        const Icon = item.icon
        return (
          // The underline sits on this wrapper so it spans the action too; `group` reveals the
          // action on hover or focus. `presentation` keeps the tabs the tablist's only children.
          <div
            key={item.value}
            ref={(element) => {
              wrappersRef.current[index] = element
            }}
            role="presentation"
            className={
              pill
                ? "relative flex shrink-0 items-center"
                : browser
                ? `group flex h-10 items-center rounded-t-xl border-x border-t-2 transition-colors duration-150 ${filling ? "relative min-w-0 flex-auto" : "shrink-0"} ${item.action ? "pr-2" : ""} ${
                    filling
                      ? selected ? "border-transparent" : FILL_UNSELECTED
                      : selected
                        ? "border-x-black/8 border-t-black bg-zinc-50 dark:border-x-white/[.145] dark:border-t-white dark:bg-black"
                        : "border-transparent hover:bg-black/5 dark:hover:bg-white/5"
                  }`
                : `group flex items-center border-b-2 ${item.action ? "pr-1" : ""} ${
                    selected
                      ? "border-black dark:border-zinc-50"
                      : "border-transparent"
                  }`
            }
          >
            <button
              ref={(element) => {
                tabsRef.current[index] = element
              }}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={controls}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(item.value)}
              className={
                pill
                  ? `flex h-[26px] cursor-pointer items-center select-none gap-1.5 rounded-md px-2.5 text-sm whitespace-nowrap transition-colors duration-[250ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:focus-visible:outline-zinc-50 ${
                      selected
                        ? "font-semibold text-black dark:text-zinc-50"
                        : "text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
                    }`
                  : browser
                  ? `flex h-full cursor-pointer items-center select-none gap-2 rounded-t-xl text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black dark:focus-visible:outline-zinc-50 ${
                      filling ? "w-full min-w-0 justify-center px-1.5 transition-colors duration-[250ms]" : `pl-3.5 ${item.action ? "pr-1.5" : "pr-3.5"}`
                    } ${
                      selected
                        ? "font-medium text-black dark:text-zinc-50"
                        : "text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
                    }`
                  : `flex cursor-pointer items-center gap-2 px-3 select-none ${item.action ? "pr-1" : ""} ${SIZE_CLASSES[size]} text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black dark:focus-visible:outline-zinc-50 ${
                      selected
                        ? "font-medium text-black dark:text-zinc-50"
                        : "text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
                    }`
              }
            >
              {Icon &&
                (pill ? (
                  <Icon aria-hidden="true" className="size-3.5 shrink-0" />
                ) : (
                  <Icon size={browser ? 16 : 15} className="shrink-0" aria-hidden="true" />
                ))}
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
            {item.action}
          </div>
        )
      })}
    </div>
  )
}
