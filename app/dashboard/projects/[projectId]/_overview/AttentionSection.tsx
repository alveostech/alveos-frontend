import { AtSign, CalendarX, ListTodo, UserPlus, type LucideIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { AttentionSection as AttentionList } from "@/app/_components/attention-section/AttentionSection"
import { fromDateKey } from "@/app/_lib/issues/my-work"
import type { ProjectAttentionItem } from "@/app/_lib/issues/types"

const DAY = 24 * 60 * 60 * 1000

// Red for late work, then less urgent.
const KIND_ICONS: Record<ProjectAttentionItem["kind"], { icon: LucideIcon, color: string }> = {
  overdue: { icon: CalendarX, color: "text-red-600 dark:text-red-400" },
  mention: { icon: AtSign, color: "text-orange-700 dark:text-orange-400" },
  assigned: { icon: UserPlus, color: "text-amber-700 dark:text-amber-300" },
  checklist: { icon: ListTodo, color: "text-zinc-500 dark:text-zinc-400" },
}

type AttentionSectionProps = {
  items: ProjectAttentionItem[]
  /** Items beyond the ones listed. */
  more: number
  /** Where "+N more" leads, e.g. the project's issues. */
  moreHref: string
  now: number
  /** YYYY-MM-DD key of the current day. */
  today: string
  /** Opens an item's issue, e.g. in the drawer. */
  onOpenIssue: (issueId: number) => void
}

/** "Needs you today": what in the project is waiting on the current user, the most urgent first. */
export const AttentionSection = ({ items, more, moreHref, now, today, onOpenIssue }: AttentionSectionProps) => {
  const t = useTranslations("project.attention")
  const format = useFormatter()

  const ago = (at: string) => format.relativeTime(new Date(at), { now, style: "short" })

  const text = (item: ProjectAttentionItem) => {
    switch (item.kind) {
      case "overdue":
        return {
          title: item.title,
          detail: t("overdue", {
            count: Math.round((fromDateKey(today).getTime() - fromDateKey(item.due).getTime()) / DAY),
            department: item.department.name,
          }),
        }
      case "mention":
        return { title: item.title, detail: t("mention", { name: item.actor, ago: ago(item.at) }) }
      case "assigned":
        return { title: item.title, detail: t("assigned", { name: item.actor, ago: ago(item.at) }) }
      case "checklist":
        return { title: item.text, detail: t("checklist", { department: item.department.name }) }
    }
  }

  return (
    <AttentionList
      items={items.map((item) => ({
        id: item.id,
        icon: KIND_ICONS[item.kind].icon,
        iconClassName: KIND_ICONS[item.kind].color,
        ...text(item),
        onDetails: () => onOpenIssue(item.issueId),
      }))}
      more={more}
      moreHref={moreHref}
    />
  )
}
