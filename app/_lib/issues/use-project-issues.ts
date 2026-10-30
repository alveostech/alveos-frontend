"use client"

import { useEffect, useState } from "react"
import { toDateKey } from "./my-work"
import type { MultiDepartmentIssues, ProjectSummary } from "./types"

/** A project's issues; its departments come lead first. */
export type ProjectIssuesData = MultiDepartmentIssues

/**
 * A project's issues, from every department they come from.
 * TODO: nothing yet, until issues can be in a project.
 */
export const useProjectIssues = (project: ProjectSummary) => {
  const [data, setData] = useState<ProjectIssuesData | null>(null)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve({
      departments: project.departments.map((department) => ({
        department,
        statuses: [],
      })),
      issues: [],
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
