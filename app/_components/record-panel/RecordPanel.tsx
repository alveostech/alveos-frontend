"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { ExternalLink, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"

export type RecordIconTone = "accent" | "danger" | "warning" | "success" | "neutral"

const ICON_TONE_CLASSES: Record<RecordIconTone, string> = {
  accent:
    "border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-400",
  danger:
    "border-red-300 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400",
  warning:
    "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-400",
  success:
    "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-400",
  neutral:
    "border-black/8 bg-black/[.03] text-zinc-600 dark:border-white/[.145] dark:bg-white/[.04] dark:text-zinc-400",
}

/** Tinted glyph for a record row, to pass as a `RecordItem` icon. */
export const RecordIcon = ({
  icon: Icon,
  tone = "neutral",
  label,
}: {
  icon: LucideIcon
  tone?: RecordIconTone
  /** Names the glyph for screen readers, e.g. "Urgent". */
  label?: string
}) => {
  return (
    <span
      aria-label={label}
      className={`grid size-6 place-items-center rounded-md border ${ICON_TONE_CLASSES[tone]}`}
    >
      <Icon className="size-3.5" />
    </span>
  )
}

export type RecordItem = {
  id: string
  label: string
  href: string
  /**
   * Shown in front of the label — a node, not a component, so a server page can
   * pass it across to this client component.
   */
  icon?: ReactNode
  /** Secondary line under the label, e.g. "#48213 · Velca Group". */
  context?: ReactNode
  /** Right-aligned hint, e.g. "4 min ago" or an SLA indicator. */
  meta?: ReactNode
  /** Leaves the app: opens in a new tab and gets the external-link glyph. */
  external?: boolean
}

type RecordPanelProps = {
  title: string
  items: RecordItem[]
  /** Rows shown before "Show more"; the rest stay hidden until expanded. */
  maxVisible?: number
  /** Rendered on the right of the header — e.g. a "See all" button. */
  action?: ReactNode
  /** Rendered under the header — e.g. `FilterTabs` filtering the list. */
  tabs?: ReactNode
  /**
   * id of the list wrapper. Required when `tabs` holds a tablist: the list is
   * then the `tabpanel` those tabs control.
   */
  panelId?: string
  /** Two columns instead of one, for a panel that spans the full width. */
  columns?: 1 | 2
  emptyMessage?: string
  loading?: boolean
  className?: string
}

export const RecordPanel = ({
  title,
  items,
  maxVisible = 4,
  action,
  tabs,
  panelId,
  columns = 1,
  emptyMessage,
  loading = false,
  className,
}: RecordPanelProps) => {
  const t = useTranslations("recordPanel")
  const [expanded, setExpanded] = useState(false)
  // Same 1s grace period as the stat cards and the sidebar.
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  const visibleItems = expanded ? items : items.slice(0, maxVisible)
  const hiddenCount = items.length - maxVisible

  return (
    <section
      aria-label={title}
      data-panel
      className={`flex flex-col overflow-hidden rounded-lg border border-black/8 bg-white dark:border-white/[.145] dark:bg-white/[.03] ${className ?? ""}`}
    >
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2.5">
        <h2 className="text-sm font-semibold text-black dark:text-zinc-50">{title}</h2>
        {action && <div className="ml-auto flex shrink-0 items-center gap-1">{action}</div>}
      </header>

      {tabs && <div className="border-y border-black/8 px-3 dark:border-white/[.145]">{tabs}</div>}

      {loading ? (
        <div className="grid gap-2 p-3">
          {showLoadingSkeleton && <Skeleton className="h-9" count={maxVisible} />}
        </div>
      ) : items.length === 0 ? (
        <p
          id={panelId}
          role={tabs ? "tabpanel" : undefined}
          className="px-3 py-6 text-center text-sm text-zinc-500 dark:text-zinc-400"
        >
          {emptyMessage ?? t("empty")}
        </p>
      ) : (
        <ul
          id={panelId}
          role={tabs ? "tabpanel" : undefined}
          aria-label={tabs ? title : undefined}
          tabIndex={tabs ? 0 : undefined}
          className={`grid flex-1 content-start px-3 ${columns === 2 ? "sm:grid-cols-2 sm:gap-x-6" : ""}`}
        >
          {visibleItems.map((item) => (
            <li key={item.id} className="border-b border-black/8 dark:border-white/[.145]">
              <Link
                href={item.href}
                target={item.external ? "_blank" : undefined}
                rel={item.external ? "noreferrer" : undefined}
                className="group flex items-center gap-2.5 rounded px-1 py-2 transition-colors hover:bg-black/[.03] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black dark:hover:bg-white/[.06] dark:focus-visible:outline-zinc-50"
              >
                {item.icon && <span className="shrink-0">{item.icon}</span>}

                <span className="flex min-w-0 flex-col">
                  <span className="flex items-center gap-1 truncate text-sm text-blue-700 underline-offset-2 group-hover:underline dark:text-blue-400">
                    {item.label}
                    {item.external && <ExternalLink className="size-3 shrink-0" />}
                  </span>
                  {item.context && (
                    <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                      {item.context}
                    </span>
                  )}
                </span>

                {item.meta && (
                  <span className="ml-auto shrink-0 text-xs whitespace-nowrap text-zinc-500 dark:text-zinc-400">
                    {item.meta}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {hiddenCount > 0 && (
        <div className="px-3 py-2">
          <button
            type="button"
            onClick={() => setExpanded((current) => !current)}
            aria-expanded={expanded}
            aria-controls={panelId}
            className="cursor-pointer rounded px-2 py-1 text-xs font-medium text-black transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:text-zinc-50 dark:hover:bg-white/10 dark:focus-visible:outline-zinc-50"
          >
            {expanded ? t("showLess") : t("showMore", { count: hiddenCount })}
          </button>
        </div>
      )}
    </section>
  )
}
