"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import { toIssueDetail } from "./issue-detail-api"
import { isMockSourceIssue, mockIssueDetail, mockIssueEditOptions } from "./issue-detail-mock"
import { toDateKey } from "./my-work"
import type { IssueDetail, IssueEditOptions } from "./types"

export type IssueDetailData = {
  issue: IssueDetail
  /** What its editable properties can be set to. */
  options: IssueEditOptions
  /** The issue comes from the API, so its property edits are saved; a mock source's stay local. */
  live: boolean
  /** The issue was shared with the user: they can read it and comment, nothing else. */
  readOnly: boolean
  /** The user is in its department: only then can they share it, move it, or follow a link there. */
  departmentAccess: boolean
  /** When the data was read, for SLA countdowns and "time ago" labels; ms since the epoch. */
  now: number
  /** The YYYY-MM-DD key of that day, for due dates. */
  today: string
}

type IssueDetailState =
  | { issueId: number, data: IssueDetailData | null, notFound: boolean }
  | null

/** The issue from the API with what it can be edited to; `null` if the API doesn't give it. */
const loadLive = async(issueId: number): Promise<Pick<IssueDetailData, "issue" | "options" | "readOnly" | "departmentAccess"> | null> => {
  const handler = { targetIssueId: issueId }
  const { status, data } = await client.issues.getIssue({ handler, issueId })
  if (status !== 200) {
    return null
  }
  // someone it was shared with edits nothing
  if (data.access === "SHARED") {
    return {
      issue: toIssueDetail(data),
      options: { statuses: [data.status], people: [], labels: data.labels },
      readOnly: true,
      departmentAccess: false,
    }
  }
  const editOptions = await client.issues.getIssueEditOptions({ handler, issueId })
  return {
    issue: toIssueDetail(data),
    options: {
      statuses: editOptions.status === 200 ? editOptions.data.statuses : [data.status],
      people: editOptions.status === 200 ? editOptions.data.people : [],
      labels: editOptions.status === 200 ? editOptions.data.labels : data.labels,
    },
    readOnly: false,
    departmentAccess: data.access === "DEPARTMENT",
  }
}

/**
 * One issue with everything its page and drawer show, from the API. `null` loads nothing (e.g. a
 * closed drawer). The mock sources in My work still open mock issues, which only live here.
 */
export const useIssueDetail = (issueId: number | null) => {
  const [state, setState] = useState<IssueDetailState>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (issueId === null) {
      return
    }
    let cancelled = false

    const load = async(): Promise<IssueDetailData | null> => {
      const clock = { now: Date.now(), today: toDateKey(new Date()) }
      const live = await loadLive(issueId).catch(() => null)
      if (live) {
        return { ...live, live: true, ...clock }
      }
      // TODO: drop this with the mock sources
      const mock = isMockSourceIssue(issueId) ? mockIssueDetail(issueId) : undefined
      return mock ? { issue: mock, options: mockIssueEditOptions(mock), live: false, readOnly: false, departmentAccess: true, ...clock } : null
    }

    void load().then((data) => {
      if (!cancelled) {
        setState({ issueId, data, notFound: !data })
      }
    })

    return () => {
      cancelled = true
    }
  }, [issueId, version])

  // A previous issue's data is stale as soon as the id changes.
  const current = state?.issueId === issueId ? state : null
  return {
    data: current?.data ?? null,
    notFound: current?.notFound ?? false,
    loading: issueId !== null && current === null,
    /** Loads it again, e.g. after sharing it: what's shown stays until the new data is in. */
    reload: () => setVersion((current) => current + 1),
  }
}
