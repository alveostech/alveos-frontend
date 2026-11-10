import type { ReactNode } from "react"
import Link from "next/link"

type SetupSummaryCardProps = {
  title: string
  /** Where the full settings are: the whole card links there. */
  href: string
  children: ReactNode
}

/** One part of a setup at a glance (e.g. a department's statuses), linking to where it's edited. */
export const SetupSummaryCard = ({ title, href, children }: SetupSummaryCardProps) => (
  <Link
    href={href}
    data-panel
    className="flex min-w-0 flex-col gap-1.5 rounded-xl border border-black/8 bg-white p-4 transition-colors outline-none hover:border-black/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:border-white/[.145] dark:bg-black dark:hover:border-white/30 dark:focus-visible:outline-zinc-50"
  >
    <span className="text-sm font-semibold text-black dark:text-zinc-50">{title}</span>
    {children}
  </Link>
)
