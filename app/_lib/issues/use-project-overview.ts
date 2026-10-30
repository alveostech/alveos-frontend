"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import { useIssuesVersion } from "./issue-events"
import { toDateKey } from "./my-work"
import { toProjectOverview } from "./projects-api"
import type { ProjectOverview, ProjectSummary } from "./types"

export type ProjectOverviewData = ProjectOverview & {
  /** When the data was read, for "time ago" labels; ms since the epoch. */
  now: number
  /** The YYYY-MM-DD key of that day, for how late overdue work is. */
  today: string
}

const EMPTY_OVERVIEW: ProjectOverview = { progress: [], overdue: [], activity: [], attention: [], moreAttention: 0 }

/** A project's Overview data, loaded on the client so times use the browser's clock. */
export const useProjectOverview = (project: ProjectSummary) => {
  const [data, setData] = useState<ProjectOverviewData | null>(null)
  const issuesVersion = useIssuesVersion()

  useEffect(() => {
    let cancelled = false

    void client.projects.getProjectOverview({ handler: { targetProjectId: project.id } })
      .then(({ status, data: overview }) => (status === 200 ? toProjectOverview(overview) : EMPTY_OVERVIEW))
      .catch(() => EMPTY_OVERVIEW)
      .then((overview) => {
        if (!cancelled) {
          setData({ ...overview, now: Date.now(), today: toDateKey(new Date()) })
        }
      })

    return () => {
      cancelled = true
    }
  }, [project.id, issuesVersion])

  return { data, loading: data === null }
}
