"use client"

import { useEffect, useMemo, useState } from "react"
import { MOCK_BOARD_ISSUES } from "./department-board-mock"
import { DEPARTMENT_STATUSES, DEVELOPMENT, OPERATIONS, SUPPORT } from "./mock-config"
import { toDateKey } from "./my-work"
import { MOCK_PROJECT_ISSUES } from "./project-issues-mock"
import type { BoardIssue, MultiDepartmentIssues } from "./types"
import { useCreatedIssues, withCreatedIssues } from "./use-created-issues"

const DEPARTMENTS = [SUPPORT, DEVELOPMENT, OPERATIONS]

// The project's version of an issue first: it knows which project the issue is in.
const allMockIssues = (): BoardIssue[] => {
  const byId = new Map<number, BoardIssue>()
  for (const issue of [...Object.values(MOCK_PROJECT_ISSUES).flat(), ...MOCK_BOARD_ISSUES]) {
    if (!byId.has(issue.id)) {
      byId.set(issue.id, issue)
    }
  }
  return [...byId.values()]
}

/**
 * Every issue the current user can access, across departments, each
 * department with its statuses. Reads mock data until the API has issue
 * endpoints; loaded on the client like a real fetch.
 */
export const useAllIssues = () => {
  const [data, setData] = useState<MultiDepartmentIssues | null>(null)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve(allMockIssues()).then((issues) => {
      if (!cancelled) {
        setData({
          departments: DEPARTMENTS.filter((department) => issues.some((issue) => issue.department.id === department.id)).map(
            (department) => ({ department, statuses: DEPARTMENT_STATUSES[department.id] ?? [] }),
          ),
          issues,
          now: Date.now(),
          today: toDateKey(new Date()),
        })
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  const created = useCreatedIssues()
  const withCreated = useMemo(() => data && withCreatedIssues(data, created), [data, created])

  return { data: withCreated, loading: data === null }
}
