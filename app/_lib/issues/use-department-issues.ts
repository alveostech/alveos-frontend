"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import client from "@/sdk/client"
import type { IssueListItemSchema } from "@/sdk/api"
import type { IssueApiFilter } from "./issue-api-filters"
import { useIssuesVersion } from "./issue-events"
import { toDateKey } from "./my-work"
import type { BoardIssue, IssueStatus } from "./types"
import { useDepartmentStatuses } from "./use-department-statuses"

// One page per scroll-to-load step, in each status's column or list group.
const PAGE_SIZE = 25

/** The issues of one status loaded so far, and how far its pages go. */
export type StatusIssues = {
  issues: BoardIssue[]
  /** Every issue of the status that matches the filters, loaded or not. */
  total: number
  page: number
  totalPages: number
  loading: boolean
  error: boolean
}

type PageInfo = { page: number, totalPages: number, totalItems: number }

export type DepartmentIssuesData = {
  /** The department's statuses, in board order: one column (or list group) each. */
  statuses: IssueStatus[]
  byStatus: Record<number, StatusIssues>
  /** When the data was read, for SLA countdowns and "updated" times; ms since the epoch. */
  now: number
  /** The YYYY-MM-DD key of that day, for due dates. */
  today: string
}

const SLA_TARGETS = { FIRST_RESPONSE: "firstResponse", RESOLUTION: "resolution" } as const

/** An API issue as boards and lists show it; what the API doesn't have yet is empty. */
export const toBoardIssue = (issue: IssueListItemSchema): BoardIssue => ({
  id: issue.id,
  title: issue.title,
  priority: issue.priority,
  type: issue.type,
  status: issue.status,
  department: issue.department,
  project: issue.project,
  due: issue.due,
  sharedWithMe: false,
  assignee: issue.assignee && { id: issue.assignee.id, name: issue.assignee.name },
  creatorId: issue.creatorId,
  sla: issue.sla && { target: SLA_TARGETS[issue.sla.target], dueAt: issue.sla.dueAt, paused: issue.sla.paused },
  checklist: issue.checklist,
  sharedWith: issue.sharedWith,
  updatedAt: issue.updateTimestamp,
})

export const FIRST_LOAD: StatusIssues = { issues: [], total: 0, page: 0, totalPages: 1, loading: true, error: false }

/** `current` with a page added; an issue can shift between pages while the column scrolls, so each one stays once. */
export const withPage = (current: StatusIssues, items: IssueListItemSchema[], pagination: PageInfo): StatusIssues => {
  const known = new Set(current.issues.map((issue) => issue.id))
  const added = items.map(toBoardIssue).filter((issue) => !known.has(issue.id))
  return {
    issues: pagination.page === 1 ? items.map(toBoardIssue) : [...current.issues, ...added],
    total: pagination.totalItems,
    page: pagination.page,
    totalPages: pagination.totalPages,
    loading: false,
    error: false,
  }
}

/**
 * A department's issues for its board and list: one paged listing per status, filtered by
 * `filters`, newest change first. `loadMore` adds a status's next page (scroll-to-load);
 * `moveIssue` changes an issue's status, shown at once and undone if the API refuses it.
 */
export const useDepartmentIssues = (departmentId: number, filters: IssueApiFilter[]) => {
  const { statuses, loading: loadingStatuses, error: statusesError } = useDepartmentStatuses(departmentId)
  const [byStatus, setByStatus] = useState<Record<number, StatusIssues>>({})
  const [clock, setClock] = useState({ now: 0, today: "" })
  const issuesVersion = useIssuesVersion()
  // Bumped whenever the listings start over: answers to older requests are ignored.
  const generation = useRef(0)

  // Callers build `filters` on every render: the listings follow its content, not its identity
  const filtersKey = JSON.stringify(filters)
  const statusIdsKey = statuses.map((status) => status.id).join(",")

  const loadPage = useCallback(async(statusId: number, page: number, forGeneration: number) => {
    const update = (change: (current: StatusIssues) => StatusIssues) => {
      if (generation.current === forGeneration) {
        setByStatus((all) => ({ ...all, [statusId]: change(all[statusId] ?? FIRST_LOAD) }))
      }
    }
    update((current) => ({ ...current, loading: true, error: false }))
    try {
      const { status, data } = await client.issues.listDepartmentIssues({
        handler: { targetDepartmentId: departmentId },
        page,
        nItems: PAGE_SIZE,
        sorter: "-updateTimestamp",
        filters: [{ field: "status", operator: "IS_ANY_OF", values: [String(statusId)] }, ...(JSON.parse(filtersKey) as IssueApiFilter[])],
      })
      if (status !== 200) {
        update((current) => ({ ...current, loading: false, error: true }))
        return
      }
      update((current) => withPage(current, data.items, data.pagination))
    } catch {
      update((current) => ({ ...current, loading: false, error: true }))
    }
  }, [departmentId, filtersKey])

  const reload = useCallback(() => {
    const forGeneration = ++generation.current
    const statusIds = statusIdsKey ? statusIdsKey.split(",").map(Number) : []
    setByStatus(Object.fromEntries(statusIds.map((statusId) => [statusId, FIRST_LOAD])))
    setClock({ now: Date.now(), today: toDateKey(new Date()) })
    statusIds.forEach((statusId) => void loadPage(statusId, 1, forGeneration))
  }, [statusIdsKey, loadPage])

  // Start over whenever the statuses or the filters change, or issues change elsewhere.
  useEffect(() => {
    void Promise.resolve().then(reload)
  }, [reload, issuesVersion])

  const loadMore = (statusId: number) => {
    const current = byStatus[statusId]
    if (current && !current.loading && current.page < current.totalPages) {
      void loadPage(statusId, current.page + 1, generation.current)
    }
  }

  // `reopenReason`: required to move a closed issue out of Done
  const moveIssue = async(issueId: number, toStatusId: number, reopenReason?: string) => {
    const status = statuses.find((candidate) => candidate.id === toStatusId)
    const issue = Object.values(byStatus).flatMap((entry) => entry.issues).find((candidate) => candidate.id === issueId)
    if (!status || !issue || issue.status.id === toStatusId) {
      return true
    }
    const moved = { ...issue, status: { id: status.id, name: status.name, kind: status.kind } }
    setByStatus((all) => {
      const from = all[issue.status.id]
      const to = all[toStatusId]
      return {
        ...all,
        ...(from && { [issue.status.id]: { ...from, issues: from.issues.filter((entry) => entry.id !== issueId), total: from.total - 1 } }),
        ...(to && { [toStatusId]: { ...to, issues: [moved, ...to.issues], total: to.total + 1 } }),
      }
    })
    try {
      const { status: responseStatus } = await client.issues.updateIssue({
        handler: { targetDepartmentId: departmentId },
        issueId,
        statusId: toStatusId,
        reopenReason,
      })
      if (responseStatus === 200) {
        return true
      }
    } catch {
      // handled below, like a refusal
    }
    reload()
    return false
  }

  const data: DepartmentIssuesData | null = loadingStatuses || statusesError
    ? null
    : { statuses, byStatus, ...clock }

  return {
    data,
    /** The statuses, or every column's first page, are still loading. */
    loading: loadingStatuses || statuses.some((status) => (byStatus[status.id] ?? FIRST_LOAD).page === 0),
    error: statusesError || Object.values(byStatus).some((entry) => entry.error && entry.page === 0),
    loadMore,
    moveIssue,
  }
}
