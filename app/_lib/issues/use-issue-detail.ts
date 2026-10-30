"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import { toIssueDetail } from "./issue-detail-api"
import { mockIssueDetail, mockIssueEditOptions } from "./issue-detail-mock"
import { toDateKey } from "./my-work"
import type { IssueDetail, IssueEditOptions } from "./types"

// One page of the members, sorted by name — enough for the assignee picker at MVP sizes.
const MEMBERS_PAGE_SIZE = 100

export type IssueDetailData = {
  issue: IssueDetail
  /** What its editable properties can be set to. */
  options: IssueEditOptions
  /** The issue comes from the API, so its property edits are saved; a mock one's stay local. */
  live: boolean
  /** The issue was shared with the user: they can read it and comment, nothing else. */
  readOnly: boolean
  /** When the data was read, for SLA countdowns and "time ago" labels; ms since the epoch. */
  now: number
  /** The YYYY-MM-DD key of that day, for due dates. */
  today: string
}

type IssueDetailState =
  | { issueId: number, data: IssueDetailData | null, notFound: boolean }
  | null

/** The issue from the API with its department's statuses, members and labels; `null` if the API doesn't give it. */
const loadLive = async(issueId: number): Promise<Pick<IssueDetailData, "issue" | "options" | "readOnly"> | null> => {
  const { status, data } = await client.issues.getIssue({ handler: { targetIssueId: issueId }, issueId })
  if (status !== 200) {
    return null
  }
  // someone it was shared with can't read the department, and edits nothing
  if (data.access === "SHARED") {
    return {
      issue: toIssueDetail(data),
      options: { statuses: [data.status], people: [], labels: data.labels },
      readOnly: true,
    }
  }
  const handler = { targetDepartmentId: data.department.id }
  const [statuses, members, labels] = await Promise.all([
    client.issueStatuses.listIssueStatuses({ handler }),
    client.departments.listDepartmentUsers({ handler, nItems: MEMBERS_PAGE_SIZE, sorter: "name" }),
    client.issues.listDepartmentIssueLabels({ handler }),
  ])
  return {
    issue: toIssueDetail(data),
    options: {
      statuses: statuses.status === 200 ? statuses.data.map(({ id, name, kind }) => ({ id, name, kind })) : [data.status],
      people: members.status === 200 ? members.data.items.map(({ id, name }) => ({ id, name })) : [],
      labels: labels.status === 200 ? labels.data : data.labels,
    },
    readOnly: false,
  }
}

/**
 * One issue with everything its page and drawer show, from the API. Pages still on mock data
 * (My work, All issues, projects…) open mock ids: an issue the API doesn't give falls back to
 * the mock, read-only on the API side. `null` loads nothing (e.g. a closed drawer).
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
      // TODO: drop the mock fallback once every list that opens issues reads them from the API
      const mock = mockIssueDetail(issueId)
      return mock ? { issue: mock, options: mockIssueEditOptions(mock), live: false, readOnly: false, ...clock } : null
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
