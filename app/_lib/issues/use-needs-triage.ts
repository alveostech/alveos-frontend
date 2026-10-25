"use client"

import { useEffect, useState } from "react"
import { mockTriageIssues } from "./triage-mock"
import type { TriageIssue } from "./types"

export type NeedsTriageData = {
  issues: TriageIssue[]
  /** When the data was read, for "submitted … ago"; ms since the epoch. */
  now: number
}

/**
 * Customer issues waiting in Needs triage, across the user's departments.
 * Reads mock data until the API has issue endpoints; loaded on the client like a real fetch.
 */
export const useNeedsTriage = () => {
  const [data, setData] = useState<NeedsTriageData | null>(null)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve(mockTriageIssues()).then((issues) => {
      if (!cancelled) {
        setData({ issues, now: Date.now() })
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  return { data, loading: data === null }
}
