import { useRouter } from "next/navigation"
import { Inbox, Mail, TriangleAlert, type LucideIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { AttentionSection as AttentionList } from "@/app/_components/attention-section/AttentionSection"
import type { DepartmentAttentionItem } from "@/app/_lib/issues/department-overview-mock"
import { shortName } from "./short-name"

// Red for a breach, then less urgent.
const KIND_ICONS: Record<DepartmentAttentionItem["kind"], { icon: LucideIcon, color: string }> = {
  slaBreached: { icon: TriangleAlert, color: "text-red-600 dark:text-red-400" },
  triage: { icon: Inbox, color: "text-orange-600 dark:text-orange-400" },
  drafts: { icon: Mail, color: "text-amber-600 dark:text-amber-300" },
}

type AttentionSectionProps = {
  items: DepartmentAttentionItem[]
  /** Items beyond the ones listed. */
  more: number
  /** Where "Details" and "+N more" lead, e.g. the department's issues. */
  href: string
  now: number
}

/** "Needs you today": what's waiting on the department, the most urgent first. */
export const AttentionSection = ({ items, more, href, now }: AttentionSectionProps) => {
  const t = useTranslations("department.overview.attention")
  const format = useFormatter()
  const router = useRouter()

  const text = (item: DepartmentAttentionItem) => {
    switch (item.kind) {
      case "slaBreached":
        return {
          title: item.title,
          detail: t("slaBreached", {
            ago: format.relativeTime(now - item.breachedMinutesAgo * 60 * 1000, { now, style: "short" }),
            name: shortName(item.assignee),
          }),
        }
      case "triage":
        return { title: t("triage", { count: item.count }), detail: item.detail }
      case "drafts":
        return { title: t("drafts", { count: item.count }), detail: item.detail }
    }
  }

  return (
    <AttentionList
      items={items.map((item) => ({
        id: item.id,
        icon: KIND_ICONS[item.kind].icon,
        iconClassName: KIND_ICONS[item.kind].color,
        ...text(item),
        onDetails: () => router.push(href),
      }))}
      more={more}
      moreHref={href}
    />
  )
}
