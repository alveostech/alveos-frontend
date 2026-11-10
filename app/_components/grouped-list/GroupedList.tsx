import type { ReactNode } from "react"
import { useFormatter, useTranslations } from "next-intl"

type GroupedListTone = "default" | "danger"

export type GroupedListGroup = {
  id: string
  title: string
  /** `danger` colours the group's header, e.g. for overdue work. */
  tone?: GroupedListTone
  rows: { id: string, content: ReactNode }[]
}

const TITLE_TONE_CLASSES: Record<GroupedListTone, string> = {
  default: "text-black dark:text-zinc-50",
  danger: "text-red-700 dark:text-red-400",
}

type GroupedListProps = {
  /** Labels the list for screen readers, e.g. "My work". */
  label: string
  groups: GroupedListGroup[]
  /** Shown when every group is empty. */
  emptyMessage?: string
}

/**
 * Rows split into titled groups inside one bordered box; each header shows
 * its row count. Empty groups are left out.
 */
export const GroupedList = ({ label, groups, emptyMessage }: GroupedListProps) => {
  const t = useTranslations("groupedList")
  const format = useFormatter()
  const visibleGroups = groups.filter((group) => group.rows.length > 0)

  if (visibleGroups.length === 0) {
    return (
      <p className="rounded-lg border border-black/8 px-4 py-8 text-center text-sm text-zinc-500 dark:border-white/[.145] dark:text-zinc-400">
        {emptyMessage ?? t("empty")}
      </p>
    )
  }

  return (
    <div
      role="region"
      aria-label={label}
      data-panel
      className="overflow-x-auto rounded-lg border border-black/8 bg-white dark:border-white/[.145] dark:bg-black"
    >
      {visibleGroups.map((group) => {
        const titleId = `grouped-list-${group.id}`
        return (
          // The box's own border closes the last group.
          <section key={group.id} aria-labelledby={titleId} className="[&:last-child>ul]:border-b-0">
            <h3
              id={titleId}
              className={`flex items-center gap-2 border-b border-black/8 bg-zinc-50 px-3 py-2 text-xs font-semibold dark:border-white/[.145] dark:bg-white/[.03] ${
                TITLE_TONE_CLASSES[group.tone ?? "default"]
              }`}
            >
              {group.title}
              <span className="font-mono font-normal text-zinc-500 dark:text-zinc-400">
                {format.number(group.rows.length)}
              </span>
            </h3>
            <ul className="divide-y divide-black/8 border-b border-black/8 dark:divide-white/[.145] dark:border-white/[.145]">
              {group.rows.map((row) => (
                <li key={row.id}>{row.content}</li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
