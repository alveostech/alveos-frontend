import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowRight, ChevronRight } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { STATUS_KIND_COLOR_CLASSES } from "@/app/_components/issue-fields/StatusKindBadge"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { useReachableDepartments } from "@/app/_hooks/use-my-departments"
import type { BoardIssue, IssueStatus } from "@/app/_lib/issues/types"

type ProgressSectionProps = {
  /** The project's issues, linked from the title row and narrowed by each status. */
  issuesHref: string
  /** The lead department's statuses, in board order: the project inherits them. */
  statuses: IssueStatus[]
  leadDepartmentId: number
  issues: BoardIssue[]
  /** More blocks at the bottom of the card, e.g. overdue work. */
  children?: ReactNode
}

/**
 * The project's open and waiting issues per status, as the department's "Work by status". An issue
 * from another department counts under the first lead status of its kind (Open, Waiting).
 */
export const ProgressSection = ({ issuesHref, statuses, leadDepartmentId, issues, children }: ProgressSectionProps) => {
  const t = useTranslations("project.progress")
  const tStatus = useTranslations("department.overview.status")
  const format = useFormatter()
  // The Status chip needs the lead department's statuses: someone outside it gets every project issue, with no filter they can't see.
  const leadReachable = useReachableDepartments()?.some(({ id }) => id === leadDepartmentId) ?? false
  // Done work isn't progress to follow.
  const rows = statuses.filter((status) => status.kind !== "DONE")

  const count = (status: IssueStatus) => {
    const firstOfKind = rows.find((other) => other.kind === status.kind)?.id === status.id
    return issues.filter((issue) =>
      issue.department.id === leadDepartmentId
        ? issue.status.id === status.id
        : firstOfKind && issue.status.kind === status.kind,
    ).length
  }

  return (
    <SectionCard
      title={t("title")}
      action={
        <Link href={issuesHref} className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:underline dark:text-[#f6e04a]">
          {tStatus("viewAll")}
          <ArrowRight aria-hidden className="size-3.5 shrink-0" />
        </Link>
      }
    >
      {rows.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((status) => (
            <li key={status.id}>
              <Link
                href={leadReachable ? `${issuesHref}&department=${leadDepartmentId}&status=${status.id}` : issuesHref}
                className="flex items-center gap-2.5 rounded-lg border border-black/8 bg-black/[.02] px-3 py-2.5 text-sm transition-colors duration-150 hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:border-white/[.145] dark:bg-white/[.03] dark:hover:bg-white/10 dark:focus-visible:outline-zinc-50"
              >
                <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${STATUS_KIND_COLOR_CLASSES[status.kind]}`} />
                <span className="min-w-0 flex-1 truncate text-black dark:text-zinc-50">{status.name}</span>
                <span className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">{format.number(count(status))}</span>
                <ChevronRight aria-hidden className="size-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {children}
    </SectionCard>
  )
}
