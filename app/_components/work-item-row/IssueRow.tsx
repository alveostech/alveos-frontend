import type { ReactNode } from "react"
import { useTranslations } from "next-intl"
import { IssueTypeBadge } from "@/app/_components/issue-fields/IssueTypeBadge"
import { PriorityBar } from "@/app/_components/issue-fields/PriorityBar"
import type { Issue } from "@/app/_lib/issues/types"
import { WorkItemMeta, WorkItemRow } from "./WorkItemRow"

type IssueRowProps = {
  issue: Issue
  /** Extra `WorkItemMeta` that depends on where the row is shown, e.g. its due date. */
  extraMeta?: ReactNode
  /** Opens the issue, e.g. in the drawer. */
  onOpen?: () => void
}

/** An issue in a work list: priority, title, type, department and status, project or sharing. */
export const IssueRow = ({ issue, extraMeta, onOpen }: IssueRowProps) => {
  const t = useTranslations("workItemRow")
  return (
    <WorkItemRow
      leading={<PriorityBar priority={issue.priority} />}
      title={issue.title}
      onOpen={onOpen}
      badge={<IssueTypeBadge color={issue.type.color}>{issue.type.name}</IssueTypeBadge>}
      meta={
        <>
          <WorkItemMeta>
            {t("departmentStatus", { department: issue.department.name, status: issue.status.name })}
          </WorkItemMeta>
          {issue.project && <WorkItemMeta>{issue.project.name}</WorkItemMeta>}
          {issue.sharedWithMe && <WorkItemMeta>{t("sharedWithYou")}</WorkItemMeta>}
          {extraMeta}
        </>
      }
    />
  )
}
