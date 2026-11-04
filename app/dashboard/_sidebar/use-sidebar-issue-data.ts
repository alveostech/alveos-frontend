"use client"

import { useEffect, useState } from "react"
import type { IssueApiFilter } from "@/app/_lib/issues/issue-api-filters"
import type { IssueStatusKind } from "@/app/_lib/issues/types"
import type { OrganizationIssueFilter } from "@/app/_lib/issues/use-issue-chip-filters"
import client from "@/sdk/client"

/** What a pinned issue shows of itself. */
export type PinnedIssue = {
  id: number
  number: number
  title: string
  departmentId: number
  statusName: string
  statusKind: IssueStatusKind
}

/** One pinned list to count, by the endpoint that lists it. */
export type IssueCountQuery =
  | { source: "organization", filters: OrganizationIssueFilter[] }
  | { source: "department", departmentId: number, filters: IssueApiFilter[] }
  | { source: "triage" }

const loadCount = async(query: IssueCountQuery, organizationId: number): Promise<number | null> => {
  // the count is all that's needed: one item per page keeps the answer small
  const answer =
    query.source === "organization"
      ? await client.issues.listOrganizationIssues({ handler: { targetOrganizationId: organizationId }, nItems: 1, filters: query.filters })
      : query.source === "department"
        ? await client.issues.listDepartmentIssues({ handler: { targetDepartmentId: query.departmentId }, nItems: 1, filters: query.filters })
        : await client.issues.listMyTriageIssues({ nItems: 1 })
  return answer.status === 200 ? answer.data.pagination.totalItems : null
}

/**
 * How many issues each of the `queries` lists, by key. One that can't be counted is missing, so
 * it shows no number. The previous counts stay while new ones load, so they don't flash.
 */
export const useIssueCounts = (queries: Record<string, IssueCountQuery>, organizationId: number | null, refresh: string) => {
  const [counts, setCounts] = useState<Record<string, number>>({})
  // Rebuilt on every render: the load follows its content
  const queriesKey = JSON.stringify(queries)

  useEffect(() => {
    if (organizationId === null) {
      return
    }
    let cancelled = false
    const entries = Object.entries(JSON.parse(queriesKey) as Record<string, IssueCountQuery>)

    void Promise.all(
      entries.map(async([key, query]) => [key, await loadCount(query, organizationId).catch(() => null)] as const),
    ).then((loaded) => {
      if (!cancelled) {
        setCounts(Object.fromEntries(loaded.flatMap(([key, count]) => (count === null ? [] : [[key, count]]))))
      }
    })

    return () => {
      cancelled = true
    }
  }, [queriesKey, organizationId, refresh])

  return counts
}

/**
 * The pinned issues, by id. One the user can no longer open is left out, so its pin doesn't show;
 * one that fails to load (e.g. the network) keeps what was known of it.
 */
export const usePinnedIssues = (issueIds: number[], refresh: string) => {
  const [issues, setIssues] = useState<Record<number, PinnedIssue>>({})
  // Rebuilt on every render: the load follows its content
  const idsKey = issueIds.join()

  useEffect(() => {
    let cancelled = false
    const ids = idsKey ? idsKey.split(",").map(Number) : []

    void Promise.all(
      ids.map(async(issueId) => {
        const answer = await client.issues.getIssue({ handler: { targetIssueId: issueId }, issueId }).catch(() => null)
        return { issueId, answer }
      }),
    ).then((loaded) => {
      if (cancelled) {
        return
      }
      setIssues((current) => {
        const next: Record<number, PinnedIssue> = {}
        for (const { issueId, answer } of loaded) {
          if (answer === null) {
            if (current[issueId]) {
              next[issueId] = current[issueId]
            }
          } else if (answer.status === 200) {
            const { id, number, title, department, status } = answer.data
            next[issueId] = { id, number, title, departmentId: department.id, statusName: status.name, statusKind: status.kind }
          }
        }
        return next
      })
    })

    return () => {
      cancelled = true
    }
  }, [idsKey, refresh])

  return issues
}
