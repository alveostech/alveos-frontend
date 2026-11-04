"use client"

import type { ReactNode } from "react"
import { AddFilterPopover } from "@/app/_components/add-filter-popover/AddFilterPopover"
import { FilterChip } from "@/app/_components/filter-chip/FilterChip"
import { SearchableFilterChip } from "@/app/_components/filter-chip/SearchableFilterChip"
import type { MenuItem } from "@/app/_components/menu/Menu"
import { useIssueFilterFields } from "@/app/_lib/issues/use-issue-filter-fields"
import { useIssueFilters } from "@/app/_providers/issue-filters-provider"

export type IssueFilter = {
  id: string
  /** The filter and its current value, e.g. "Priority: any". */
  label: string
  items: MenuItem[]
  /** For long lists: a search field above the options, with what clears the filter kept out of `items`. */
  search?: {
    placeholder: string
    allItem: MenuItem
    /** Follows what's typed, for options loaded from a server. */
    onChange?: (query: string) => void
  }
}

type IssueFilterBarProps = {
  /** Prefixes the chips' ids, so two bars never clash. */
  id: string
  filters: IssueFilter[]
  /** A control before the chips — e.g. the list/board switch. */
  leading?: ReactNode
  /** Extra controls on the right — e.g. a columns menu, "Save view". */
  actions?: ReactNode
  /** Off where the chips are all the page filters by: no "+ Filter" button. */
  canAddFilter?: boolean
  /** Adds the department's custom fields to "+ Filter". */
  department?: { id: number, name: string }
}

/**
 * The filter row above an issue list or board: one chip per filter, "+ Filter"
 * (which remembers what was applied, shared through `IssueFiltersProvider` when
 * the page has one), and the page's own actions on the far right.
 * The page applies the chips.
 */
export const IssueFilterBar = ({ id, filters, leading, actions, canAddFilter = true, department }: IssueFilterBarProps) => {
  const fieldGroups = useIssueFilterFields(department)
  const { applied, apply } = useIssueFilters()

  return (
    <div className="flex flex-wrap items-center gap-2">
      {leading && (
        <>
          {leading}
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-black/10 dark:bg-white/15" />
        </>
      )}
      {filters.map((filter) => filter.search ? (
        <SearchableFilterChip
          key={filter.id}
          id={`${id}-${filter.id}`}
          label={filter.label}
          items={filter.items}
          allItem={filter.search.allItem}
          searchPlaceholder={filter.search.placeholder}
          onSearch={filter.search.onChange}
        />
      ) : (
        <FilterChip key={filter.id} id={`${id}-${filter.id}`} label={filter.label} items={filter.items} />
      ))}
      {canAddFilter && <AddFilterPopover id={`${id}-add`} groups={fieldGroups} applied={applied} onApply={apply} />}

      <div className="ml-auto flex flex-wrap items-center gap-2">
        {actions}
      </div>
    </div>
  )
}
