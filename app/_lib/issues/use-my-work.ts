"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import { useIssuesVersion } from "./issue-events"
import { groupMyWork, toDateKey, type MyWorkGroups } from "./my-work"
import type { WorkFilter } from "./use-issue-chip-filters"
import type { BoardIssue, ChecklistItem } from "./types"
import { toBoardIssue } from "./use-department-issues"

// My work groups everything by due date, so it reads every page of the open assignments.
const PAGE_SIZE = 100

/** The open issues assigned to the user, every page; `null` on an error. */
const loadMyIssues = async(filters: WorkFilter[]): Promise<BoardIssue[] | null> => {
  const issues: BoardIssue[] = []
  for (let page = 1; ; page++) {
    const { status, data } = await client.issues.listMyIssues({
      page,
      nItems: PAGE_SIZE,
      sorter: "due",
      filters: [{ field: "statusKind", operator: "IS_NONE_OF", values: ["DONE"] }, ...filters],
    })
    if (status !== 200) {
      return null
    }
    issues.push(...data.items.map(toBoardIssue))
    if (page >= data.pagination.totalPages) {
      return issues
    }
  }
}

/** The open checklist items the user owns, every page; `null` on an error. */
const loadMyChecklistItems = async(filters: WorkFilter[]): Promise<ChecklistItem[] | null> => {
  const items: ChecklistItem[] = []
  for (let page = 1; ; page++) {
    const { status, data } = await client.issues.listMyChecklistItems({ page, nItems: PAGE_SIZE, filters })
    if (status !== 200) {
      return null
    }
    items.push(...data.items.map((item) => ({ ...item, done: false })))
    if (page >= data.pagination.totalPages) {
      return items
    }
  }
}

/** Ticks one of the user's items off or back on; resolves to whether it was saved. */
export const saveChecklistItemDone = async(item: ChecklistItem, done: boolean) => {
  try {
    const { status } = await client.issues.setIssueChecklistItemDone({
      handler: { targetIssueId: item.issue.id },
      issueId: item.issue.id,
      itemId: item.id,
      done,
    })
    return status === 200
  } catch {
    return false
  }
}

/**
 * What is assigned to the current user, grouped for My work: issues and checklist items from the API, narrowed by `filters`, loaded again
 * whenever issues change on the page (e.g. one closed from the drawer). Loaded on the client, so
 * "today" is the browser's day and the server render can't disagree with it.
 */
export const useMyWork = (filters: WorkFilter[]) => {
  const [result, setResult] = useState<{ groups: MyWorkGroups, issues: BoardIssue[], now: number, today: string } | null>(null)
  const [error, setError] = useState(false)
  const issuesVersion = useIssuesVersion()
  // Callers build `filters` on every render: the load follows its content, not its identity
  const filtersKey = JSON.stringify(filters)

  useEffect(() => {
    let cancelled = false
    const current = JSON.parse(filtersKey) as WorkFilter[]

    void Promise.all([loadMyIssues(current), loadMyChecklistItems(current)])
      .catch(() => [null, null] as const)
      .then(([issues, checklistItems]) => {
        if (cancelled) {
          return
        }
        if (!issues || !checklistItems) {
          setError(true)
          return
        }
        const today = toDateKey(new Date())
        setError(false)
        setResult({
          // TODO: sources to review, once the API has them
          groups: groupMyWork({ issues, checklistItems, sources: [] }, today),
          issues,
          now: Date.now(),
          today,
        })
      })

    return () => {
      cancelled = true
    }
  }, [issuesVersion, filtersKey])

  return {
    groups: result?.groups ?? null,
    /** The open issues on their own, for the board. */
    issues: result?.issues ?? [],
    /** When the data was read, for SLA countdowns; ms since the epoch. */
    now: result?.now ?? 0,
    /** The YYYY-MM-DD key the groups were split against. */
    today: result?.today ?? null,
    loading: result === null && !error,
    error,
  }
}
