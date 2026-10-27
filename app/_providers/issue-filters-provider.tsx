"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import type { AppliedFilter } from "@/app/_components/add-filter-popover/AddFilterPopover"

type IssueFiltersContextValue = {
  applied: AppliedFilter[]
  /** Replaces the field's filter, adds a new one at the end, or drops it when `values` is empty. */
  apply: (filter: AppliedFilter) => void
}

const IssueFiltersContext = createContext<IssueFiltersContextValue | null>(null)

const useAppliedFiltersState = (): IssueFiltersContextValue => {
  const [applied, setApplied] = useState<AppliedFilter[]>([])

  const apply = (filter: AppliedFilter) =>
    setApplied((current) => {
      if (!filter.values.length) {
        return current.filter((entry) => entry.field.id !== filter.field.id)
      }
      return current.some((entry) => entry.field.id === filter.field.id)
        ? current.map((entry) => (entry.field.id === filter.field.id ? filter : entry))
        : [...current, filter]
    })

  return { applied, apply }
}

/**
 * The filters added with "+ Filter" on an issues page, shared by its filter bar
 * and its header (e.g. "Save view"). Held in memory only, until views come from the API.
 */
export const IssueFiltersProvider = ({ children }: { children: ReactNode }) => (
  <IssueFiltersContext.Provider value={useAppliedFiltersState()}>{children}</IssueFiltersContext.Provider>
)

/** The provider's filters, or the caller's own when there is no provider around it. */
export const useIssueFilters = () => {
  const shared = useContext(IssueFiltersContext)
  const own = useAppliedFiltersState()
  return shared ?? own
}
