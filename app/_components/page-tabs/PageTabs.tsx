"use client"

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
  className?: string
}

/**
 * Route-based tabs for a page header (`DashboardPage`'s `headerBottom`): each
 * tab is a link, active when the current path is its href or below it.
 */
export const PageTabs = ({ items, label, className }: PageTabsProps) => {
  const pathname = usePathname()
  const format = useFormatter()

  return (
    <nav aria-label={label} className={`mt-4 -mb-px flex gap-1 overflow-x-auto ${className ?? ""}`}>
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-2 text-sm ${
              active
                ? "border-black font-medium text-black dark:border-white dark:text-zinc-50"
                : "border-transparent text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
            }`}
          >
            {item.label}
            {item.count !== undefined && (
              <span className={COUNT_CLASSES[item.countTone ?? "default"]}>{format.number(item.count)}</span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}
