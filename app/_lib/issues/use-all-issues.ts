"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useReachableDepartments } from "@/app/_hooks/use-my-departments"
import { useSession } from "@/app/_providers/session-provider"
import client from "@/sdk/client"
import { useIssuesVersion } from "./issue-events"
import { toDateKey } from "./my-work"
import { ISSUE_STATUS_KINDS, type DepartmentStatuses, type IssueStatusKind, type MultiDepartmentIssues } from "./types"
import { FIRST_LOAD, withPage, type StatusIssues } from "./use-department-issues"
import type { OrganizationIssueFilter } from "./use-issue-chip-filters"

// One page per scroll-to-load step, in each kind's column or list group.
const PAGE_SIZE = 25

type ByKind = Record<IssueStatusKind, StatusIssues>

const NOTHING_LOADED: ByKind = { OPEN: FIRST_LOAD, WAITING: FIRST_LOAD, DONE: FIRST_LOAD }

/** Each department with its statuses; one the API refuses shows with none. */
const loadStatuses = async(departments: { id: number, name: string }[]): Promise<DepartmentStatuses[]> =>
  Promise.all(departments.map(async(department) => {
    const { status, data } = await client.issueStatuses.listIssueStatuses({ handler: { targetDepartmentId: department.id } })
    return {
      department,
      statuses: status === 200 ? data.map(({ id, name, kind }) => ({ id, name, kind })) : [],
    }
  }))

/**
 * Every issue the user can open in the active organization, for All issues: one paged listing per
 * status kind, since departments share no statuses, filtered by `filters`, newest change first.
 * `loadMore` adds a kind's next page; `moveIssue` changes an issue's status, shown at once and
 * undone if the API refuses it. An issue of a department the user can't reach was shared with them.
 */
export const useAllIssues = (filters: OrganizationIssueFilter[]) => {
  const { activeOrganizationId } = useSession()
  const departments = useReachableDepartments()
  const [statuses, setStatuses] = useState<DepartmentStatuses[] | null>(null)
  const [byKind, setByKind] = useState<ByKind>(NOTHING_LOADED)
  const [clock, setClock] = useState({ now: 0, today: "" })
  const issuesVersion = useIssuesVersion()
  // Bumped whenever the listings start over: answers to older requests are ignored.
  const generation = useRef(0)

  // Both are rebuilt on every render: the effects follow their content, not their identity
  const filtersKey = JSON.stringify(filters)
  const departmentsKey = departments && JSON.stringify(departments)

  useEffect(() => {
    if (departmentsKey === null) {
      return
    }
    let cancelled = false

    void loadStatuses(JSON.parse(departmentsKey) as { id: number, name: string }[])
      .catch(() => [])
      .then((loaded) => {
        if (!cancelled) {
          setStatuses(loaded)
        }
      })

    return () => {
      cancelled = true
    }
  }, [departmentsKey])

  const loadPage = useCallback(async(kind: IssueStatusKind, page: number, forGeneration: number) => {
    const update = (change: (current: StatusIssues) => StatusIssues) => {
      if (generation.current === forGeneration) {
        setByKind((all) => ({ ...all, [kind]: change(all[kind]) }))
      }
    }
    update((current) => ({ ...current, loading: true, error: false }))
    try {
      const { status, data } = await client.issues.listOrganizationIssues({
        handler: { targetOrganizationId: activeOrganizationId ?? 0 },
        page,
        nItems: PAGE_SIZE,
        sorter: "-updateTimestamp",
        filters: [{ field: "statusKind", operator: "IS_ANY_OF", values: [kind] }, ...(JSON.parse(filtersKey) as OrganizationIssueFilter[])],
      })
      if (status !== 200) {
        update((current) => ({ ...current, loading: false, error: true }))
        return
      }
      update((current) => withPage(current, data.items, data.pagination))
    } catch {
      update((current) => ({ ...current, loading: false, error: true }))
    }
  }, [activeOrganizationId, filtersKey])

  const reload = useCallback(() => {
    if (activeOrganizationId === null) {
      return
    }
    const forGeneration = ++generation.current
    setByKind(NOTHING_LOADED)
    setClock({ now: Date.now(), today: toDateKey(new Date()) })
    ISSUE_STATUS_KINDS.forEach((kind) => void loadPage(kind, 1, forGeneration))
  }, [activeOrganizationId, loadPage])

  // Start over whenever the filters change, or issues change elsewhere.
  useEffect(() => {
    void Promise.resolve().then(reload)
  }, [reload, issuesVersion])

  const loadMore = (kind: IssueStatusKind) => {
    const current = byKind[kind]
    if (!current.loading && current.page < current.totalPages) {
      void loadPage(kind, current.page + 1, generation.current)
    }
  }

  // `reopenReason`: required to move a closed issue out of Done
  const moveIssue = async(issueId: number, toStatusId: number, reopenReason?: string) => {
    const status = statuses?.flatMap((entry) => entry.statuses).find((candidate) => candidate.id === toStatusId)
    const issue = ISSUE_STATUS_KINDS.flatMap((kind) => byKind[kind].issues).find((candidate) => candidate.id === issueId)
    if (!status || !issue || issue.status.id === toStatusId) {
      return true
    }
    const moved = { ...issue, status }
    setByKind((all) => {
      const from = all[issue.status.kind]
      const without = { ...from, issues: from.issues.filter((entry) => entry.id !== issueId), total: from.total - 1 }
      const next = { ...all, [issue.status.kind]: without }
      const to = next[status.kind]
      return { ...next, [status.kind]: { ...to, issues: [moved, ...to.issues], total: to.total + 1 } }
    })
    try {
      const { status: responseStatus } = await client.issues.updateIssue({
        handler: { targetIssueId: issueId },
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

  const kinds = Object.values(byKind)
  const reachable = new Set(departments?.map((department) => department.id))
  const data: MultiDepartmentIssues | null = statuses && {
    departments: statuses,
    issues: ISSUE_STATUS_KINDS.flatMap((kind) => byKind[kind].issues)
      .map((issue) => ({ ...issue, sharedWithMe: !reachable.has(issue.department.id) })),
    ...clock,
  }

  return {
    data,
    byKind,
    /** The statuses, or any kind's first page, are still loading. */
    loading: statuses === null || kinds.some((entry) => entry.page === 0 && !entry.error),
    error: kinds.some((entry) => entry.error && entry.page === 0),
    loadMore,
    moveIssue,
    reload,
  }
}
