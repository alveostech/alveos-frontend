"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useFormatter } from "next-intl"

export type SettingsNavItem = {
  label: string
  href: string
  /** Not available yet: shown, but not a link. */
  disabled?: boolean
  /** How many things the section holds, on the right (e.g. members). */
  count?: number
}

type SettingsNavProps = {
  /** Names the navigation for screen readers. */
  label: string
  items: SettingsNavItem[]
  /** A short note under the sections, e.g. who can see them. */
  note?: ReactNode
}

/** The vertical list of sections beside a settings page; the current section is highlighted. */
export const SettingsNav = ({ label, items, note }: SettingsNavProps) => {
  const pathname = usePathname()
  const format = useFormatter()

  return (
    <nav aria-label={label} className="flex w-full shrink-0 flex-col gap-0.5 sm:w-48">
      {items.map((item) => {
        if (item.disabled) {
          return (
            <span
              key={item.href}
              aria-disabled="true"
              className="flex h-8 cursor-not-allowed items-center rounded-md px-2.5 text-sm text-zinc-500 dark:text-zinc-600"
            >
              {item.label}
            </span>
          )
        }

        const active = pathname === item.href
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex h-8 items-center rounded-md px-2.5 text-sm transition-colors ${
              active
                ? "bg-black/5 font-medium text-black dark:bg-white/10 dark:text-zinc-50"
                : "text-zinc-600 hover:bg-black/4 hover:text-black dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-50"
            }`}
          >
            {item.label}
            {item.count !== undefined && (
              <span className="ml-auto font-mono text-xs font-normal text-zinc-500 tabular-nums dark:text-zinc-400">
                {format.number(item.count)}
              </span>
            )}
          </Link>
        )
      })}
      {note && <p className="px-2.5 pt-3 text-xs text-zinc-500 dark:text-zinc-400">{note}</p>}
    </nav>
  )
}
