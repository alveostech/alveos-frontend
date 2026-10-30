"use client"

import { useState, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { AddFilterPopover } from "@/app/_components/add-filter-popover/AddFilterPopover"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { FilterChip } from "@/app/_components/filter-chip/FilterChip"
import type { MenuItem } from "@/app/_components/menu/Menu"
import { useIssueFilterFields } from "@/app/_lib/issues/use-issue-filter-fields"
import { useIssueFilters } from "@/app/_providers/issue-filters-provider"

export type IssueFilter = {
  id: string
  /** The filter and its current value, e.g. "Priority: any". */
  label: string
  items: MenuItem[]
}

type IssueFilterBarProps = {
  /** Prefixes the chips' ids, so two bars never clash. */
  id: string
  filters: IssueFilter[]
  /** A control before the chips — e.g. the list/board switch. */
  leading?: ReactNode
  /** Extra controls on the right, before "Save view" — e.g. a columns menu. */
  actions?: ReactNode
  /** Off where the chips are all the page filters by: no "+ Filter" button. */
  canAddFilter?: boolean
  /** Off where views can't be saved (e.g. triage): no "Save view" button. */
  canSaveView?: boolean
  /** Adds the department's custom fields to "+ Filter". */
  department?: { id: number, name: string }
}

/**
 * The filter row above an issue list or board: one chip per filter, "+ Filter"
 * (which remembers what was applied, shared through `IssueFiltersProvider` when
 * the page has one), and "Save view" on the far right.
 * The page applies the chips; the "Save view" dialog is still empty.
 */
export const IssueFilterBar = ({ id, filters, leading, actions, canAddFilter = true, canSaveView = true, department }: IssueFilterBarProps) => {
  const t = useTranslations("issueFilterBar")
  const fieldGroups = useIssueFilterFields(department)
  const { applied, apply } = useIssueFilters()
  const [saveOpen, setSaveOpen] = useState(false)

  return (
    <div className="flex flex-wrap items-center gap-2">
      {leading && (
        <>
          {leading}
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-black/10 dark:bg-white/15" />
        </>
      )}
      {filters.map((filter) => (
        <FilterChip key={filter.id} id={`${id}-${filter.id}`} label={filter.label} items={filter.items} />
      ))}
      {canAddFilter && <AddFilterPopover id={`${id}-add`} groups={fieldGroups} applied={applied} onApply={apply} />}

      <div className="ml-auto flex flex-wrap items-center gap-2">
        {actions}
        {canSaveView && (
          <Button variant="secondary" size="sm" onClick={() => setSaveOpen(true)}>
            {t("saveView")}
          </Button>
        )}
      </div>

      <Modal open={saveOpen} onClose={() => setSaveOpen(false)} title={t("saveView")}>
        {null}
      </Modal>
    </div>
  )
}
