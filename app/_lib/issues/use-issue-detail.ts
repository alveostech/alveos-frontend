"use client"

import { useEffect, useState } from "react"
import { mockIssueDetail, mockIssueEditOptions } from "./issue-detail-mock"
import { toDateKey } from "./my-work"
import type { IssueDetail, IssueEditOptions } from "./types"

export type IssueDetailData = {
  issue: IssueDetail
  /** What its editable properties can be set to. */
  options: IssueEditOptions
  /** When the data was read, for SLA countdowns and "time ago" labels; ms since the epoch. */
  now: number
  /** The YYYY-MM-DD key of that day, for due dates. */
  today: string
}

type IssueDetailState =
  | { issueId: number, data: IssueDetailData | null, notFound: boolean }
  | null

/**
 * One issue with everything its page and drawer show. Reads mock data until
 * the API has issue endpoints; loaded on the client like a real fetch, so
 * times use the browser's clock. `null` loads nothing (e.g. a closed drawer).
 */
export const useIssueDetail = (issueId: number | null) => {
  const [state, setState] = useState<IssueDetailState>(null)

  useEffect(() => {
    if (issueId === null) {
      return
    }
    let cancelled = false

    void Promise.resolve(mockIssueDetail(issueId)).then((issue) => {
      if (!cancelled) {
        setState({
          issueId,
          data: issue ? { issue, options: mockIssueEditOptions(issue), now: Date.now(), today: toDateKey(new Date()) } : null,
          notFound: !issue,
        })
      }
    })

    return () => {
      cancelled = true
    }
  }, [issueId])

  // A previous issue's data is stale as soon as the id changes.
  const current = state?.issueId === issueId ? state : null
  return {
    data: current?.data ?? null,
    notFound: current?.notFound ?? false,
    loading: issueId !== null && current === null,
  }
}
