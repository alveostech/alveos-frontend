"use client"

import { useEffect, useRef, useState } from "react"
import { Trash2, Users } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { FilterChip } from "@/app/_components/filter-chip/FilterChip"
import { UrlIssueDrawer } from "@/app/_components/issue-detail/UrlIssueDrawer"
import { IssueWorkspace } from "@/app/_components/issue-workspace/IssueWorkspace"
import { PinButton } from "@/app/_components/pin-button/PinButton"
import { SaveViewButton } from "@/app/_components/save-view-button/SaveViewButton"
import { ALL_ISSUES_VIEW, useIssuesViewQueryState } from "@/app/_hooks/use-issues-view-query-state"
import { useDepartmentStatuses } from "@/app/_lib/issues/use-department-statuses"
import { useIssueFilterFields } from "@/app/_lib/issues/use-issue-filter-fields"
import { toAppliedFilters, useIssueViews, type IssueView } from "@/app/_lib/issues/use-issue-views"
import { useIssueFilters } from "@/app/_providers/issue-filters-provider"
import { departmentPinScope, usePinnedViews } from "@/app/_providers/pinned-views-provider"
import { DepartmentBoard } from "./_issues/DepartmentBoard"
import { DepartmentList } from "./_issues/DepartmentList"
import { useDepartment } from "../department-context"

// The layout has already loaded the department and checked access. Opening a saved view puts in
// its "+ Filter" filters, layout and board columns; the filters can then be changed like any others.
// The chips have no options yet: "+ Filter" does the filtering.
const DepartmentIssuesPage = () => {
  const t = useTranslations("department.issues")
  const tFilters = useTranslations("issueFilters")
  const [{ view, layout }, setQueryState] = useIssuesViewQueryState()
  const { department } = useDepartment()
  const { statuses } = useDepartmentStatuses(department.id)
  const { isPinned, togglePin } = usePinnedViews()
  const pinScope = departmentPinScope(department.id)
  const { views, createView, deleteView } = useIssueViews(department.id)
  const { applied, replace } = useIssueFilters()
  const fieldGroups = useIssueFilterFields(department)
  const [deleting, setDeleting] = useState<{ view: IssueView, saving: boolean, failed: boolean } | null>(null)

  // A view id from an old link that no longer exists falls back to every issue.
  const activeView = views?.find((savedView) => savedView.id === view) ?? null

  // The view's filters, again once "+ Filter"'s fields load (they name its chips); back to none when
  // leaving a view for "All issues". Filters added on "All issues" itself are left alone.
  const viewFiltersKey = activeView && JSON.stringify(toAppliedFilters(activeView.filters, fieldGroups))
  const shownViewFilters = useRef<string | null>(null)
  useEffect(() => {
    if (viewFiltersKey !== null) {
      replace(JSON.parse(viewFiltersKey) as typeof applied)
    } else if (shownViewFilters.current !== null) {
      replace([])
    }
    shownViewFilters.current = viewFiltersKey
  }, [viewFiltersKey, replace])

  const openView = (nextView: string) => {
    const opened = views?.find((savedView) => savedView.id === nextView)
    setQueryState({ view: nextView, ...(opened && { layout: opened.layout }) })
  }

  const confirmDelete = async() => {
    if (!deleting) {
      return
    }
    setDeleting({ ...deleting, saving: true, failed: false })
    if (await deleteView(deleting.view.id)) {
      if (activeView?.id === deleting.view.id) {
        setQueryState({ view: ALL_ISSUES_VIEW })
      }
      setDeleting(null)
    } else {
      setDeleting({ ...deleting, saving: false, failed: true })
    }
  }

  const viewActions = (viewId: string, name: string, savedView?: IssueView) => (
    <>
      <PinButton name={name} pinned={isPinned(pinScope, viewId)} onToggle={() => togglePin(pinScope, viewId)} />
      {savedView?.canManage && (
        <Button
          variant="ghost"
          size="sm"
          square
          icon={Trash2}
          aria-label={t("deleteView", { name })}
          title={t("deleteView", { name })}
          onClick={() => setDeleting({ view: savedView, saving: false, failed: false })}
        />
      )}
    </>
  )

  return (
    <IssueWorkspace
      id="department-issues"
      views={{
        label: t("viewsLabel"),
        value: activeView?.id ?? ALL_ISSUES_VIEW,
        onChange: openView,
        items: [
          { value: ALL_ISSUES_VIEW, label: t("allIssues"), action: viewActions(ALL_ISSUES_VIEW, t("allIssues")) },
          ...(views ?? []).map((savedView) => ({
            value: savedView.id,
            label: savedView.name,
            icon: savedView.sharedWithDepartment ? Users : undefined,
            action: viewActions(savedView.id, savedView.name, savedView),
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
            columns={statuses.map((status) => ({ id: String(status.id), label: status.name }))}
            audience={{ kind: "department", name: department.name }}
            onSave={async({ name, layout: viewLayout = layout, hiddenColumns, shareWith }) => {
              const id = await createView(
                { name, layout: viewLayout, hiddenStatusIds: hiddenColumns.map(Number), sharedWithDepartment: shareWith === "everyone" },
                applied,
              )
              if (id !== null) {
                setQueryState({ view: id, layout: viewLayout })
              }
              return id !== null
            }}
          />
        </>
      }
    >
      {layout === "board" ? <DepartmentBoard hiddenStatusIds={activeView?.hiddenStatusIds} /> : <DepartmentList />}
      <UrlIssueDrawer />
      <ConfirmModal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
        title={t("deleteViewTitle", { name: deleting?.view.name ?? "" })}
        confirmLabel={t("deleteViewConfirm")}
        confirmIcon={Trash2}
        variant="danger"
        loading={deleting?.saving}
        error={deleting?.failed && t("deleteViewError")}
      >
        {deleting?.view.sharedWithDepartment ? t("deleteViewShared", { department: department.name }) : t("deleteViewPrivate")}
      </ConfirmModal>
    </IssueWorkspace>
  )
}

export default DepartmentIssuesPage
