"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import type { AppliedFilter, FilterFieldGroup, FilterOperator } from "@/app/_components/add-filter-popover/AddFilterPopover"
import type { IssueViewSchema } from "@/sdk/api"
import client from "@/sdk/client"
import { toApiFilters, type IssueApiFilter } from "./issue-api-filters"
import type { IssueLayout } from "./types"

/** A saved view of a department's issues, as its tabs and its board use it. */
export type IssueView = {
  /** URL-safe, used in the `view` query parameter. */
  id: string
  name: string
  layout: IssueLayout
  filters: IssueApiFilter[]
  /** Board columns left out. */
  hiddenStatusIds: number[]
  sharedWithDepartment: boolean
  /** The user can delete it: its owner, and the department's admins for a shared one. */
  canManage: boolean
}

/** What "Save view" saves, beside the filters applied. */
export type NewIssueView = {
  name: string
  layout: IssueLayout
  hiddenStatusIds: number[]
  sharedWithDepartment: boolean
}

const OPERATORS: Record<IssueApiFilter["operator"], FilterOperator> = {
  IS_ANY_OF: "isAnyOf",
  IS_NONE_OF: "isNoneOf",
  CONTAINS: "contains",
  BEFORE: "before",
  AFTER: "after",
  BETWEEN: "between",
}

const toIssueView = (view: IssueViewSchema): IssueView => ({
  id: String(view.id),
  name: view.name,
  layout: view.layout === "LIST" ? "list" : "board",
  filters: view.filters as IssueApiFilter[],
  hiddenStatusIds: view.hiddenStatusIds,
  sharedWithDepartment: view.shared,
  canManage: view.canManage,
})

// Bumped whenever a view is saved or deleted, so every list of views on the page (e.g. the
// sidebar's pinned ones) loads again: like `issue-events`, for views.
let viewsVersion = 0
const listeners = new Set<() => void>()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const notifyViewsChanged = () => {
  viewsVersion++
  listeners.forEach((listener) => listener())
}

const useViewsVersion = () => useSyncExternalStore(subscribe, () => viewsVersion, () => viewsVersion)

/** One department's views, or none if the API refuses them, so a page still shows every issue. */
const loadViews = (departmentId: number) =>
  client.issueViews.listIssueViews({ handler: { targetDepartmentId: departmentId } })
    .then(({ status, data }) => (status === 200 ? data.map(toIssueView) : []))
    .catch(() => [])

/**
 * A view's filters as "+ Filter" shows them, with the fields from `groups`. A field not there yet
 * (its options still loading) stands in under its id, so the filter still applies.
 */
export const toAppliedFilters = (filters: IssueApiFilter[], groups: FilterFieldGroup[]): AppliedFilter[] =>
  filters.map(({ field, operator, values }) => ({
    field: groups.flatMap((group) => group.fields).find((candidate) => candidate.id === field) ?? { id: field, label: field, kind: "select" },
    operator: OPERATORS[operator],
    values,
  }))

/**
 * A department's saved views the user can see, by name: theirs and the shared ones. `null` while
 * loading; empty after an error, so the page still shows every issue. Saves resolve to the new view's
 * id, or `null` if the API refused it; deletes to whether it went.
 */
export const useIssueViews = (departmentId: number) => {
  const [views, setViews] = useState<IssueView[] | null>(null)
  const version = useViewsVersion()
  const handler = { targetDepartmentId: departmentId }

  useEffect(() => {
    let cancelled = false

    void loadViews(departmentId).then((loaded) => {
      if (!cancelled) {
        setViews(loaded)
      }
    })

    return () => {
      cancelled = true
    }
  }, [departmentId, version])

  return {
    views,
    createView: async(view: NewIssueView, applied: AppliedFilter[]) => {
      try {
        const { status, data } = await client.issueViews.createIssueView({
          handler,
          name: view.name,
          layout: view.layout === "list" ? "LIST" : "BOARD",
          filters: toApiFilters(applied),
          hiddenStatusIds: view.hiddenStatusIds,
          shared: view.sharedWithDepartment,
        })
        if (status === 200) {
          notifyViewsChanged()
          return String(data.id)
        }
      } catch {
        // handled below, like a refusal
      }
      return null
    },
    deleteView: async(viewId: string) => {
      const { status } = await client.issueViews.deleteIssueView({ handler, viewId: Number(viewId) }).catch(() => ({ status: 0 }))
      notifyViewsChanged()
      return status === 200
    },
  }
}

/** The views of several departments at once, by department id (e.g. for the sidebar's pinned views); empty while loading. */
export const useIssueViewsOf = (departmentIds: number[]) => {
  const [byDepartment, setByDepartment] = useState<Record<number, IssueView[]>>({})
  const version = useViewsVersion()
  // Callers build the list on every render: the load follows its content
  const idsKey = departmentIds.join()

  useEffect(() => {
    let cancelled = false
    const ids = idsKey ? idsKey.split(",").map(Number) : []

    void Promise.all(ids.map(async(id) => [id, await loadViews(id)] as const)).then((entries) => {
      if (!cancelled) {
        setByDepartment(Object.fromEntries(entries))
      }
    })

    return () => {
      cancelled = true
    }
  }, [idsKey, version])

  return byDepartment
}
