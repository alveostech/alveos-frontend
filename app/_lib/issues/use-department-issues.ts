"use client"

import { useEffect, useMemo, useState } from "react"
import { MOCK_BOARD_ISSUES, MOCK_BOARD_STATUSES, MOCK_NEEDS_TRIAGE_COUNT } from "./department-board-mock"
import { toDateKey } from "./my-work"
import type { BoardIssue, IssueStatus } from "./types"
import { useCreatedIssues } from "./use-created-issues"

export type DepartmentIssuesData = {
  /** The department's statuses, in board order: one column (or list group) each. */
  statuses: IssueStatus[]
  issues: BoardIssue[]
  needsTriage: number
  /** When the data was read, for SLA countdowns and "updated" times; ms since the epoch. */
  now: number
  /** The YYYY-MM-DD key of that day, for due dates. */
  today: string
}

/**
 * A department's issues, for its board and list. Reads mock data until the API
 * has issue endpoints; loaded on the client like a real fetch, so times use the browser's clock.
 */
export const useDepartmentIssues = (departmentId: number) => {
  const [data, setData] = useState<DepartmentIssuesData | null>(null)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve({
      statuses: MOCK_BOARD_STATUSES,
      issues: MOCK_BOARD_ISSUES,
      needsTriage: MOCK_NEEDS_TRIAGE_COUNT,
    }).then((issues) => {
      if (!cancelled) {
        setData({ ...issues, now: Date.now(), today: toDateKey(new Date()) })
      }
    })

    return () => {
      cancelled = true
    }
  }, [departmentId])

  const created = useCreatedIssues()
  const withCreated = useMemo(
    () => data && { ...data, issues: [...created.filter((issue) => issue.department.id === departmentId), ...data.issues] },
    [data, created, departmentId],
  )

  return { data: withCreated, loading: data === null }
}
