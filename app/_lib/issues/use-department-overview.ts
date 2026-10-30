"use client"

import { MOCK_DEPARTMENT_OVERVIEW, type DepartmentOverviewMock } from "./department-overview-mock"
import { MOCK_PROJECTS } from "./projects-mock"
import type { IssueStatus, IssueType } from "./types"
import { useDepartmentIssues } from "./use-department-issues"

export type DepartmentTeamLoad = {
  person: { id: number, name: string }
  open: number
  /** Open issues past their SLA target. */
  late: number
}

export type DepartmentOverviewData = DepartmentOverviewMock & {
  /** Issues not in a Done status. */
  open: number
  /** Open issues past their SLA target. */
  breached: number
  statuses: { status: IssueStatus, count: number }[]
  types: { type: IssueType, count: number }[]
  /** Open issues per assignee, the busiest first. */
  teamLoad: DepartmentTeamLoad[]
  /** The projects the department is in, with their issue totals; `viewer` when the user sees one without being in it. */
  projects: { id: number, name: string, issues: number, viewer: boolean }[]
  /** When the data was read, for "time ago" labels; ms since the epoch. */
  now: number
}

/**
 * A department's Overview data. The counts come from the mock issues behind the
 * board, the rest from `MOCK_DEPARTMENT_OVERVIEW`, until the API has them.
 * `null` while loading.
 */
export const useDepartmentOverview = (departmentId: number): DepartmentOverviewData | null => {
  const { data } = useDepartmentIssues(departmentId)

  if (!data) {
    return null
  }

  const openIssues = data.issues.filter((issue) => issue.status.kind !== "DONE")
  const isLate = (issue: (typeof openIssues)[number]) =>
    issue.sla !== null && !issue.sla.paused && new Date(issue.sla.dueAt).getTime() < data.now

  const types = new Map<number, { type: IssueType, count: number }>()
  for (const issue of data.issues) {
    const entry = types.get(issue.type.id) ?? { type: issue.type, count: 0 }
    entry.count += 1
    types.set(issue.type.id, entry)
  }

  const load = new Map<number, DepartmentTeamLoad>()
  for (const issue of openIssues) {
    if (!issue.assignee) {
      continue
    }
    const entry = load.get(issue.assignee.id) ?? { person: issue.assignee, open: 0, late: 0 }
    entry.open += 1
    entry.late += isLate(issue) ? 1 : 0
    load.set(issue.assignee.id, entry)
  }

  return {
    ...MOCK_DEPARTMENT_OVERVIEW,
    now: data.now,
    open: openIssues.length,
    breached: openIssues.filter(isLate).length,
    statuses: data.statuses.map((status) => ({
      status,
      count: data.issues.filter((issue) => issue.status.id === status.id).length,
    })),
    types: [...types.values()].sort((a, b) => b.count - a.count),
    teamLoad: [...load.values()].sort((a, b) => b.open - a.open),
    projects: MOCK_PROJECTS
      .filter((project) => project.departments.some(({ id }) => id === departmentId))
      .map((project) => ({
        id: project.id,
        name: project.name,
        issues: project.issueCounts.OPEN + project.issueCounts.WAITING + project.issueCounts.DONE,
        viewer: project.myRole === null,
      })),
  }
}
