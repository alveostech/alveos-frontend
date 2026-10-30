"use client"

import type { ReactNode } from "react"
import { Info } from "lucide-react"
import { FilterTabs, type FilterTabItem } from "@/app/_components/filter-tabs/FilterTabs"
import { IssueFilterBar, type IssueFilter } from "@/app/_components/issue-filter-bar/IssueFilterBar"
import { IssueLayoutSwitch } from "@/app/_components/issue-layout-switch/IssueLayoutSwitch"
import type { IssueLayout } from "@/app/_lib/issues/types"

type IssueWorkspaceViews = {
  /** Labels the tabs for screen readers, e.g. "Saved views". */
  label: string
  items: FilterTabItem<string>[]
  value: string
  onChange: (view: string) => void
}

type IssueWorkspaceProps = {
  /** Prefixes the ids inside (filter chips, the content panel). */
  id: string
  /** Saved views as tabs above the filters; omit where there are none (e.g. a project). */
  views?: IssueWorkspaceViews
  layout: IssueLayout
  onLayoutChange: (layout: IssueLayout) => void
  /** Controls after the board/list switch, e.g. a grouping switch. */
  layoutExtra?: ReactNode
  filters: IssueFilter[]
  /** Extra controls on the right of the filters, e.g. a columns menu. */
  actions?: ReactNode
  canAddFilter?: boolean
  canSaveView?: boolean
  /** Adds the department's custom fields to "+ Filter". */
  department?: { id: number, name: string }
  /** A short line under the filters, e.g. why the board uses a department's statuses. */
  note?: ReactNode
  /** The board or list. */
  children: ReactNode
}

/**
 * The frame of a page of issues (a department's, a project's): optional views
 * as tabs, the board/list switch with the filters, then the content. Fills the
 * height it's given (e.g. a `DashboardPage` with `fillViewport`): a board then
 * scrolls inside its columns, a list inside the content panel.
 */
export const IssueWorkspace = ({
  id,
  views,
  layout,
  onLayoutChange,
  layoutExtra,
  filters,
  actions,
  canAddFilter,
  canSaveView,
  department,
  note,
  children,
}: IssueWorkspaceProps) => {
  const panelId = `${id}-panel`

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {views && (
        <FilterTabs
          label={views.label}
          size="sm"
          controls={panelId}
          value={views.value}
          onChange={views.onChange}
          items={views.items}
          className="border-b border-black/8 dark:border-white/[.145]"
        />
      )}

      <IssueFilterBar
        id={`${id}-filter`}
        leading={
          <>
            <IssueLayoutSwitch value={layout} onChange={onLayoutChange} />
            {layoutExtra}
          </>
        }
        filters={filters}
        actions={actions}
        canAddFilter={canAddFilter}
        canSaveView={canSaveView}
        department={department}
      />

      {note && (
        <p className="-mt-1 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
          <Info aria-hidden className="size-3.5 shrink-0" />
          {note}
        </p>
      )}

      {/* `relative` keeps absolutely positioned bits (e.g. `sr-only` text) inside the panel's scroll. */}
      <div
        id={panelId}
        role={views ? "tabpanel" : undefined}
        className="relative flex min-h-0 flex-1 flex-col overflow-y-auto"
      >
        {children}
      </div>
    </div>
  )
}
