"use client"

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Shield, type LucideIcon } from "lucide-react"
import { useFormatter } from "next-intl"

type PageTabCountTone = "default" | "warning"

export type PageTabItem = {
  href: string
  label: string
  count?: number
  /** `warning` draws the count as an orange badge, for a tab that needs attention (e.g. triage). */
  countTone?: PageTabCountTone
  /**
   * A small pill raised after the label, e.g. "Admin" on a tab only admins can use.
   * The pill variant shows a blue shield instead, with the text as its tooltip and accessible name.
   */
  badge?: string
  /** Before the label; pill and browser variants only. */
  icon?: LucideIcon
  /** Active only on `href` itself — for a tab whose href is the parent of the others (e.g. an overview). */
  exact?: boolean
  /** Overrides the path match, for tabs told apart by more than their path (e.g. a saved view's query). Underline and browser variants only. */
  active?: boolean
  /** A small control after the label, inside the tab's underline but outside its link — e.g. a `PinButton`. */
  action?: ReactNode
}

const COUNT_CLASSES: Record<PageTabCountTone, string> = {
  default: "font-mono text-xs font-normal text-zinc-500 dark:text-zinc-400",
  warning:
    "rounded-full bg-orange-50 px-1.5 text-[11px] font-medium text-orange-800 tabular-nums dark:bg-orange-500/15 dark:text-orange-300",
}

type PageTabsVariant = "underline" | "pill" | "browser"

type PageTabsProps = {
  items: PageTabItem[]
  /** Labels the nav for screen readers, e.g. "Issue views". */
  label: string
  /** Controls on the right of the tabs, e.g. a tab's layout switch. Underline variant only. */
  trailing?: ReactNode
  /**
   * `underline` sits under the title (`DashboardPage`'s `headerBottom`); `pill` is an outlined track
   * with the active tab filled in, h-8 tall to fit next to the title (`titleAside`); `browser` also
   * sits in `headerBottom`, its active tab a raised card that opens onto the content below.
   */
  variant?: PageTabsVariant
  className?: string
}

/**
 * Route-based tabs for a page header: each tab is a link, active when the
 * current path is its href or below it.
 */
export const PageTabs = ({ items, label, trailing, variant = "underline", className }: PageTabsProps) => {
  const pathname = usePathname()
  const format = useFormatter()

  if (variant === "pill") {
    return <PillTabs items={items} label={label} className={className} />
  }

  if (variant === "browser") {
    return <BrowserTabs items={items} label={label} className={className} />
  }

  const nav = (
    <nav aria-label={label} className={`flex gap-1 overflow-x-auto ${trailing ? "min-w-0" : `mt-4 -mb-px ${className ?? ""}`}`}>
      {items.map((item) => {
        const active = item.active ?? (pathname === item.href || (!item.exact && pathname.startsWith(`${item.href}/`)))
        return (
          // `group` reveals the action on hover or focus, e.g. an unpinned PinButton.
          <div
            key={item.href}
            className={`group flex shrink-0 items-center border-b-2 ${item.action ? "pr-1" : ""} ${
              active ? "border-black dark:border-white" : "border-transparent"
            }`}
          >
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2 px-3 py-2 text-sm ${item.action ? "pr-1" : ""} ${
                active
                  ? "font-medium text-black dark:text-zinc-50"
                  : "text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
              }`}
            >
              {item.label}
              {/* Raised next to the label like an exponent, as on the department's tabs. */}
              {item.badge && (
                <span className="-ml-1 -translate-y-1.5 self-start rounded-full bg-blue-50 px-1.5 text-[10px] leading-4 font-medium text-blue-800 dark:bg-blue-500/15 dark:text-blue-300">
                  {item.badge}
                </span>
              )}
              {item.count !== undefined && (
                <span className={COUNT_CLASSES[item.countTone ?? "default"]}>{format.number(item.count)}</span>
              )}
            </Link>
            {item.action}
          </div>
        )
      })}
    </nav>
  )

  if (!trailing) {
    return nav
  }

  return (
    <div className={`mt-4 -mb-px flex items-center gap-4 ${className ?? ""}`}>
      {nav}
      <div className="ml-auto flex shrink-0 items-center gap-2 pb-1">{trailing}</div>
    </div>
  )
}

/**
 * The browser variant: tabs like a browser's, touching. The active one is a raised card with the
 * sidebar's gradient, drawn by one highlight that slides to the next tab, since the layout (and this
 * nav) stays mounted while its tabs change. Instant under reduced motion.
 */
const BrowserTabs = ({ items, label, className }: Pick<PageTabsProps, "items" | "label" | "className">) => {
  const pathname = usePathname()
  const format = useFormatter()
  const tabs = useRef<(HTMLDivElement | null)[]>([])
  const [highlight, setHighlight] = useState<Highlight | null>(null)
  // Off for the first placement, so the highlight appears in place instead of sliding in from the left.
  const [animated, setAnimated] = useState(false)
  const activeIndex = items.findIndex(
    (item) => item.active ?? (pathname === item.href || (!item.exact && pathname.startsWith(`${item.href}/`))),
  )

  useLayoutEffect(() => {
    const place = () => {
      const tab = tabs.current[activeIndex]
      setHighlight(tab ? { left: tab.offsetLeft, width: tab.offsetWidth } : null)
    }
    place()
    window.addEventListener("resize", place)
    return () => window.removeEventListener("resize", place)
  }, [activeIndex, items])

  useEffect(() => {
    if (highlight && !animated) {
      const frame = requestAnimationFrame(() => setAnimated(true))
      return () => cancelAnimationFrame(frame)
    }
  }, [highlight, animated])

  return (
    <nav aria-label={label} className={`relative mt-4 -mb-px flex overflow-x-auto ${className ?? ""}`}>
      {highlight && (
        <span
          aria-hidden
          data-tab-highlight
          style={{ transform: `translateX(${highlight.left}px)`, width: highlight.width }}
          className={`absolute inset-y-0 left-0 rounded-t-xl border-x border-t-2 border-x-black/8 border-t-black bg-zinc-50 dark:border-x-white/12 dark:border-t-white dark:bg-[linear-gradient(180deg,#313136,#18181b)] ${
            animated
              ? "transition-[transform,width] duration-[250ms] ease-[cubic-bezier(0.45,0,0.2,1)] motion-reduce:transition-none"
              : ""
          }`}
        />
      )}
      {items.map((item, index) => {
        const active = index === activeIndex
        const Icon = item.icon
        return (
          // `group` reveals the action on hover or focus, e.g. an unpinned PinButton.
          <div
            key={item.href}
            ref={(element) => {
              tabs.current[index] = element
            }}
            className={`group relative flex h-10 shrink-0 items-center rounded-t-xl border-x border-t-2 border-transparent transition-colors duration-150 ${item.action ? "pr-2" : ""} ${
              active ? "" : "hover:bg-black/5 dark:hover:bg-white/5"
            }`}
          >
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex h-full items-center gap-2 rounded-t-xl pl-3.5 text-sm whitespace-nowrap transition-colors duration-[250ms] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black dark:focus-visible:outline-zinc-50 ${item.action ? "pr-1.5" : "pr-3.5"} ${
                active
                  ? "font-medium text-black dark:text-zinc-50"
                  : "text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
              }`}
            >
              {Icon && <Icon aria-hidden className="size-4 shrink-0" />}
              {item.label}
              {item.count !== undefined && (
                <span className={COUNT_CLASSES[item.countTone ?? "default"]}>{format.number(item.count)}</span>
              )}
            </Link>
            {item.action}
          </div>
        )
      })}
    </nav>
  )
}

type Highlight = { left: number, width: number }

/**
 * The pill variant: one highlight behind the active tab that slides to the next one, since the
 * layout (and this nav) stays mounted while its tabs change. Instant under reduced motion.
 */
const PillTabs = ({ items, label, className }: Pick<PageTabsProps, "items" | "label" | "className">) => {
  const pathname = usePathname()
  const format = useFormatter()
  const links = useRef<(HTMLAnchorElement | null)[]>([])
  const [highlight, setHighlight] = useState<Highlight | null>(null)
  // Off for the first placement, so the highlight appears in place instead of sliding in from the left.
  const [animated, setAnimated] = useState(false)
  const activeIndex = items.findIndex(
    (item) => pathname === item.href || (!item.exact && pathname.startsWith(`${item.href}/`)),
  )

  useLayoutEffect(() => {
    const place = () => {
      const link = links.current[activeIndex]
      setHighlight(link ? { left: link.offsetLeft, width: link.offsetWidth } : null)
    }
    place()
    window.addEventListener("resize", place)
    return () => window.removeEventListener("resize", place)
  }, [activeIndex, items])

  useEffect(() => {
    if (highlight && !animated) {
      const frame = requestAnimationFrame(() => setAnimated(true))
      return () => cancelAnimationFrame(frame)
    }
  }, [highlight, animated])

  return (
    <nav
      aria-label={label}
      className={`relative inline-flex max-w-full gap-1 overflow-x-auto rounded-lg border border-black/8 bg-black/[.02] p-0.5 dark:border-white/10 dark:bg-white/[.03] ${className ?? ""}`}
    >
      {highlight && (
        <span
          aria-hidden
          style={{ transform: `translateX(${highlight.left}px)`, width: highlight.width }}
          className={`absolute top-0.5 bottom-0.5 left-0 rounded-md border border-black/8 bg-black/5 dark:border-white/10 dark:bg-white/10 ${
            animated
              ? "transition-[transform,width] duration-[250ms] ease-[cubic-bezier(0.45,0,0.2,1)] motion-reduce:transition-none"
              : ""
          }`}
        />
      )}
      {items.map((item, index) => {
        const active = index === activeIndex
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            ref={(element) => {
              links.current[index] = element
            }}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`relative flex h-[26px] shrink-0 items-center gap-1.5 rounded-md px-2.5 text-sm whitespace-nowrap transition-colors duration-[250ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:focus-visible:outline-zinc-50 ${
              active
                ? "font-semibold text-black dark:text-zinc-50"
                : "text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
            }`}
          >
            {Icon && <Icon aria-hidden className="size-3.5 shrink-0" />}
            {item.label}
            {item.count !== undefined && (
              <span className="rounded-md bg-black/5 px-1.5 text-xs leading-[18px] font-normal tabular-nums dark:bg-white/10">
                {format.number(item.count)}
              </span>
            )}
            {item.badge && (
              <span title={item.badge} className="text-blue-600 dark:text-blue-400">
                <Shield aria-hidden className="size-3.5" />
                <span className="sr-only">{item.badge}</span>
              </span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}
