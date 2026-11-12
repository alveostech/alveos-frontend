"use client"

import { useCallback, useEffect, useState } from "react"
import client from "@/sdk/client"
import { useIssuesVersion } from "./issue-events"
import type { TriageIssue } from "./types"
import { toBoardIssue } from "./use-department-issues"

// The page groups them by department, so it reads every page.
const PAGE_SIZE = 100

export type NeedsTriageData = {
  issues: TriageIssue[]
  /** When the data was read, for "submitted … ago"; ms since the epoch. */
  now: number
}

/** The issues waiting for triage in the user's departments, every page; `null` on an error. */
const loadTriageIssues = async(): Promise<TriageIssue[] | null> => {
  const issues: TriageIssue[] = []
  for (let page = 1; ; page++) {
    const { status, data } = await client.issues.listMyTriageIssues({ page, nItems: PAGE_SIZE })
    if (status !== 200) {
      return null
    }
    issues.push(...data.items.map((issue) => ({
      ...toBoardIssue(issue),
      requester: issue.requesterName ?? "",
      submittedAt: String(issue.openedAt),
      missingFields: issue.missingFields,
    })))
    if (page >= data.pagination.totalPages) {
      return issues
    }
  }
}

/**
 * Customer issues waiting in Needs triage, across the user's departments, loaded again whenever
 * issues change on the page (e.g. one completed from the drawer).
 */
export const useNeedsTriage = () => {
  const [data, setData] = useState<NeedsTriageData | null>(null)
  const [error, setError] = useState(false)
  const issuesVersion = useIssuesVersion()
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    void loadTriageIssues()
      .catch(() => null)
      .then((issues) => {
        if (cancelled) {
          return
        }
        setError(issues === null)
        if (issues) {
          setData({ issues, now: Date.now() })
        }
      })

    return () => {
      cancelled = true
    }
  }, [issuesVersion, reloadKey])

  return { data, loading: data === null && !error, error, reload: useCallback(() => setReloadKey((key) => key + 1), []) }
}

/** How many of a department's issues wait for triage; 0 while loading or after an error. */
export const useDepartmentTriageCount = (departmentId: number) => {
  const [count, setCount] = useState(0)
  const issuesVersion = useIssuesVersion()

  useEffect(() => {
    let cancelled = false

    void client.issues
      .countDepartmentTriageIssues({ handler: { targetDepartmentId: departmentId } })
      .then(({ status, data }) => {
        if (!cancelled) {
          setCount(status === 200 ? data.count : 0)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCount(0)
        }
      })

    return () => {
      cancelled = true
    }
  }, [departmentId, issuesVersion])

  return count
}
