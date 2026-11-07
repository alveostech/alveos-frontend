"use client"

import { useEffect, useState } from "react"
import { useSession } from "@/app/_providers/session-provider"
import client from "@/sdk/client"
import { useIssuesVersion } from "./issue-events"
import { sourceKindOf } from "./issue-sources"
import { groupMyWork, toDateKey, type MyWorkGroups } from "./my-work"
import type { WorkFilter } from "./use-issue-chip-filters"
import type { BoardIssue, ChecklistItem, Source } from "./types"
import { toBoardIssue } from "./use-department-issues"

// My work groups everything by due date, so it reads every page of the open assignments.
const PAGE_SIZE = 100

/**
 * The sources the user uploaded whose review waits, across their issues; none on an error, so the
 * rest of My work still shows. They ignore the chips, like before.
 */
const loadMySources = async(): Promise<Source[]> => {
  try {
    const { status, data } = await client.issues.listMySourcesToReview({})
    return status === 200
      ? data.map((source) => ({
        id: source.id,
        title: source.fileName,
        kind: sourceKindOf(source.mimeType),
        proposedChanges: source.proposedChanges,
        issue: { id: source.issue.id, title: source.issue.title },
      }))
      : []
  } catch {
    return []
  }
}

/** The open issues assigned to the user, every page; `null` on an error. */
const loadMyIssues = async(filters: WorkFilter[], projectId: number | null): Promise<BoardIssue[] | null> => {
  const issues: BoardIssue[] = []
  for (let page = 1; ; page++) {
    const { status, data } = await client.issues.listMyIssues({
      page,
      nItems: PAGE_SIZE,
      sorter: "due",
      filters: [
        { field: "statusKind", operator: "IS_NONE_OF", values: ["DONE"] },
        ...filters,
        ...(projectId === null ? [] : [{ field: "project" as const, operator: "IS_ANY_OF" as const, values: [String(projectId)] }]),
      ],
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

/** The ids of a project's open issues the user can reach, every page; `null` on an error. */
const loadProjectOpenIssueIds = async(organizationId: number, projectId: number): Promise<Set<number> | null> => {
  const ids = new Set<number>()
  for (let page = 1; ; page++) {
    const { status, data } = await client.issues.listOrganizationIssues({
      handler: { targetOrganizationId: organizationId },
      page,
      nItems: PAGE_SIZE,
      filters: [
        { field: "statusKind", operator: "IS_NONE_OF", values: ["DONE"] },
        { field: "project", operator: "IS_ANY_OF", values: [String(projectId)] },
      ],
    })
    if (status !== 200) {
      return null
    }
    data.items.forEach(({ id }) => ids.add(id))
    if (page >= data.pagination.totalPages) {
      return ids
    }
  }
}

/** The user's items among a project's issues: the items' listing can't filter by project, so they're matched here. */
const loadMyProjectChecklistItems = async(filters: WorkFilter[], project: { id: number, organizationId: number }): Promise<ChecklistItem[] | null> => {
  const items = await loadMyChecklistItems(filters)
  if (!items?.length) {
    return items
  }
  const issueIds = await loadProjectOpenIssueIds(project.organizationId, project.id)
  return issueIds && items.filter((item) => issueIds.has(item.issue.id))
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
 * What is assigned to the current user, grouped for My work: issues and checklist items from the API, narrowed by `filters` and `projectId`, loaded again
 * whenever issues change on the page (e.g. one closed from the drawer). Loaded on the client, so
 * "today" is the browser's day and the server render can't disagree with it.
 */
export const useMyWork = (filters: WorkFilter[], projectId: number | null = null) => {
  const { activeOrganizationId } = useSession()
  // Only a picked project needs it: without one, switching organization doesn't load My work again.
  const projectOrganizationId = projectId === null ? null : activeOrganizationId
  const [result, setResult] = useState<{ groups: MyWorkGroups, issues: BoardIssue[], now: number, today: string } | null>(null)
  const [error, setError] = useState(false)
  const issuesVersion = useIssuesVersion()
  // Callers build `filters` on every render: the load follows its content, not its identity
  const filtersKey = JSON.stringify(filters)

  useEffect(() => {
    // The session is still loading: a project's items can't be matched yet.
    if (projectId !== null && projectOrganizationId === null) {
      return
    }
    let cancelled = false
    const current = JSON.parse(filtersKey) as WorkFilter[]

    void Promise.all([
      loadMyIssues(current, projectId),
      projectId !== null && projectOrganizationId !== null
        ? loadMyProjectChecklistItems(current, { id: projectId, organizationId: projectOrganizationId })
        : loadMyChecklistItems(current),
      // a project's My work is about that project: the sources span every issue
      projectId === null ? loadMySources() : [],
    ])
      .catch(() => [null, null, []] as const)
      .then(([issues, checklistItems, sources]) => {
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
          groups: groupMyWork({ issues, checklistItems, sources }, today),
          issues,
          now: Date.now(),
          today,
        })
      })

    return () => {
      cancelled = true
    }
  }, [issuesVersion, filtersKey, projectId, projectOrganizationId])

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
