import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowRight, ChevronRight } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { IssueTypeBadge } from "@/app/_components/issue-fields/IssueTypeBadge"
import { STATUS_KIND_COLOR_CLASSES } from "@/app/_components/issue-fields/StatusKindBadge"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import type { DepartmentOverviewData } from "@/app/_lib/issues/use-department-overview"

type StatusSectionProps = {
  /** The department's issues, linked from the title row; each status narrows it with `&status=`. */
  issuesHref: string
  statuses: DepartmentOverviewData["statuses"]
  types: DepartmentOverviewData["types"]
  /** More blocks at the bottom of the card, e.g. recurring problems. */
  children?: ReactNode
}

/** The department's issues per status, then per type, then any extra blocks. */
export const StatusSection = ({ issuesHref, statuses, types, children }: StatusSectionProps) => {
  const t = useTranslations("department.overview.status")
  const format = useFormatter()

  return (
    <SectionCard
      title={t("title")}
      action={
        <Link href={issuesHref} className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:underline dark:text-accent-fg">
          {t("viewAll")}
          <ArrowRight aria-hidden className="size-3.5 shrink-0" />
        </Link>
      }
    >
      <ul className="flex flex-col gap-2">
        {statuses.map(({ status, count }) => (
          <li key={status.id}>
            <Link
              href={`${issuesHref}&status=${status.id}`}
              className="flex items-center gap-2.5 rounded-lg border border-black/8 bg-black/[.02] px-3 py-2.5 text-sm transition-colors duration-150 hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:border-white/[.145] dark:bg-white/[.03] dark:hover:bg-white/10 dark:focus-visible:outline-zinc-50"
            >
              <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${STATUS_KIND_COLOR_CLASSES[status.kind]}`} />
              <span className="min-w-0 flex-1 truncate text-black dark:text-zinc-50">{status.name}</span>
              <span className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                {format.number(count)}
              </span>
              <ChevronRight aria-hidden className="size-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" />
            </Link>
          </li>
        ))}
      </ul>

      <h3 className="mt-1 border-t border-black/8 pt-4 text-sm font-semibold text-black dark:border-white/[.145] dark:text-zinc-50">{t("byType")}</h3>
      {types.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("noTypes")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {types.map(({ type, count }) => (
            <li
              key={type.id}
              className="flex items-center gap-2 rounded-lg border border-black/8 bg-black/[.02] px-3 py-2.5 dark:border-white/[.145] dark:bg-white/[.03]"
            >
              <span className="min-w-0 flex-1">
                <IssueTypeBadge color={type.color}>{type.name}</IssueTypeBadge>
              </span>
              <span className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">{format.number(count)}</span>
            </li>
          ))}
        </ul>
      )}
      {children}
    </SectionCard>
  )
}
