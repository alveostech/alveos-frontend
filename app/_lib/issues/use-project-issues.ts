"use client"

import { useEffect, useState } from "react"
import { DEPARTMENT_STATUSES } from "./mock-config"
import { toDateKey } from "./my-work"
import { MOCK_PROJECT_ISSUES } from "./project-issues-mock"
import type { BoardIssue, IssueStatus, ProjectSummary } from "./types"

export type ProjectDepartmentStatuses = {
  department: { id: number, name: string }
  /** The department's own statuses, in board order. */
  statuses: IssueStatus[]
}

export type ProjectIssuesData = {
  /** The project's departments, lead first, each with its statuses. */
  departments: ProjectDepartmentStatuses[]
  issues: BoardIssue[]
  /** When the data was read, for SLA countdowns and "updated" times; ms since the epoch. */
  now: number
  /** The YYYY-MM-DD key of that day, for due dates. */
  today: string
}

/**
 * A project's issues, from every department they come from. Reads mock data
 * until the API has issue endpoints; loaded on the client like a real fetch.
 */
export const useProjectIssues = (project: ProjectSummary) => {
  const [data, setData] = useState<ProjectIssuesData | null>(null)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve({
      departments: project.departments.map((department) => ({
        department,
        statuses: DEPARTMENT_STATUSES[department.id] ?? [],
      })),
      issues: MOCK_PROJECT_ISSUES[project.id] ?? [],
    }).then((issues) => {
      if (!cancelled) {
        setData({ ...issues, now: Date.now(), today: toDateKey(new Date()) })
      }
    })

    return () => {
      cancelled = true
    }
  }, [project])

  return { data, loading: data === null }
}
