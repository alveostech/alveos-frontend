"use client"

import { useEffect, useState } from "react"
import { toDateKey } from "./my-work"
import type { ProjectOverview, ProjectSummary } from "./types"

export type ProjectOverviewData = ProjectOverview & {
  /** When the data was read, for "time ago" labels; ms since the epoch. */
  now: number
  /** The YYYY-MM-DD key of that day, for how late overdue work is. */
  today: string
}

/**
 * A project's Overview data, loaded on the client so times use the browser's clock.
 * TODO: empty until the API has it.
 */
export const useProjectOverview = (project: ProjectSummary) => {
  const [data, setData] = useState<ProjectOverviewData | null>(null)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve<ProjectOverview>({
      progress: project.departments.map((department) => ({ department, counts: { OPEN: 0, WAITING: 0, DONE: 0 } })),
      overdue: [],
      activity: [],
      attention: [],
      moreAttention: 0,
    }).then((overview) => {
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
