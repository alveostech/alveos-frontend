"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import { MOCK_DEPARTMENT_OVERVIEW, type DepartmentOverviewMock } from "./department-overview-mock"
import { useIssuesVersion } from "./issue-events"
import type { IssueApiFilter } from "./issue-api-filters"
import { toDateKey } from "./my-work"
import type { IssueStatus, IssueType } from "./types"
import { useDepartmentIssues } from "./use-department-issues"
import { useDepartmentTriageCount } from "./use-needs-triage"
import { useProjects } from "./use-projects"

const NO_FILTERS: IssueApiFilter[] = []

const DAY_MS = 24 * 60 * 60 * 1000

type OverviewCounts = Awaited<ReturnType<typeof client.issues.getDepartmentOverview>>["data"]

/** A problem that came back this week: the department's issues about it, and the knowledge item that covers it, if any. */
export type DepartmentRecurringProblem = Awaited<ReturnType<typeof client.issues.listDepartmentRecurringProblems>>["data"]["items"][number]

export type DepartmentTeamLoad = {
  person: { id: number, name: string }
  open: number
  /** Open issues past their due date. */
  late: number
}

/** Something waiting on the department today, the most urgent first. */
export type DepartmentAttentionItem =
  | { id: string, kind: "slaBreached", issueId: number, title: string, assignee: string | null, breachedAt: string }
  | { id: string, kind: "overdue", issueId: number, title: string, assignee: string | null, daysLate: number }
  | { id: string, kind: "triage", count: number }
  /** Mock until sources are processed: the detail stands in for backend data. */
  | { id: string, kind: "drafts", count: number, detail: string }

export type DepartmentOverviewData = Omit<DepartmentOverviewMock, "drafts"> & {
  /** Issues not in a Done status. */
  open: number
  /** Open issues added in the last day. */
  openSinceYesterday: number
  /** Open issues past their SLA target, now. */
  breached: number
  /** Share of the week's first responses on time, 0–100; null without any decided yet. */
  firstReplyOnTime: number | null
  /** Median time to fix of the week's closed issues, on the SLA clock; null without any. */
  medianFixMinutes: number | null
  /** Change vs the week before, in minutes: negative is faster. Null without both weeks. */
  medianFixDelta: number | null
  statuses: { status: IssueStatus, count: number }[]
  types: { type: IssueType, count: number }[]
  /** Open issues per assignee, the busiest first. */
  teamLoad: DepartmentTeamLoad[]
  attention: DepartmentAttentionItem[]
  /** SLA-breached and overdue issues beyond the ones listed. */
  moreAttention: number
  /** The projects the department is in, with their issue totals; `viewer` when the user sees one without being in it. */
  projects: { id: number, name: string, issues: number, viewer: boolean }[]
  /** This week's recurring problems; empty while they load or if they can't. */
  recurring: DepartmentRecurringProblem[]
  /** When the data was read, for "time ago" labels; ms since the epoch. */
  now: number
}

/** The API's counts over the whole department; `null` while loading, `false` after an error. */
const useOverviewCounts = (departmentId: number) => {
  const [counts, setCounts] = useState<{ departmentId: number, data: OverviewCounts | false } | null>(null)
  const issuesVersion = useIssuesVersion()

  useEffect(() => {
    let cancelled = false

    void client.issues.getDepartmentOverview({ handler: { targetDepartmentId: departmentId } })
      .then(({ status, data }) => (status === 200 ? data : false as const))
      .catch(() => false as const)
      .then((data) => {
        if (!cancelled) {
          setCounts({ departmentId, data })
        }
      })

    return () => {
      cancelled = true
    }
  }, [departmentId, issuesVersion])

  return counts?.departmentId === departmentId ? counts.data : null
}

/** Whole days from `due` (YYYY-MM-DD) to `today`. */
const daysBetween = (due: string, today: string) => Math.round((Date.parse(today) - Date.parse(due)) / DAY_MS)

/** The department's recurring problems this week; empty until loaded, or if they fail to. */
const useRecurringProblems = (departmentId: number) => {
  const [problems, setProblems] = useState<{ departmentId: number, items: DepartmentRecurringProblem[] } | null>(null)
  const issuesVersion = useIssuesVersion()

  useEffect(() => {
    let cancelled = false
    void client.issues.listDepartmentRecurringProblems({ handler: { targetDepartmentId: departmentId } })
      .then(({ status, data }) => (status === 200 ? data.items : []))
      .catch(() => [])
      .then((items) => {
        if (!cancelled) {
          setProblems({ departmentId, items })
        }
      })
    return () => {
      cancelled = true
    }
  }, [departmentId, issuesVersion])

  return problems?.departmentId === departmentId ? problems.items : []
}

/**
 * A department's Overview data. Status and open counts are the board's totals; types, team load,
 * new, overdue and SLA-breached issues, first replies on time and time to fix come from
 * `getDepartmentOverview`, the triage count and recurring problems from their own routes. What
 * needs sources still comes from `MOCK_DEPARTMENT_OVERVIEW`. `null` while loading; the API's counts are left
 * empty if they fail to load.
 */
export const useDepartmentOverview = (departmentId: number): DepartmentOverviewData | null => {
  const { data, loading } = useDepartmentIssues(departmentId, NO_FILTERS)
  const counts = useOverviewCounts(departmentId)
  const triage = useDepartmentTriageCount(departmentId)
  const { projects } = useProjects("mine")
  const recurring = useRecurringProblems(departmentId)

  if (!data || loading || counts === null) {
    return null
  }

  const totalOf = (status: IssueStatus) => data.byStatus[status.id]?.total ?? 0
  const today = toDateKey(new Date(data.now))
  const { drafts, ...mock } = MOCK_DEPARTMENT_OVERVIEW

  return {
    ...mock,
    now: data.now,
    recurring,
    open: data.statuses.filter((status) => status.kind !== "DONE").reduce((sum, status) => sum + totalOf(status), 0),
    openSinceYesterday: counts ? counts.openSinceYesterday : 0,
    breached: counts ? counts.breachedCount : 0,
    firstReplyOnTime: counts ? counts.firstReplyOnTime : null,
    medianFixMinutes: counts ? counts.medianFixMinutes : null,
    medianFixDelta: counts ? counts.medianFixDelta : null,
    statuses: data.statuses.map((status) => ({ status, count: totalOf(status) })),
    types: counts ? counts.types : [],
    teamLoad: counts ? counts.teamLoad.map(({ person, open, overdue }) => ({ person, open, late: overdue })) : [],
    attention: [
      ...(counts ? counts.breached : []).map((issue) => ({
        id: `sla-${issue.id}`,
        kind: "slaBreached" as const,
        issueId: issue.id,
        title: issue.title,
        assignee: issue.assignee?.name ?? null,
        breachedAt: issue.breachedAt,
      })),
      ...(counts ? counts.overdue : []).map((issue) => ({
        id: `overdue-${issue.id}`,
        kind: "overdue" as const,
        issueId: issue.id,
        title: issue.title,
        assignee: issue.assignee?.name ?? null,
        daysLate: daysBetween(issue.due, today),
      })),
      ...(triage > 0 ? [{ id: "triage", kind: "triage" as const, count: triage }] : []),
      { id: "drafts", kind: "drafts" as const, ...drafts },
    ],
    moreAttention: counts ? Math.max(0, counts.breachedCount - counts.breached.length) + counts.moreOverdue : 0,
    projects: (projects ?? [])
      .filter((project) => project.departments.some(({ id }) => id === departmentId))
      .map((project) => ({
        id: project.id,
        name: project.name,
        issues: project.issueCounts.OPEN + project.issueCounts.WAITING + project.issueCounts.DONE,
        viewer: project.myRole === null,
      })),
  }
}
