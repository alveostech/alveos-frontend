import { useRouter } from "next/navigation"
import { CalendarClock, Inbox, Mail, TriangleAlert, type LucideIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { AttentionSection as AttentionList } from "@/app/_components/attention-section/AttentionSection"
import type { DepartmentAttentionItem } from "@/app/_lib/issues/use-department-overview"
import { shortName } from "./short-name"

// Red for a breach and overdue work, then less urgent.
const KIND_ICONS: Record<DepartmentAttentionItem["kind"], { icon: LucideIcon, color: string }> = {
  slaBreached: { icon: TriangleAlert, color: "text-red-600 dark:text-red-400" },
  overdue: { icon: CalendarClock, color: "text-red-600 dark:text-red-400" },
  triage: { icon: Inbox, color: "text-orange-600 dark:text-orange-400" },
  drafts: { icon: Mail, color: "text-amber-600 dark:text-amber-300" },
}

type AttentionSectionProps = {
  items: DepartmentAttentionItem[]
  /** Overdue issues beyond the ones listed. */
  more: number
  /** Where "+N more" and the drafts lead, e.g. the department's issues. */
  href: string
  /** Where the triage item leads: the department's issues waiting for triage. */
  triageHref: string
  /** ms since the epoch, for "breached 40 min ago". */
  now: number
}

/** "Needs you today": what's waiting on the department, the most urgent first. A breached or overdue issue opens it. */
export const AttentionSection = ({ items, more, href, triageHref, now }: AttentionSectionProps) => {
  const t = useTranslations("department.overview.attention")
  const format = useFormatter()
  const router = useRouter()

  const text = (item: DepartmentAttentionItem) => {
    switch (item.kind) {
      case "slaBreached": {
        const ago = format.relativeTime(new Date(item.breachedAt), { now, style: "short" })
        return {
          title: item.title,
          detail: item.assignee ? t("slaBreached", { ago, name: shortName(item.assignee) }) : t("slaBreachedUnassigned", { ago }),
          onDetails: () => router.push(`/dashboard/issues/${item.issueId}`),
        }
      }
      case "overdue":
        return {
          title: item.title,
          detail: item.assignee
            ? t("overdue", { count: item.daysLate, name: shortName(item.assignee) })
            : t("overdueUnassigned", { count: item.daysLate }),
          onDetails: () => router.push(`/dashboard/issues/${item.issueId}`),
        }
      case "triage":
        return { title: t("triage", { count: item.count }), detail: t("triageDetail"), onDetails: () => router.push(triageHref) }
      case "drafts":
        return { title: t("drafts", { count: item.count }), detail: item.detail, onDetails: () => router.push(href) }
    }
  }

  return (
    <AttentionList
      items={items.map((item) => ({
        id: item.id,
        icon: KIND_ICONS[item.kind].icon,
        iconClassName: KIND_ICONS[item.kind].color,
        ...text(item),
      }))}
      more={more}
      moreHref={href}
    />
  )
}
