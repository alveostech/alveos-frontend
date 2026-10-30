import { useTranslations } from "next-intl"
import { IssueTable, type IssueTableGroup } from "@/app/_components/issue-table/IssueTable"
import { ISSUE_STATUS_KINDS, type IssueGrouping, type KindPaging, type MultiDepartmentIssues } from "@/app/_lib/issues/types"

type MultiDepartmentListProps = {
  /** Prefixes the table's ids. */
  id: string
  data: MultiDepartmentIssues
  /** Names the table for screen readers, e.g. "X200 rollout issues". */
  label: string
  /** Ignored when the issues come from one department: they're then grouped by its statuses. */
  group: IssueGrouping
  /** Opens a row's issue, e.g. in the drawer. */
  onOpenIssue: (issueId: number) => void
  /** Off where every row would name the same project (e.g. a project's own list). */
  showProject?: boolean
  /** The issues load page by page, one listing per kind: the list stays grouped by kind, even with one department. */
  paging?: KindPaging
}

/** Issues from one or more departments as a table, grouped the same way as `MultiDepartmentBoard`. */
export const MultiDepartmentList = ({ id, data, label, group, onOpenIssue, showProject = true, paging }: MultiDepartmentListProps) => {
  const tKind = useTranslations("statusKind")
  const single = !paging && data.departments.length <= 1

  const groups: IssueTableGroup[] = single
    ? (data.departments[0]?.statuses ?? []).map((status) => ({
        id: String(status.id),
        title: status.name,
        kind: status.kind,
        issues: data.issues.filter((issue) => issue.status.id === status.id),
      }))
    : !paging && group === "department"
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
          total: paging?.[kind].total,
          end: paging?.[kind].end,
        }))

  return (
    <IssueTable
      id={id}
      label={label}
      now={data.now}
      today={data.today}
      groups={groups}
      showDepartment={!single}
      showProject={showProject}
      onOpenIssue={onOpenIssue}
    />
  )
}
