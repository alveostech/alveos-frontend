"use client"

import { Columns3, LayoutList, SquareKanban, Users } from "lucide-react"
import { useTranslations } from "next-intl"
import { FilterChip } from "@/app/_components/filter-chip/FilterChip"
import { FilterTabs } from "@/app/_components/filter-tabs/FilterTabs"
import { IssueFilterBar } from "@/app/_components/issue-filter-bar/IssueFilterBar"
import { Menu } from "@/app/_components/menu/Menu"
import { PinButton } from "@/app/_components/pin-button/PinButton"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import { ALL_ISSUES_VIEW, useIssuesViewQueryState } from "@/app/_hooks/use-issues-view-query-state"
import { MOCK_SAVED_VIEWS } from "@/app/_lib/issues/saved-views-mock"
import type { IssueLayout } from "@/app/_lib/issues/types"
import { departmentPinScope, usePinnedViews } from "@/app/_providers/pinned-views-provider"
import { DepartmentBoard } from "./_issues/DepartmentBoard"
import { DepartmentList } from "./_issues/DepartmentList"
import { useDepartment } from "./department-context"

const PANEL_ID = "department-issues-panel"

// The layout has already loaded the department and checked access.
// The chips and the columns menu have no options yet, and picking a saved
// view doesn't filter anything: nothing is wired up.
const DepartmentIssuesPage = () => {
  const t = useTranslations("department.issues")
  const tFilters = useTranslations("issueFilters")
  const [{ view, layout }, setQueryState] = useIssuesViewQueryState()
  const { department } = useDepartment()
  const { isPinned, togglePin } = usePinnedViews()
  const pinScope = departmentPinScope(department.id)

  // A view id from an old link that no longer exists falls back to every issue.
  const activeView = MOCK_SAVED_VIEWS.some((savedView) => savedView.id === view) ? view : ALL_ISSUES_VIEW

  const pinAction = (viewId: string, name: string) => (
    <PinButton name={name} pinned={isPinned(pinScope, viewId)} onToggle={() => togglePin(pinScope, viewId)} />
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <FilterTabs
        label={t("viewsLabel")}
        size="sm"
        controls={PANEL_ID}
        value={activeView}
        onChange={(nextView) => setQueryState({ view: nextView })}
        items={[
          { value: ALL_ISSUES_VIEW, label: t("allIssues"), action: pinAction(ALL_ISSUES_VIEW, t("allIssues")) },
          ...MOCK_SAVED_VIEWS.map((savedView) => ({
            value: savedView.id,
            label: savedView.name,
            icon: savedView.sharedWithDepartment ? Users : undefined,
            action: pinAction(savedView.id, savedView.name),
          })),
        ]}
        className="border-b border-black/8 dark:border-white/[.145]"
      />

      <IssueFilterBar
        id="department-issues-filter"
        leading={
          <SegmentedControl<IssueLayout>
            label={t("layoutLabel")}
            iconOnly
            value={layout}
            onChange={(nextLayout) => setQueryState({ layout: nextLayout })}
            items={[
              { value: "board", label: t("layouts.board"), icon: SquareKanban },
              { value: "list", label: t("layouts.list"), icon: LayoutList },
            ]}
          />
        }
        filters={[
          { id: "assignee", label: tFilters("assigneeAnyone"), items: [] },
          { id: "type", label: tFilters("typeAll"), items: [] },
          { id: "priority", label: tFilters("priorityAny"), items: [] },
        ]}
        actions={
          <>
            {/* Grouping and sorting only apply to rows: the board is always grouped by status. */}
            {layout === "list" && (
              <>
                <FilterChip id="department-issues-group" label={tFilters("groupStatus")} items={[]} />
                <FilterChip id="department-issues-sort" label={tFilters("sortDue")} items={[]} />
              </>
            )}
            <Menu
              id="department-issues-columns"
              align="end"
              items={[]}
              trigger={{ variant: "secondary", size: "sm", icon: Columns3, children: tFilters("columns") }}
            />
          </>
        }
      />

      {/* Takes the height left: the board scrolls inside its columns, the list inside this panel. */}
      {/* `relative` keeps absolutely positioned bits (e.g. `sr-only` text) inside the panel's scroll. */}
      <div id={PANEL_ID} role="tabpanel" className="relative flex min-h-0 flex-1 flex-col overflow-y-auto">
        {layout === "board" ? <DepartmentBoard /> : <DepartmentList />}
      </div>
    </div>
  )
}

export default DepartmentIssuesPage
