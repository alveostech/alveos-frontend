"use client"

import { useEffect, useState } from "react"
import { toDateKey } from "./my-work"
import { mockProjectOverview } from "./project-overview-mock"
import type { ProjectOverview, ProjectSummary } from "./types"

export type ProjectOverviewData = ProjectOverview & {
  /** When the data was read, for "time ago" labels; ms since the epoch. */
  now: number
  /** The YYYY-MM-DD key of that day, for how late overdue work is. */
  today: string
}

/**
 * A project's Overview data. Reads mock data until the API has it; loaded on
 * the client like a real fetch, so times use the browser's clock.
 */
export const useProjectOverview = (project: ProjectSummary) => {
  const [data, setData] = useState<ProjectOverviewData | null>(null)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve(mockProjectOverview(project)).then((overview) => {
      if (!cancelled) {
        setData({ ...overview, now: Date.now(), today: toDateKey(new Date()) })
      }
    })

    return () => {
      cancelled = true
    }
  }, [project])

  return { data, loading: data === null }
}
