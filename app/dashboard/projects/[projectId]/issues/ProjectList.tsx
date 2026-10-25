import { useTranslations } from "next-intl"
import { IssueTable, type IssueTableGroup } from "@/app/_components/issue-table/IssueTable"
import type { ProjectIssueGroup } from "@/app/_hooks/use-project-issues-query-state"
import { ISSUE_STATUS_KINDS } from "@/app/_lib/issues/types"
import type { ProjectIssuesData } from "@/app/_lib/issues/use-project-issues"

type ProjectListProps = {
  data: ProjectIssuesData
  projectName: string
  /** Ignored for a single-department project, grouped by that department's statuses. */
  group: ProjectIssueGroup
  /** Opens a row's issue, e.g. in the drawer. */
  onOpenIssue: (issueId: number) => void
}

/** A project's issues as a table, grouped the same way as its board. */
export const ProjectList = ({ data, projectName, group, onOpenIssue }: ProjectListProps) => {
  const t = useTranslations("project.issues")
  const tKind = useTranslations("statusKind")
  const single = data.departments.length <= 1

  const groups: IssueTableGroup[] = single
    ? (data.departments[0]?.statuses ?? []).map((status) => ({
        id: String(status.id),
        title: status.name,
        kind: status.kind,
        issues: data.issues.filter((issue) => issue.status.id === status.id),
      }))
    : group === "department"
      ? data.departments.map(({ department }) => ({
          id: String(department.id),
          title: department.name,
          issues: data.issues.filter((issue) => issue.department.id === department.id),
        }))
      : ISSUE_STATUS_KINDS.map((kind) => ({
          id: kind,
          title: tKind(kind),
          kind,
          issues: data.issues.filter((issue) => issue.status.kind === kind),
        }))

  return (
    <IssueTable
      id="project-issues-table"
      label={t("listLabel", { project: projectName })}
      now={data.now}
      today={data.today}
      groups={groups}
      showDepartment={!single}
      showProject={false}
      onOpenIssue={onOpenIssue}
    />
  )
}
