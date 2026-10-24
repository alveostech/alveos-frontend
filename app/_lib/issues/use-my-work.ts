"use client"

import { useEffect, useState } from "react"
import { groupMyWork, toDateKey, type MyWorkGroups } from "./my-work"
import { MOCK_MY_CHECKLIST_ITEMS, MOCK_MY_ISSUES, MOCK_MY_SOURCES } from "./my-work-mock"

/**
 * What is assigned to the current user, grouped for My work. Reads mock data
 * until the API has issue endpoints; loaded on the client like a real fetch,
 * so "today" is the browser's day and the server render can't disagree with it.
 */
export const useMyWork = () => {
  const [result, setResult] = useState<{ groups: MyWorkGroups, today: string } | null>(null)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve({
      issues: MOCK_MY_ISSUES,
      checklistItems: MOCK_MY_CHECKLIST_ITEMS,
      sources: MOCK_MY_SOURCES,
    }).then((data) => {
      if (!cancelled) {
        const today = toDateKey(new Date())
        setResult({ groups: groupMyWork(data, today), today })
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  return {
    groups: result?.groups ?? null,
    /** The YYYY-MM-DD key the groups were split against. */
    today: result?.today ?? null,
    loading: result === null,
  }
}
