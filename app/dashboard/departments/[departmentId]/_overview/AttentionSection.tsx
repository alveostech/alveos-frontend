import Link from "next/link"
import { useRouter } from "next/navigation"
import { Inbox, Mail, TriangleAlert, type LucideIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import type { DepartmentAttentionItem } from "@/app/_lib/issues/department-overview-mock"
import { shortName } from "./short-name"

// Only the icon tells the kinds apart: red for a breach, then less urgent.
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
    <SectionCard title={t("title")}>
      {items.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => {
            const { icon: Icon, color } = KIND_ICONS[item.kind]
            const { title, detail } = text(item)
            return (
              <li
                key={item.id}
                className="flex items-center gap-3 rounded-lg border border-black/8 bg-black/[.02] px-3 py-2.5 dark:border-white/[.145] dark:bg-white/[.03]"
              >
                <Icon aria-hidden className={`size-4 shrink-0 ${color}`} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-black dark:text-zinc-50">{title}</p>
                  <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{detail}</p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label={t("detailsFor", { title })}
                  onClick={() => router.push(href)}
                  className="shrink-0"
                >
                  {t("details")}
                </Button>
              </li>
            )
          })}
        </ul>
      )}
      {more > 0 && (
        <Link
          href={href}
          // Right-aligned with the items' edge.
          className="self-end text-xs text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          {t("more", { count: more })}
        </Link>
      )}
    </SectionCard>
  )
}
