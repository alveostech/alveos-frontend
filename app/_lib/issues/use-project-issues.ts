"use client"

import { useEffect, useMemo, useState } from "react"
import { DEPARTMENT_STATUSES } from "./mock-config"
import { toDateKey } from "./my-work"
import { MOCK_PROJECT_ISSUES } from "./project-issues-mock"
import type { MultiDepartmentIssues, ProjectSummary } from "./types"
import { useCreatedIssues, withCreatedIssues } from "./use-created-issues"

/** A project's issues; its departments come lead first. */
export type ProjectIssuesData = MultiDepartmentIssues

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

  const created = useCreatedIssues()
  const withCreated = useMemo(
    () => data && withCreatedIssues(data, created.filter((issue) => issue.project?.id === project.id)),
    [data, created, project.id],
  )

  return { data: withCreated, loading: data === null }
}
