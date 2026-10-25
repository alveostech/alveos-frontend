import { Inbox } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { IssueTypeBadge } from "@/app/_components/issue-fields/IssueTypeBadge"
import type { TriageIssue } from "@/app/_lib/issues/types"
import { WorkItemMeta, WorkItemRow } from "./WorkItemRow"

type TriageIssueRowProps = {
  issue: TriageIssue
  /** ms since the epoch, for "submitted … ago". */
  now: number
  /** Opens the issue to fill in what's missing, e.g. in the drawer. */
  onOpen: () => void
}

/** An issue waiting in Needs triage: who submitted it, when, and which required fields are missing. */
export const TriageIssueRow = ({ issue, now, onOpen }: TriageIssueRowProps) => {
  const t = useTranslations("workItemRow")
  const format = useFormatter()
  return (
    <WorkItemRow
      leading={<Inbox aria-hidden size={16} className="text-zinc-500 dark:text-zinc-400" />}
      title={issue.title}
      badge={<IssueTypeBadge color={issue.type.color}>{issue.type.name}</IssueTypeBadge>}
      meta={
        <>
          <WorkItemMeta>
            {t("submitted", { name: issue.requester, relative: format.relativeTime(new Date(issue.submittedAt), now) })}
          </WorkItemMeta>
          <WorkItemMeta tone="danger">
            {t("missing", { fields: format.list(issue.missingFields, { type: "conjunction" }) })}
          </WorkItemMeta>
        </>
      }
      action={
        <Button variant="secondary" size="sm" onClick={onOpen}>
          {t("complete")}
        </Button>
      }
      onOpen={onOpen}
    />
  )
}
