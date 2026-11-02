"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import type { AppliedFilter } from "@/app/_components/add-filter-popover/AddFilterPopover"

type IssueFiltersContextValue = {
  applied: AppliedFilter[]
  /** Replaces the field's filter, adds a new one at the end, or drops it when `values` is empty. */
  apply: (filter: AppliedFilter) => void
  /** Replaces every filter at once, e.g. with a saved view's. */
  replace: (filters: AppliedFilter[]) => void
}

const IssueFiltersContext = createContext<IssueFiltersContextValue | null>(null)

const useAppliedFiltersState = (initial: AppliedFilter[] = []): IssueFiltersContextValue => {
  const [applied, setApplied] = useState(initial)

  const apply = (filter: AppliedFilter) =>
    setApplied((current) => {
      if (!filter.values.length) {
        return current.filter((entry) => entry.field.id !== filter.field.id)
      }
      return current.some((entry) => entry.field.id === filter.field.id)
        ? current.map((entry) => (entry.field.id === filter.field.id ? filter : entry))
        : [...current, filter]
    })

  return { applied, apply, replace: setApplied }
}

/**
 * The filters added with "+ Filter" on an issues page, shared by its filter bar
 * and its header (e.g. "Save view"). Held in memory: a saved view puts its own in with `replace`,
 * or with `initial`, which is only read on mount.
 */
export const IssueFiltersProvider = ({ initial, children }: { initial?: AppliedFilter[], children: ReactNode }) => (
  <IssueFiltersContext.Provider value={useAppliedFiltersState(initial)}>{children}</IssueFiltersContext.Provider>
)

/** The provider's filters, or the caller's own when there is no provider around it. */
export const useIssueFilters = () => {
  const shared = useContext(IssueFiltersContext)
  const own = useAppliedFiltersState()
  return shared ?? own
}
