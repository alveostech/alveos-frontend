"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

export type SettingsNavItem = {
  label: string
  href: string
  /** Not available yet: shown, but not a link. */
  disabled?: boolean
}

type SettingsNavProps = {
  /** Names the navigation for screen readers. */
  label: string
  items: SettingsNavItem[]
}

/** The vertical list of sections beside a settings page; the current section is highlighted. */
export const SettingsNav = ({ label, items }: SettingsNavProps) => {
  const pathname = usePathname()

  return (
    <nav aria-label={label} className="flex w-full shrink-0 flex-col gap-0.5 sm:w-48">
      {items.map((item) => {
        if (item.disabled) {
          return (
            <span
              key={item.href}
              aria-disabled="true"
              className="flex h-8 cursor-not-allowed items-center rounded-md px-2.5 text-sm text-zinc-400 dark:text-zinc-600"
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
          </Link>
        )
      })}
    </nav>
  )
}
