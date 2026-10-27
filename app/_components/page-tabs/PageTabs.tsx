"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useFormatter } from "next-intl"

type PageTabCountTone = "default" | "warning"

export type PageTabItem = {
  href: string
  label: string
  count?: number
  /** `warning` draws the count as an orange badge, for a tab that needs attention (e.g. triage). */
  countTone?: PageTabCountTone
  /** A small outlined tag after the label, e.g. "Admin" on a tab only admins can use. */
  badge?: string
  /** Active only on `href` itself — for a tab whose href is the parent of the others (e.g. an overview). */
  exact?: boolean
  /** A small control after the label, inside the tab's underline but outside its link — e.g. a `PinButton`. */
  action?: ReactNode
}

const COUNT_CLASSES: Record<PageTabCountTone, string> = {
  default: "font-mono text-xs font-normal text-zinc-500 dark:text-zinc-400",
  warning:
    "rounded-full bg-orange-50 px-1.5 text-[11px] font-medium text-orange-800 tabular-nums dark:bg-orange-500/15 dark:text-orange-300",
}

type PageTabsProps = {
  items: PageTabItem[]
  /** Labels the nav for screen readers, e.g. "Issue views". */
  label: string
  /** Controls on the right of the tabs, e.g. a tab's layout switch. */
  trailing?: ReactNode
  className?: string
}

/**
 * Route-based tabs for a page header (`DashboardPage`'s `headerBottom`): each
 * tab is a link, active when the current path is its href or below it.
 */
export const PageTabs = ({ items, label, trailing, className }: PageTabsProps) => {
  const pathname = usePathname()
  const format = useFormatter()

  const nav = (
    <nav aria-label={label} className={`flex gap-1 overflow-x-auto ${trailing ? "min-w-0" : `mt-4 -mb-px ${className ?? ""}`}`}>
      {items.map((item) => {
        const active = pathname === item.href || (!item.exact && pathname.startsWith(`${item.href}/`))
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
              {item.count !== undefined && (
                <span className={COUNT_CLASSES[item.countTone ?? "default"]}>{format.number(item.count)}</span>
              )}
              {item.badge && (
                <span className="rounded border border-black/10 px-1.5 text-[10.5px] font-normal text-zinc-500 dark:border-white/15 dark:text-zinc-400">
                  {item.badge}
                </span>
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
