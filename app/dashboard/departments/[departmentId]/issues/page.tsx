"use client"

import { Users } from "lucide-react"
import { useTranslations } from "next-intl"
import { FilterChip } from "@/app/_components/filter-chip/FilterChip"
import { UrlIssueDrawer } from "@/app/_components/issue-detail/UrlIssueDrawer"
import { IssueWorkspace } from "@/app/_components/issue-workspace/IssueWorkspace"
import { PinButton } from "@/app/_components/pin-button/PinButton"
import { SaveViewButton } from "@/app/_components/save-view-button/SaveViewButton"
import { ALL_ISSUES_VIEW, useIssuesViewQueryState } from "@/app/_hooks/use-issues-view-query-state"
import { MOCK_BOARD_STATUSES } from "@/app/_lib/issues/department-board-mock"
import { MOCK_SAVED_VIEWS } from "@/app/_lib/issues/saved-views-mock"
import { departmentPinScope, usePinnedViews } from "@/app/_providers/pinned-views-provider"
import { DepartmentBoard } from "./_issues/DepartmentBoard"
import { DepartmentList } from "./_issues/DepartmentList"
import { useDepartment } from "../department-context"

// The layout has already loaded the department and checked access.
// The chips have no options yet, and picking a saved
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
    <IssueWorkspace
      id="department-issues"
      views={{
        label: t("viewsLabel"),
        value: activeView,
        onChange: (nextView) => setQueryState({ view: nextView }),
        items: [
          { value: ALL_ISSUES_VIEW, label: t("allIssues"), action: pinAction(ALL_ISSUES_VIEW, t("allIssues")) },
          ...MOCK_SAVED_VIEWS.map((savedView) => ({
            value: savedView.id,
            label: savedView.name,
            icon: savedView.sharedWithDepartment ? Users : undefined,
            action: pinAction(savedView.id, savedView.name),
          })),
        ],
      }}
      department={department}
      layout={layout}
      onLayoutChange={(nextLayout) => setQueryState({ layout: nextLayout })}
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
          <SaveViewButton
            layout={layout}
            // TODO(phase 2): the department's real statuses, once the board shows real issues
            columns={MOCK_BOARD_STATUSES.map((status) => ({ id: String(status.id), label: status.name }))}
            audience={{ kind: "department", name: department.name }}
          />
        </>
      }
      // The department's own "Save view" (in the actions above) replaces the bar's placeholder.
      canSaveView={false}
    >
      {layout === "board" ? <DepartmentBoard /> : <DepartmentList />}
      <UrlIssueDrawer />
    </IssueWorkspace>
  )
}

export default DepartmentIssuesPage
