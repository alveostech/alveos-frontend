"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import { useIssuesVersion } from "./issue-events"
import { groupMyWork, toDateKey, type MyWorkGroups } from "./my-work"
import { MOCK_MY_CHECKLIST_ITEMS, MOCK_MY_SOURCES } from "./my-work-mock"
import type { BoardIssue } from "./types"
import { toBoardIssue } from "./use-department-issues"

// My work groups everything by due date, so it reads every page of the open assignments.
const PAGE_SIZE = 100

/** The open issues assigned to the user, every page; `null` on an error. */
const loadMyIssues = async(): Promise<BoardIssue[] | null> => {
  const issues: BoardIssue[] = []
  for (let page = 1; ; page++) {
    const { status, data } = await client.issues.listMyIssues({
      page,
      nItems: PAGE_SIZE,
      sorter: "due",
      filters: [{ field: "statusKind", operator: "IS_NONE_OF", values: ["DONE"] }],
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

/**
 * What is assigned to the current user, grouped for My work: issues from the API, loaded again
 * whenever issues change on the page (e.g. one closed from the drawer). Loaded on the client, so
 * "today" is the browser's day and the server render can't disagree with it.
 */
export const useMyWork = () => {
  const [result, setResult] = useState<{ groups: MyWorkGroups, today: string } | null>(null)
  const [error, setError] = useState(false)
  const issuesVersion = useIssuesVersion()

  useEffect(() => {
    let cancelled = false

    void loadMyIssues()
      .catch(() => null)
      .then((issues) => {
        if (cancelled) {
          return
        }
        if (!issues) {
          setError(true)
          return
        }
        const today = toDateKey(new Date())
        setError(false)
        setResult({
          // TODO: checklist items (phase 4) and sources to review, once the API has them
          groups: groupMyWork({ issues, checklistItems: MOCK_MY_CHECKLIST_ITEMS, sources: MOCK_MY_SOURCES }, today),
          today,
        })
      })

    return () => {
      cancelled = true
    }
  }, [issuesVersion])

  return {
    groups: result?.groups ?? null,
    /** The YYYY-MM-DD key the groups were split against. */
    today: result?.today ?? null,
    loading: result === null && !error,
    error,
  }
}
