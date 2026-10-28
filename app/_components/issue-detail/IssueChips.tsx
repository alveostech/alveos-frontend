import { useTranslations } from "next-intl"
import { IssueTypeBadge } from "@/app/_components/issue-fields/IssueTypeBadge"
import { SlaLabel } from "@/app/_components/issue-fields/SlaLabel"
import { StatusKindDot } from "@/app/_components/issue-fields/StatusKindBadge"
import type { BoardIssue, IssuePriority } from "@/app/_lib/issues/types"

const PRIORITY_CHIP_CLASSES: Record<IssuePriority, string> = {
  URGENT: "bg-orange-50 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
  HIGH: "bg-yellow-50 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300",
  MEDIUM: "bg-blue-50 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  LOW: "bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-300",
}

const PILL_CLASSES = "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap"

type IssueChipsProps = {
  issue: BoardIssue
  /** ms since the epoch, for the SLA countdown. */
  now: number
  /** Adds the status after the type, e.g. on the issue's page. */
  showStatus?: boolean
}

/** The facts under an issue's title: its type, optionally its status, its priority and its SLA. */
export const IssueChips = ({ issue, now, showStatus = false }: IssueChipsProps) => {
  const tPriority = useTranslations("issuePriority")

  return (
    <>
      <IssueTypeBadge color={issue.type.color}>{issue.type.name}</IssueTypeBadge>
      {showStatus && (
        <span className={`${PILL_CLASSES} border border-black/8 text-black dark:border-white/[.145] dark:text-zinc-50`}>
          <StatusKindDot kind={issue.status.kind} />
          {issue.status.name}
        </span>
      )}
      <span className={`${PILL_CLASSES} ${PRIORITY_CHIP_CLASSES[issue.priority]}`}>
        {tPriority(`values.${issue.priority}`)}
      </span>
      {issue.sla && (
        <span className={`${PILL_CLASSES} border border-black/8 dark:border-white/[.145]`}>
          <SlaLabel sla={issue.sla} now={now} />
        </span>
      )}
    </>
  )
}
