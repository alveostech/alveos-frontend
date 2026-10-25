import { useFormatter, useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import type { InboxItem } from "@/app/_lib/issues/types"

type InboxListProps = {
  /** Labels the list for screen readers, e.g. "Mentions and shared". */
  label: string
  items: InboxItem[]
  selectedId: number | null
  /** Ids read on top of the items' own `read`, e.g. opened in this session. */
  readIds: ReadonlySet<number>
  onSelect: (item: InboxItem) => void
  /** ms since the epoch, for "… ago". */
  now: number
  emptyMessage?: string
}

/**
 * Mentions of the user and issues shared with them, one row each: who, when,
 * the issue, and what was said. Unread rows carry a dot; the selected one is
 * highlighted, e.g. while it shows in a split view.
 */
export const InboxList = ({ label, items, selectedId, readIds, onSelect, now, emptyMessage }: InboxListProps) => {
  const t = useTranslations("inboxList")
  const format = useFormatter()

  if (items.length === 0) {
    return <p className="px-4 py-6 text-sm text-zinc-500 dark:text-zinc-400">{emptyMessage ?? t("empty")}</p>
  }

  return (
    <ul aria-label={label} className="flex flex-col divide-y divide-black/5 dark:divide-white/10">
      {items.map((item) => {
        const unread = !item.read && !readIds.has(item.id)
        const selected = item.id === selectedId
        return (
          <li key={item.id}>
            <button
              type="button"
              aria-current={selected || undefined}
              onClick={() => onSelect(item)}
              className="flex w-full cursor-pointer gap-3 px-4 py-3 text-left text-sm hover:bg-black/[.03] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black aria-current:bg-blue-50 dark:hover:bg-white/[.04] dark:focus-visible:outline-zinc-50 dark:aria-current:bg-blue-500/10"
            >
              <Avatar name={item.actor} size="md" decorative />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-baseline gap-2">
                  <span className="min-w-0 flex-1 truncate text-zinc-600 dark:text-zinc-300">
                    {t.rich(item.kind === "mention" ? "mentioned" : "shared", {
                      actor: item.actor,
                      b: (chunks) => <b className="font-semibold text-black dark:text-zinc-50">{chunks}</b>,
                    })}
                  </span>
                  <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
                    {format.relativeTime(new Date(item.at), now)}
                  </span>
                </span>
                <span className={`truncate text-black dark:text-zinc-50 ${unread ? "font-semibold" : ""}`}>{item.issue.title}</span>
                <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                  {item.kind === "mention" ? item.excerpt : item.issue.department.name}
                </span>
              </span>
              {unread && (
                <span role="img" aria-label={t("unread")} className="mt-1.5 size-2 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400" />
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
